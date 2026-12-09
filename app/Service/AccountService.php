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
 * Accounts: what a saver or a group actually holds.
 *
 * This is the centre of the model. A saver may hold several accounts at once — say
 * individual savings, a fixed deposit and a food basket — so nothing is ever opened
 * implicitly: a posting has to name the account it is going into.
 *
 * Duration and interest belong to the product, not to the co-op's calendar. There is no
 * cycle, no agreed daily amount, and no fee of any kind: a payout is the balance plus
 * whatever interest the product earned.
 */
final class AccountService
{
    /**
     * Open an account against a product.
     *
     * @param array{product:string|int,customer_id?:int|null,group_id?:int|null,term_months?:int,
     *              target_amount?:int|null,principal?:int,package_id?:int|null,
     *              collector_id?:int|null,opened_on?:string,note?:string|null} $data
     */
    public function open(array $data, int $actorId): array
    {
        return Database::transaction(function () use ($data, $actorId) {
            $product = $this->product($data['product']);

            $customerId = isset($data['customer_id']) ? (int) $data['customer_id'] : null;
            $groupId    = isset($data['group_id']) ? (int) $data['group_id'] : null;
            $this->checkHolder($product, $customerId, $groupId);

            $termMonths = (int) ($data['term_months'] ?? 0);
            $term = $this->term($product, $termMonths);

            $target = isset($data['target_amount']) ? (int) $data['target_amount'] : null;
            $packageId = isset($data['package_id']) ? (int) $data['package_id'] : null;

            // A food basket's target is its price — the office sets that in the basket
            // catalogue, so it is never typed in here.
            if ($product['code'] === 'food_basket') {
                if ($packageId === null) {
                    throw HttpException::badRequest('Choose which basket the saver is saving towards.');
                }
                $package = Database::first('SELECT * FROM packages WHERE id = :id', ['id' => $packageId]);
                if ($package === null) {
                    throw HttpException::notFound('That basket does not exist.');
                }
                if (!$package['active']) {
                    throw HttpException::badRequest('That basket is not running at the moment.');
                }
                $target = (int) $package['daily_amount'] * (int) $package['days_total'];

                $already = Database::first(
                    "SELECT id FROM accounts
                      WHERE customer_id = :c AND package_id = :p AND status IN ('active','matured','pending')",
                    ['c' => $customerId, 'p' => $packageId]
                );
                if ($already !== null) {
                    throw HttpException::conflict('That saver is already saving towards this basket.');
                }
            } elseif ($product['has_target'] && ($target === null || $target < 1)) {
                throw HttpException::badRequest('Set the amount the saver is aiming for.');
            }

            if (!$product['has_target']) {
                $target = null;
            }

            $principal = max(0, (int) ($data['principal'] ?? 0));
            $minimum = Settings::minOpeningAmount();
            if ($minimum > 0 && $principal > 0 && $principal < $minimum) {
                throw HttpException::badRequest('The smallest opening amount is ₦' . number_format($minimum) . '.');
            }

            $openedOn = $data['opened_on'] ?? date('Y-m-d');
            $accountNo = Ids::accountNo();

            $id = Database::insert('accounts', [
                'account_no'    => $accountNo,
                'product_id'    => (int) $product['id'],
                'customer_id'   => $customerId,
                'group_id'      => $groupId,
                'package_id'    => $packageId,
                'term_months'   => (int) $term['term_months'],
                'rate_pct'      => (float) $term['rate_pct'],
                'target_amount' => $target,
                'principal'     => $principal,
                'balance'       => 0,
                'opened_on'     => $openedOn,
                'matures_on'    => Interest::maturityDate($openedOn, (int) $term['term_months']),
                'status'        => 'active',
                'collector_id'  => isset($data['collector_id']) ? (int) $data['collector_id'] : null,
                'note'          => $data['note'] ?? null,
                'created_by'    => $actorId,
            ]);

            Audit::log($actorId, 'account.open', 'account:' . $id, [
                'account_no' => $accountNo,
                'product'    => $product['code'],
                'term'       => (int) $term['term_months'],
                'rate'       => (float) $term['rate_pct'],
            ]);

            return ['id' => $id, 'account_no' => $accountNo, 'product' => $product['code']];
        });
    }

