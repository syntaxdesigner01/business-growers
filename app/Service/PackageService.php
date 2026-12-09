<?php
declare(strict_types=1);

namespace App\Service;

use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;

/**
 * Food baskets.
 *
 * The basket itself is a catalogue entry — a name, a price and a list of items. What a
 * saver holds is an ordinary account on the `food_basket` product, whose target is the
 * basket's price, so money in and money out go through the same path as every other
 * product.
 *
 * There is no finish date to miss. A saver can cover five days at once, or pay nothing
 * for a fortnight, and neither is behind. When the balance reaches the price the
 * account matures and the saver collects the items — or takes the money instead, in
 * full: there is no cash-out fee.
 */
final class PackageService
{
    public function __construct(private AccountService $accounts = new AccountService())
    {
    }

    /** Put a saver on a basket. Optional, at onboarding or any time after. */
    public function subscribe(int $customerId, int $packageId, int $actorId, ?string $startedOn = null): array
    {
        return $this->accounts->open([
            'product'     => 'food_basket',
            'customer_id' => $customerId,
            'package_id'  => $packageId,
            'opened_on'   => $startedOn ?? date('Y-m-d'),
        ], $actorId);
    }

    /** The saver has paid the full price and collected the items. */
    public function deliver(int $accountId, int $actorId): void
    {
        Database::transaction(function () use ($accountId, $actorId) {
            $account = $this->lockBasket($accountId);

            if ($account['status'] === 'closed') {
                throw HttpException::conflict('That basket has already been collected or cashed out.');
            }
            if ((int) $account['balance'] < (int) $account['target_amount']) {
                throw HttpException::conflict('That basket is not fully paid yet.');
            }

            Database::update('accounts', [
                'status'    => 'closed',
                'closed_at' => date('Y-m-d H:i:s'),
                'closed_by' => $actorId,
                'note'      => 'Items collected',
            ], 'id = :id', ['id' => $accountId]);

            Audit::log($actorId, 'basket.deliver', 'account:' . $accountId, [
                'account_no' => $account['account_no'],
                'basket'     => $account['package_name'],
            ]);
        });
    }

    /**
     * The saver takes the money instead of the items. They collect the full balance —
     * the co-op charges nothing for this.
     */
    public function cashOut(int $accountId, int $actorId): array
    {
        $account = Database::first('SELECT status FROM accounts WHERE id = :id', ['id' => $accountId]);
        if ($account === null) {
            throw HttpException::notFound('That basket does not exist.');
        }
        if (!in_array($account['status'], ['active', 'matured'], true)) {
            throw HttpException::conflict('That basket has already been collected or cashed out.');
        }

        // A basket has no agreed period, so closing it is never early: the saver gets
        // everything they put in, with nothing taken off.
        $result = $this->accounts->close($accountId, $actorId);
        Audit::log($actorId, 'basket.cash_out', 'account:' . $accountId, [
            'payout' => $result['payout'],
            'fee'    => 0,
        ]);
        return $result;
    }

    /** Removes a basket a saver was put on by mistake — only while nothing has gone in. */
    public function cancel(int $accountId, int $actorId): void
    {
        $this->accounts->cancel($accountId, $actorId);
    }

    private function lockBasket(int $accountId): array
    {
        $account = Database::first(
            'SELECT a.*, pk.name AS package_name, pr.code AS product_code
               FROM accounts a
               JOIN products pr ON pr.id = a.product_id
          LEFT JOIN packages pk ON pk.id = a.package_id
              WHERE a.id = :id FOR UPDATE',
            ['id' => $accountId]
        );
        if ($account === null) {
            throw HttpException::notFound('That basket does not exist.');
        }
        if ($account['product_code'] !== 'food_basket') {
            throw HttpException::badRequest('That account is not a food basket.');
        }
        return $account;
    }
}
