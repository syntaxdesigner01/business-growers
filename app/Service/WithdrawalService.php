<?php
declare(strict_types=1);

namespace App\Service;

use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;
use App\Support\Ids;
use App\Support\Interest;
use App\Support\Settings;

/**
 * Money going out: a saver or a group asks, the office approves, then it is paid.
 *
 * Two rules the client was firm about. **There is no fee** — a payout is the balance
 * plus whatever interest the product earned, and nothing is deducted. And **notice is
 * 48 hours**, counted from the moment the saver asks; the request can be approved
 * straight away, but it cannot be paid until that time is up.
 *
 * Breaking an agreed term early is allowed. It returns the principal with no interest,
 * which is the only consequence — there is no penalty on top.
 */
final class WithdrawalService
{
    /**
     * @param array{account_id:int,amount:int,method?:string,bank_name?:string|null,
     *              account_no?:string|null,allow_early?:bool} $data
     */
    public function request(array $data, int $actorId): array
    {
        return Database::transaction(function () use ($data, $actorId) {
            $accountId = (int) ($data['account_id'] ?? 0);
            if ($accountId < 1) {
                throw HttpException::badRequest('Choose which account the money comes out of.');
            }

            $account = Database::first(
                'SELECT a.*, p.code AS product_code, p.name AS product_name, p.withdraw_at_will
                   FROM accounts a JOIN products p ON p.id = a.product_id
                  WHERE a.id = :id FOR UPDATE',
                ['id' => $accountId]
            );
            if ($account === null) {
                throw HttpException::notFound('That account does not exist.');
            }
            if (!in_array($account['status'], ['active', 'matured'], true)) {
                throw HttpException::badRequest('That account is already closed.');
            }

            $amount = (int) ($data['amount'] ?? 0);
            if ($amount < 1) {
                throw HttpException::badRequest('Enter how much the saver wants.');
            }
            if ($amount > (int) $account['balance']) {
                throw HttpException::badRequest('That is more than the account holds.');
            }

            $early = Interest::isEarly($account);
            if ($early && !$account['withdraw_at_will'] && empty($data['allow_early'])) {
                throw HttpException::conflict(
                    $account['product_name'] . ' runs to ' . $account['matures_on']
                    . '. Taking the money now pays the balance with no interest — confirm to go ahead.'
                );
            }

            // Interest is only paid when the whole account is being closed out at
            // maturity. A part withdrawal leaves the agreement running.
            $full = $amount === (int) $account['balance'];
            $interest = ($full && !$early) ? Interest::earned($account) : 0;

            $kind = 'at_will';
            if ($early) {
                $kind = 'early';
            } elseif ($full && $account['matures_on'] !== null) {
                $kind = 'maturity';
            } elseif ($account['product_code'] === 'food_basket') {
                $kind = 'basket_cash_out';
            }

            $now = date('Y-m-d H:i:s');
            $payableFrom = date('Y-m-d H:i:s', strtotime('+' . Settings::withdrawalNoticeHours() . ' hours'));

            $reference = Ids::reference('WDR');
            $id = Database::insert('withdrawals', [
                'reference'       => $reference,
                'account_id'      => $accountId,
                'customer_id'     => $account['customer_id'] !== null ? (int) $account['customer_id'] : null,
                'group_id'        => $account['group_id'] !== null ? (int) $account['group_id'] : null,
                'kind'            => $kind,
                'amount'          => $amount,
                'interest_amount' => $interest,
                'method'          => $data['method'] ?? 'cash',
                'bank_name'       => $data['bank_name'] ?? null,
                'account_no'      => $data['account_no'] ?? null,
                'requested_by'    => $actorId,
                'status'          => 'pending',
                'notice_at'       => $now,
                'payable_from'    => $payableFrom,
            ]);

            Audit::log($actorId, 'withdrawal.request', 'withdrawal:' . $id, [
                'reference'    => $reference,
                'amount'       => $amount,
                'interest'     => $interest,
                'kind'         => $kind,
                'payable_from' => $payableFrom,
            ]);

            return [
                'id'           => $id,
                'reference'    => $reference,
                'amount'       => $amount,
                'interest'     => $interest,
                'payout'       => $amount + $interest,
                'kind'         => $kind,
                'payable_from' => $payableFrom,
            ];
        });
    }