    /**
     * Close an account and raise the payout.
     *
     * The saver collects the balance plus whatever interest the product earned, and
     * nothing is deducted. Breaking an agreed term early returns the principal with no
     * interest — that is the only consequence, there is no penalty.
     */
    public function close(int $accountId, int $actorId, bool $allowEarly = false): array
    {
        return Database::transaction(function () use ($accountId, $actorId, $allowEarly) {
            $account = $this->lock($accountId);
            if (!in_array($account['status'], ['active', 'matured'], true)) {
                throw HttpException::conflict('That account is already closed.');
            }

            $product = $this->product((int) $account['product_id']);
            $early   = Interest::isEarly($account);

            if ($early && !$product['withdraw_at_will'] && !$allowEarly) {
                throw HttpException::conflict(
                    'That account runs to ' . $account['matures_on'] . '. Closing it early pays the balance with no interest — confirm to go ahead.'
                );
            }

            $balance  = (int) $account['balance'];
            $interest = Interest::earned($account);
            $now      = date('Y-m-d H:i:s');

            // A payout is ready straight away only when the account actually reached its
            // end — the agreed term served, or the target/basket price met. Anything
            // taken before that waits out the 48 hours' notice, whether it is breaking
            // a term or just cashing a basket out early.
            $target = $account['target_amount'];
            $reachedEnd = $account['matures_on'] !== null
                ? !$early
                : ($target !== null && (int) $account['balance'] >= (int) $target);

            $payableFrom = $reachedEnd
                ? $now
                : date('Y-m-d H:i:s', strtotime('+' . Settings::withdrawalNoticeHours() . ' hours'));

            $kind = $early ? 'early' : 'maturity';
            if ($product['code'] === 'food_basket') {
                $kind = 'basket_cash_out';
            }

            // interest_paid is credited by WithdrawalService::pay(), when the money
            // actually leaves — not here, where it has only been promised.
            Database::update('accounts', [
                'status'    => 'closed',
                'closed_at' => $now,
                'closed_by' => $actorId,
            ], 'id = :id', ['id' => $accountId]);

            $reference = Ids::reference('WDR');
            $withdrawalId = Database::insert('withdrawals', [
                'reference'       => $reference,
                'account_id'      => $accountId,
                'customer_id'     => $account['customer_id'] !== null ? (int) $account['customer_id'] : null,
                'group_id'        => $account['group_id'] !== null ? (int) $account['group_id'] : null,
                'kind'            => $kind,
                'amount'          => $balance,
                'interest_amount' => $interest,
                'method'          => 'cash',
                'requested_by'    => $actorId,
                'status'          => 'pending',
                'notice_at'       => $now,
                'payable_from'    => $payableFrom,
            ]);

            Audit::log($actorId, 'account.close', 'account:' . $accountId, [
                'account_no' => $account['account_no'],
                'balance'    => $balance,
                'interest'   => $interest,
                'early'      => $early,
                'withdrawal' => $reference,
            ]);

            return [
                'withdrawal_id' => $withdrawalId,
                'reference'     => $reference,
                'amount'        => $balance,
                'interest'      => $interest,
                'payout'        => $balance + $interest,
                'early'         => $early,
                'payable_from'  => $payableFrom,
            ];
        });
    }

