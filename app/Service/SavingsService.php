<?php
declare(strict_types=1);

namespace App\Service;

use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;
use App\Support\EmailTemplate;
use App\Support\Ids;

/**
 * Postings: recording money coming in, and approving or reversing it.
 *
 * A posting always names the account it goes into — a saver may hold several, so
 * nothing is inferred. It arrives pending and only moves the balance once an admin
 * approves it; reversing an approved posting takes the money back off. Nothing is
 * ever deleted.
 *
 * There is no "days covered" and no idea of a missed day. Saving is at the customer's
 * will: a posting is an amount on a date, so covering five days at once is one posting,
 * and a backdated one simply carries an earlier posted_at.
 */
final class SavingsService
{
    public function __construct(private AccountService $accounts = new AccountService())
    {
    }

    /**
     * Record a collection. Called by the collector app (online or syncing) and by the
     * admin "Post collection" modal.
     *
     * On a group's account the money belongs to the group, but the office records
     * which member handed it in, so the group can see who has put in what. That
     * payer is the only case where postings.customer_id is not simply the account
     * holder.
     *
     * @param array{account_id:int,collector_id:int,amount:int,method?:string,channel?:string,
     *              posted_at?:string,note?:string,reference?:string|null,
     *              customer_id?:int|null} $data
     */
    public function post(array $data, ?int $actorId = null): array
    {
        return Database::transaction(function () use ($data, $actorId) {
            $accountId = (int) ($data['account_id'] ?? 0);
            if ($accountId < 1) {
                throw HttpException::badRequest('Choose which account the money is going into.');
            }

            $account = Database::first(
                'SELECT a.*, p.name AS product_name
                   FROM accounts a JOIN products p ON p.id = a.product_id
                  WHERE a.id = :id',
                ['id' => $accountId]
            );
            if ($account === null) {
                throw HttpException::notFound('That account does not exist.');
            }
            if (!in_array($account['status'], ['active', 'matured'], true)) {
                throw HttpException::badRequest('That account is closed, so nothing can be paid into it.');
            }

            $holder = $this->holderName($account);

            $amount = (int) ($data['amount'] ?? 0);
            if ($amount < 1) {
                throw HttpException::badRequest('Enter the amount collected.');
            }

            $postedAt = $data['posted_at'] ?? date('Y-m-d H:i:s');

            // The reference may come from the collector's device, which generates it offline.
            // Re-posting the same reference is a repeated sync, not a new posting.
            $reference = $data['reference'] ?? null;
            if ($reference !== null) {
                $existing = Database::first('SELECT id FROM postings WHERE reference = :r', ['r' => $reference]);
                if ($existing !== null) {
                    return ['id' => (int) $existing['id'], 'reference' => $reference, 'duplicate' => true];
                }
            }
            $reference ??= Ids::reference('SAV', $postedAt);

            $payerId = $this->payer($account, $data);

            $id = Database::insert('postings', [
                'reference'    => $reference,
                'account_id'   => $accountId,
                'customer_id'  => $payerId,
                'group_id'     => $account['group_id'] !== null ? (int) $account['group_id'] : null,
                'collector_id' => (int) $data['collector_id'],
                'amount'       => $amount,
                'method'       => $data['method'] ?? 'cash',
                'channel'      => $data['channel'] ?? 'collector',
                'posted_at'    => $postedAt,
                'synced_at'    => date('Y-m-d H:i:s'),
                'status'       => 'pending',
                'note'         => $data['note'] ?? null,
            ]);

            Audit::log($actorId, 'posting.create', 'posting:' . $id, [
                'reference' => $reference,
                'amount'    => $amount,
                'account'   => $account['account_no'],
                'holder'    => $holder,
            ]);

            return ['id' => $id, 'reference' => $reference, 'duplicate' => false];
        });
    }

    public function approve(int $postingId, int $actorId): void
    {
        Database::transaction(function () use ($postingId, $actorId) {
            $posting = $this->lockPosting($postingId);
            if ($posting['status'] === 'approved') {
                return;
            }
            if ($posting['status'] === 'reversed') {
                throw HttpException::conflict('That posting was reversed. Post a new collection instead.');
            }

            Database::update('postings', [
                'status'      => 'approved',
                'approved_by' => $actorId,
            ], 'id = :id', ['id' => $postingId]);

            $this->applyToBalance($posting, +1);
            Audit::log($actorId, 'posting.approve', 'posting:' . $postingId, ['reference' => $posting['reference']]);

            $this->notifyPosted($posting, $actorId);
        });
    }