    public function approve(int $id, int $actorId): void
    {
        $this->decide($id, 'approved', $actorId);
    }

    public function decline(int $id, int $actorId): void
    {
        $this->decide($id, 'declined', $actorId);
    }

    /** Back to pending, for a decision made in error. */
    public function reopen(int $id, int $actorId): void
    {
        Database::transaction(function () use ($id, $actorId) {
            $withdrawal = $this->lock($id);
            if ($withdrawal['status'] === 'paid') {
                throw HttpException::conflict('That payout was already made, so it cannot go back to pending.');
            }
            Database::update('withdrawals', [
                'status'     => 'pending',
                'decided_by' => null,
                'decided_at' => null,
            ], 'id = :id', ['id' => $id]);
            Audit::log($actorId, 'withdrawal.reopen', 'withdrawal:' . $id);
        });
    }

    /**
     * The cash or transfer actually left the office. This is where the 48 hours is
     * enforced, and where the money comes off the account.
     */
    public function pay(int $id, int $actorId): void
    {
        Database::transaction(function () use ($id, $actorId) {
            $withdrawal = $this->lock($id);
            if ($withdrawal['status'] === 'paid') {
                return;
            }
            if ($withdrawal['status'] !== 'approved') {
                throw HttpException::conflict('Approve the request before paying it.');
            }

            $payableFrom = $withdrawal['payable_from'];
            if ($payableFrom !== null && strtotime((string) $payableFrom) > time()) {
                throw HttpException::conflict(
                    'The 48 hours\' notice is not up yet. This can be paid from '
                    . date('j M Y, g:ia', (int) strtotime((string) $payableFrom)) . '.'
                );
            }

            if ($withdrawal['account_id'] !== null) {
                $amount = (int) $withdrawal['amount'];
                $affected = Database::execute(
                    'UPDATE accounts SET balance = balance - :amount WHERE id = :id AND balance >= :check',
                    ['amount' => $amount, 'id' => (int) $withdrawal['account_id'], 'check' => $amount]
                );
                if ($affected === 0) {
                    throw HttpException::conflict('The account no longer holds that much. Check the balance.');
                }

                // Record what interest we actually credited, so the account's own total
                // and the payout always tell the same story.
                $interest = (int) $withdrawal['interest_amount'];
                if ($interest > 0) {
                    Database::execute(
                        'UPDATE accounts SET interest_paid = interest_paid + :i WHERE id = :id',
                        ['i' => $interest, 'id' => (int) $withdrawal['account_id']]
                    );
                }
            }

            Database::update('withdrawals', [
                'status'     => 'paid',
                'decided_by' => $actorId,
                'decided_at' => date('Y-m-d H:i:s'),
            ], 'id = :id', ['id' => $id]);

            Audit::log($actorId, 'withdrawal.pay', 'withdrawal:' . $id, [
                'reference' => $withdrawal['reference'],
                'amount'    => (int) $withdrawal['amount'],
                'interest'  => (int) $withdrawal['interest_amount'],
            ]);
        });
    }

    private function decide(int $id, string $status, int $actorId): void
    {
        Database::transaction(function () use ($id, $status, $actorId) {
            $withdrawal = $this->lock($id);
            if ($withdrawal['status'] === 'paid') {
                throw HttpException::conflict('That payout was already made.');
            }
            Database::update('withdrawals', [
                'status'     => $status,
                'decided_by' => $actorId,
                'decided_at' => date('Y-m-d H:i:s'),
            ], 'id = :id', ['id' => $id]);
            Audit::log($actorId, 'withdrawal.' . $status, 'withdrawal:' . $id, ['reference' => $withdrawal['reference']]);
        });
    }

    private function lock(int $id): array
    {
        $withdrawal = Database::first('SELECT * FROM withdrawals WHERE id = :id FOR UPDATE', ['id' => $id]);
        if ($withdrawal === null) {
            throw HttpException::notFound('That withdrawal does not exist.');
        }
        return $withdrawal;
    }
}