    /**
     * Carry an account into a fresh term instead of paying it out. No fee is charged for
     * this, and the interest earned so far is carried forward with the balance. The new
     * account takes today's rate for its term, because it is a new agreement.
     */
    public function rollOver(int $accountId, int $actorId, ?int $termMonths = null): array
    {
        return Database::transaction(function () use ($accountId, $actorId, $termMonths) {
            $account = $this->lock($accountId);
            if (!in_array($account['status'], ['active', 'matured'], true)) {
                throw HttpException::conflict('That account is already closed.');
            }

            $product = $this->product((int) $account['product_id']);
            if (!$product['allow_rollover']) {
                throw HttpException::badRequest($product['name'] . ' cannot be rolled over.');
            }
            if (Interest::isEarly($account)) {
                throw HttpException::conflict('That account has not reached ' . $account['matures_on'] . ' yet.');
            }

            $term = $this->term($product, $termMonths ?? (int) $account['term_months']);
            $interest = Interest::earned($account);
            $carried  = (int) $account['balance'] + $interest;
            $openedOn = date('Y-m-d');
            $now      = date('Y-m-d H:i:s');

            Database::update('accounts', [
                'status'        => 'rolled_over',
                'closed_at'     => $now,
                'closed_by'     => $actorId,
                'interest_paid' => (int) $account['interest_paid'] + $interest,
            ], 'id = :id', ['id' => $accountId]);

            $accountNo = Ids::accountNo();
            $newId = Database::insert('accounts', [
                'account_no'    => $accountNo,
                'product_id'    => (int) $account['product_id'],
                'customer_id'   => $account['customer_id'] !== null ? (int) $account['customer_id'] : null,
                'group_id'      => $account['group_id'] !== null ? (int) $account['group_id'] : null,
                'package_id'    => $account['package_id'] !== null ? (int) $account['package_id'] : null,
                'term_months'   => (int) $term['term_months'],
                'rate_pct'      => (float) $term['rate_pct'],
                'target_amount' => $account['target_amount'] !== null ? (int) $account['target_amount'] : null,
                'principal'     => (int) $account['principal'] > 0 ? $carried : 0,
                'balance'       => $carried,
                'opened_on'     => $openedOn,
                'matures_on'    => Interest::maturityDate($openedOn, (int) $term['term_months']),
                'status'        => 'active',
                'rolled_from_account_id' => $accountId,
                'collector_id'  => $account['collector_id'] !== null ? (int) $account['collector_id'] : null,
                'created_by'    => $actorId,
            ]);

            Audit::log($actorId, 'account.roll_over', 'account:' . $accountId, [
                'new_account' => $accountNo,
                'carried'     => $carried,
                'interest'    => $interest,
                'fee'         => 0,
            ]);

            return [
                'account_id' => $newId,
                'account_no' => $accountNo,
                'carried'    => $carried,
                'interest'   => $interest,
            ];
        });
    }

    /**
     * Removes an account that was opened by mistake. Only while nothing has gone into
     * it — once there is money it is a financial record, and those are closed, never
     * deleted.
     */
    public function cancel(int $accountId, int $actorId): void
    {
        Database::transaction(function () use ($accountId, $actorId) {
            $account = $this->lock($accountId);
            if ((int) $account['balance'] > 0) {
                throw HttpException::conflict('There is money in that account — close it instead of removing it.');
            }
            $posted = Database::value('SELECT 1 FROM postings WHERE account_id = :a LIMIT 1', ['a' => $accountId]);
            if ($posted) {
                throw HttpException::conflict('That account already has postings against it, so it cannot be removed.');
            }
            if (!in_array($account['status'], ['active', 'pending'], true)) {
                throw HttpException::conflict('That account is already closed.');
            }

            Database::update('accounts', [
                'status'    => 'cancelled',
                'closed_at' => date('Y-m-d H:i:s'),
                'closed_by' => $actorId,
            ], 'id = :id', ['id' => $accountId]);
            Audit::log($actorId, 'account.cancel', 'account:' . $accountId, ['account_no' => $account['account_no']]);
        });
    }

    /**
     * Flip a target account to `matured` once it reaches what it was aiming for, and
     * back to `active` if a reversal takes it under again. Called after every approved
     * or reversed posting.
     */
    public function checkTarget(int $accountId): void
    {
        $account = Database::first(
            'SELECT id, target_amount, balance, status FROM accounts WHERE id = :id',
            ['id' => $accountId]
        );
        if ($account === null || $account['target_amount'] === null) {
            return;
        }
        if (!in_array($account['status'], ['active', 'matured'], true)) {
            return;
        }

        $reached = (int) $account['balance'] >= (int) $account['target_amount'];
        $want = $reached ? 'matured' : 'active';
        if ($want !== $account['status']) {
            Database::update('accounts', ['status' => $want], 'id = :id', ['id' => $accountId]);
        }
    }