    /**
     * Best-effort "we got your savings" note — only the payer named on the posting (the
     * account holder, or whoever a group recorded as having brought it in) gets one, and
     * only if they have an email on file (MessageService::trySend no-ops otherwise, same
     * rule as everywhere else this is queued).
     */
    private function notifyPosted(array $posting, int $actorId): void
    {
        if ($posting['customer_id'] === null) {
            return;   // a group posting with nobody named — nobody to notify individually
        }
        $customer = Database::first('SELECT full_name FROM customers WHERE id = :id', ['id' => (int) $posting['customer_id']]);
        if ($customer === null) {
            return;
        }
        $account = Database::first(
            'SELECT a.balance, p.name AS product_name FROM accounts a JOIN products p ON p.id = a.product_id WHERE a.id = :id',
            ['id' => (int) $posting['account_id']]
        );
        if ($account === null) {
            return;
        }
        $mail = EmailTemplate::savingPosted(
            $customer['full_name'],
            (int) $posting['amount'],
            $account['product_name'],
            (int) $account['balance']
        );
        (new MessageService())->queue(
            'in_app',
            'customer:' . $posting['customer_id'],
            $mail['text'],
            $actorId,
            $mail['subject'],
            $mail['html']
        );
    }

    public function decline(int $postingId, int $actorId, ?string $note = null): void
    {
        Database::transaction(function () use ($postingId, $actorId, $note) {
            $posting = $this->lockPosting($postingId);
            if ($posting['status'] === 'approved') {
                throw HttpException::conflict('That posting is already approved. Reverse it instead.');
            }
            Database::update('postings', [
                'status'      => 'reversed',
                'approved_by' => $actorId,
                'note'        => $note ?? $posting['note'],
            ], 'id = :id', ['id' => $postingId]);
            Audit::log($actorId, 'posting.decline', 'posting:' . $postingId, ['reference' => $posting['reference'], 'note' => $note]);
        });
    }

    /** Takes an approved posting back off the account. The row stays, marked reversed. */
    public function reverse(int $postingId, int $actorId, ?string $note = null): void
    {
        Database::transaction(function () use ($postingId, $actorId, $note) {
            $posting = $this->lockPosting($postingId);
            if ($posting['status'] === 'reversed') {
                return;
            }
            if ($posting['status'] === 'approved') {
                $this->applyToBalance($posting, -1);
            }
            Database::update('postings', [
                'status'      => 'reversed',
                'approved_by' => $actorId,
                'note'        => $note ?? $posting['note'],
            ], 'id = :id', ['id' => $postingId]);
            Audit::log($actorId, 'posting.reverse', 'posting:' . $postingId, ['reference' => $posting['reference'], 'note' => $note]);
        });
    }

    /** @param int $sign +1 when approving, -1 when reversing */
    private function applyToBalance(array $posting, int $sign): void
    {
        $accountId = (int) $posting['account_id'];
        $amount    = $sign * (int) $posting['amount'];

        Database::execute(
            'UPDATE accounts SET balance = GREATEST(0, CAST(balance AS SIGNED) + :amount) WHERE id = :id',
            ['amount' => $amount, 'id' => $accountId]
        );

        // A target or basket account matures the moment it reaches what it is aiming for,
        // and drops back if a reversal takes it under again.
        $this->accounts->checkTarget($accountId);
    }

    /**
     * Who handed the money in.
     *
     * On an individual account that is always the holder. On a group's account the
     * caller may name the member who paid, so the group can see who has put in what;
     * the group still owns the money and is still paid out once. A payer is only
     * accepted for a group account, and only if that person is on the roster now —
     * otherwise the figures would credit someone who had left.
     */
    private function payer(array $account, array $data): ?int
    {
        if ($account['customer_id'] !== null) {
            return (int) $account['customer_id'];
        }

        $payerId = isset($data['customer_id']) ? (int) $data['customer_id'] : 0;
        if ($payerId < 1) {
            return null;   // a group posting with nobody named against it
        }

        $onRoster = Database::value(
            'SELECT 1 FROM group_members
              WHERE group_id = :g AND customer_id = :c AND left_on IS NULL',
            ['g' => (int) $account['group_id'], 'c' => $payerId]
        );
        if ($onRoster === false || $onRoster === null) {
            throw HttpException::badRequest('That person is not on this group\'s roster.');
        }

        return $payerId;
    }

    private function holderName(array $account): string
    {
        if ($account['customer_id'] !== null) {
            return (string) Database::value(
                'SELECT full_name FROM customers WHERE id = :id',
                ['id' => (int) $account['customer_id']]
            );
        }
        return (string) Database::value(
            'SELECT name FROM saving_groups WHERE id = :id',
            ['id' => (int) $account['group_id']]
        );
    }

    private function lockPosting(int $id): array
    {
        $posting = Database::first('SELECT * FROM postings WHERE id = :id FOR UPDATE', ['id' => $id]);
        if ($posting === null) {
            throw HttpException::notFound('That posting does not exist.');
        }
        return $posting;
    }
}
