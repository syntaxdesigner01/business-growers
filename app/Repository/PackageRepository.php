<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;

/**
 * Food baskets: the catalogue the office sets up, and the savers saving towards one.
 *
 * The catalogue is still its own tables — a basket is the only product with an item
 * list and a shop price. What a saver holds, though, is an ordinary account, so the
 * subscription reads come from `accounts` and carry no finish date: there is nothing
 * to be late for.
 */
final class PackageRepository
{
    /** The packages the office set up in Settings → Package setup, with their item lists. */
    public function packages(bool $onlyActive = false): array
    {
        $rows = Database::select(
            'SELECT id, name, daily_amount, days_total, active FROM packages'
            . ($onlyActive ? ' WHERE active = 1' : '') . ' ORDER BY daily_amount'
        );
        $items = [];
        foreach (Database::select('SELECT package_id, id, item, quantity FROM package_items ORDER BY sort_order, id') as $item) {
            $items[(int) $item['package_id']][] = [
                'id'       => (int) $item['id'],
                'item'     => $item['item'],
                'quantity' => $item['quantity'],
            ];
        }
        return array_map(static fn ($r) => [
            'id'     => (int) $r['id'],
            'name'   => $r['name'],
            'daily'  => (int) $r['daily_amount'],
            'days'   => (int) $r['days_total'],
            'target' => (int) $r['daily_amount'] * (int) $r['days_total'],
            'active' => (bool) $r['active'],
            'items'  => $items[(int) $r['id']] ?? [],
        ], $rows);
    }

    /**
     * Savers saving towards a basket. These are accounts on the food_basket product.
     *
     * @param array{status?:string|null,customer_id?:int|null} $filters
     */
    public function subscriptions(array $filters = []): array
    {
        $accounts = (new AccountRepository())->all(
            ['product' => 'food_basket']
            + (!empty($filters['customer_id']) ? ['customer_id' => (int) $filters['customer_id']] : [])
            + (!empty($filters['status']) ? ['status' => $filters['status']] : [])
        );
        return array_map([$this, 'shape'], $accounts);
    }

    public function findSubscription(int $accountId): ?array
    {
        $account = (new AccountRepository())->find($accountId);
        if ($account === null || $account['product'] !== 'food_basket') {
            return null;
        }
        return $this->shape($account);
    }

    /** Money held towards baskets, kept separate from the rest on the dashboard. */
    public function heldForPackages(): int
    {
        return (int) Database::value(
            "SELECT COALESCE(SUM(a.balance), 0) FROM accounts a JOIN products p ON p.id = a.product_id
              WHERE p.code = 'food_basket' AND a.status IN ('active','matured')"
        );
    }

    /** Baskets paid in full and waiting to be collected. */
    public function readyCount(): int
    {
        return (int) Database::value(
            "SELECT COUNT(*) FROM accounts a JOIN products p ON p.id = a.product_id
              WHERE p.code = 'food_basket' AND a.status = 'matured'"
        );
    }

    /**
     * Shapes an account as the baskets screen reads it. There is no days_paid,
     * days_left or expected_finish any more: progress is money against the price.
     */
    private function shape(array $a): array
    {
        $target  = (int) ($a['target'] ?? 0);
        $balance = (int) $a['balance'];
        return [
            'id'            => $a['id'],
            'account_no'    => $a['account_no'],
            'customer'      => $a['holder'],
            'customer_id'   => $a['customer_id'],
            'customer_code' => $a['holder_code'],
            'market'        => $a['market'],
            'package'       => $a['package'],
            'balance'       => $balance,
            'target'        => $target,
            'remaining'     => max(0, $target - $balance),
            'progress'      => $a['progress'] ?? 0,
            'started_on'    => $a['opened_on'],
            'last_paid'     => $a['last_paid'],
            // 'saving' until the price is reached, then 'ready' to collect.
            'status'        => $a['status'] === 'matured' ? 'ready' : ($a['status'] === 'active' ? 'saving' : $a['status']),
            // Kept so callers reading this shape see the answer plainly: nothing is charged.
            'cash_out_fee'  => 0,
            'cash_out_payout' => $balance,
        ];
    }
}