    /** The accounts an account-picker should offer for a saver — the open ones. */
    public function openFor(int $customerId): array
    {
        return Database::select(
            "SELECT a.*, p.code AS product_code, p.name AS product_name
               FROM accounts a JOIN products p ON p.id = a.product_id
              WHERE a.customer_id = :c AND a.status IN ('active','matured')
              ORDER BY p.sort_order, a.id",
            ['c' => $customerId]
        );
    }

    /** Looks a product up by code or id. */
    public function product(string|int $key): array
    {
        $product = is_int($key) || ctype_digit((string) $key)
            ? Database::first('SELECT * FROM products WHERE id = :k', ['k' => (int) $key])
            : Database::first('SELECT * FROM products WHERE code = :k', ['k' => $key]);

        if ($product === null) {
            throw HttpException::notFound('That product does not exist.');
        }
        return $product;
    }

    /**
     * The (product, term) row that fixes the rate. Products whose rate does not depend
     * on the term — micro credit, business goal — carry a single `term_months = 0` row,
     * and that is the fallback.
     */
    private function term(array $product, int $termMonths): array
    {
        $term = Database::first(
            'SELECT * FROM product_terms WHERE product_id = :p AND term_months = :t',
            ['p' => (int) $product['id'], 't' => $termMonths]
        );
        if ($term !== null) {
            return $term;
        }

        if ($product['requires_term'] && $termMonths > 0) {
            throw HttpException::badRequest($product['name'] . ' does not run for ' . $termMonths . ' months.');
        }
        if ($product['requires_term']) {
            $choices = Database::select(
                'SELECT label FROM product_terms WHERE product_id = :p ORDER BY sort_order',
                ['p' => (int) $product['id']]
            );
            throw HttpException::badRequest(
                'Choose how long: ' . implode(', ', array_column($choices, 'label')) . '.'
            );
        }

        $fallback = Database::first(
            'SELECT * FROM product_terms WHERE product_id = :p ORDER BY sort_order LIMIT 1',
            ['p' => (int) $product['id']]
        );
        if ($fallback === null) {
            throw HttpException::badRequest('That product has no terms set up.');
        }
        return $fallback;
    }

    private function checkHolder(array $product, ?int $customerId, ?int $groupId): void
    {
        if (($customerId === null) === ($groupId === null)) {
            throw HttpException::badRequest('An account belongs to one saver or one group, not both.');
        }

        if ($groupId !== null && $product['holder'] === 'individual') {
            throw HttpException::badRequest($product['name'] . ' is for one saver, not a group.');
        }
        if ($customerId !== null && $product['holder'] === 'group') {
            throw HttpException::badRequest($product['name'] . ' is held by a group, not one saver.');
        }

        if ($customerId !== null) {
            $customer = Database::first('SELECT status FROM customers WHERE id = :id', ['id' => $customerId]);
            if ($customer === null) {
                throw HttpException::notFound('That saver does not exist.');
            }
            if ($customer['status'] !== 'active') {
                throw HttpException::badRequest('Verify that saver before opening an account for them.');
            }
        } else {
            $group = Database::first('SELECT status FROM saving_groups WHERE id = :id', ['id' => $groupId]);
            if ($group === null) {
                throw HttpException::notFound('That group does not exist.');
            }
            if ($group['status'] !== 'active') {
                throw HttpException::badRequest('Verify that group before opening an account for it.');
            }
        }
    }

    public function lock(int $id): array
    {
        $account = Database::first('SELECT * FROM accounts WHERE id = :id FOR UPDATE', ['id' => $id]);
        if ($account === null) {
            throw HttpException::notFound('That account does not exist.');
        }
        return $account;
    }
}
