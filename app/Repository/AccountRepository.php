<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;
use App\Support\Interest;

/**
 * Reads accounts — what savers and groups actually hold.
 *
 * Every row carries its product, its term and rate, and what it would pay out if it
 * were closed today, so a screen never has to work interest out for itself.
 */
final class AccountRepository
{
    private const SELECT = "SELECT a.*,
            pr.code AS product_code, pr.name AS product_name, pr.family, pr.holder,
            pr.withdraw_at_will, pr.allow_rollover, pr.has_target,
            pt.label AS term_label,
            c.full_name AS customer_name, c.customer_code, c.market_id,
            g.name AS group_name, g.group_code,
            m.name AS market,
            s.full_name AS collector,
            pk.name AS package_name,
            (SELECT MAX(po.posted_at) FROM postings po
              WHERE po.account_id = a.id AND po.status <> 'reversed') AS last_paid
        FROM accounts a
        JOIN products pr ON pr.id = a.product_id
        LEFT JOIN product_terms pt ON pt.product_id = a.product_id AND pt.term_months = a.term_months
        LEFT JOIN customers c ON c.id = a.customer_id
        LEFT JOIN saving_groups g ON g.id = a.group_id
        LEFT JOIN markets m ON m.id = c.market_id
        LEFT JOIN staff s ON s.id = a.collector_id
        LEFT JOIN packages pk ON pk.id = a.package_id";

    /**
     * @param array{product?:string|null,status?:string|null,customer_id?:int|null,group_id?:int|null,
     *              collector_id?:int|null,holder?:string|null,maturing_in?:int|null,search?:string|null} $filters
     */
    public function all(array $filters = []): array
    {
        $where = [];
        $params = [];

        if (!empty($filters['product'])) {
            $where[] = 'pr.code = :product';
            $params['product'] = $filters['product'];
        }
        if (!empty($filters['status'])) {
            $where[] = 'a.status = :status';
            $params['status'] = $filters['status'];
        }
        foreach (['customer_id' => 'a.customer_id', 'group_id' => 'a.group_id', 'collector_id' => 'a.collector_id'] as $k => $col) {
            if (!empty($filters[$k])) {
                $where[] = "{$col} = :{$k}";
                $params[$k] = (int) $filters[$k];
            }
        }
        if (($filters['holder'] ?? null) === 'group') {
            $where[] = 'a.group_id IS NOT NULL';
        } elseif (($filters['holder'] ?? null) === 'individual') {
            $where[] = 'a.customer_id IS NOT NULL';
        }
        if (!empty($filters['maturing_in'])) {
            $where[] = "a.status = 'active' AND a.matures_on IS NOT NULL
                        AND a.matures_on BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL :days DAY)";
            $params['days'] = (int) $filters['maturing_in'];
        }
        if (!empty($filters['search'])) {
            $where[] = '(a.account_no LIKE :q OR c.full_name LIKE :q OR g.name LIKE :q OR c.customer_code LIKE :q)';
            $params['q'] = '%' . $filters['search'] . '%';
        }

        $sql = self::SELECT
            . ($where === [] ? '' : ' WHERE ' . implode(' AND ', $where))
            . ' ORDER BY a.matures_on IS NULL, a.matures_on, a.id DESC';

        return array_map([$this, 'shape'], Database::select($sql, $params));
    }

    public function find(int $id): ?array
    {
        $row = Database::first(self::SELECT . ' WHERE a.id = :id', ['id' => $id]);
        if ($row === null) {
            return null;
        }
        $account = $this->shape($row);
        $account['postings'] = Database::select(
            "SELECT p.id, p.reference, p.amount, p.method, p.channel, p.posted_at, p.status,
                    s.full_name AS collector
               FROM postings p LEFT JOIN staff s ON s.id = p.collector_id
              WHERE p.account_id = :a ORDER BY p.posted_at DESC, p.id DESC LIMIT 50",
            ['a' => $id]
        );
        if ($row['group_id'] !== null) {
            $account['members'] = (new GroupRepository())->members((int) $row['group_id']);
        }
        return $account;
    }

    /** Every account a saver holds, for the profile drawer. */
    public function forCustomer(int $customerId): array
    {
        return $this->all(['customer_id' => $customerId]);
    }

    /**
     * The accounts a collector can post into today, keyed by saver id — so the app can
     * show "which account?" chips without a call per saver.
     *
     * @return array<int, list<array<string,mixed>>>
     */
    public function forCollectorRound(int $collectorId): array
    {
        $rows = Database::select(
            "SELECT a.id, a.account_no, a.customer_id, a.balance, a.target_amount, a.matures_on,
                    pr.code AS product_code, pr.name AS product_name, pt.label AS term_label
               FROM accounts a
               JOIN customers c ON c.id = a.customer_id
               JOIN products pr ON pr.id = a.product_id
          LEFT JOIN product_terms pt ON pt.product_id = a.product_id AND pt.term_months = a.term_months
              WHERE c.collector_id = :col AND c.status = 'active'
                AND a.status IN ('active','matured')
              ORDER BY pr.sort_order, a.id",
            ['col' => $collectorId]
        );

        $byCustomer = [];
        foreach ($rows as $r) {
            $byCustomer[(int) $r['customer_id']][] = [
                'id'         => (int) $r['id'],
                'account_no' => $r['account_no'],
                'product'    => $r['product_code'],
                'label'      => $r['product_name'],
                'term'       => $r['term_label'],
                'balance'    => (int) $r['balance'],
                'target'     => $r['target_amount'] === null ? null : (int) $r['target_amount'],
                'matures_on' => $r['matures_on'],
            ];
        }
        return $byCustomer;
    }

    /** What the co-op holds, split by product — the dashboard's headline figure. */
    public function heldByProduct(): array
    {
        return array_map(
            static fn ($r) => [
                'product'  => $r['code'],
                'name'     => $r['name'],
                'held'     => (int) $r['held'],
                'accounts' => (int) $r['n'],
            ],
            Database::select(
                "SELECT pr.code, pr.name, COALESCE(SUM(a.balance), 0) AS held, COUNT(a.id) AS n
                   FROM products pr
              LEFT JOIN accounts a ON a.product_id = pr.id AND a.status IN ('active','matured')
                  WHERE pr.family <> 'credit'
               GROUP BY pr.id, pr.code, pr.name
               ORDER BY pr.sort_order"
            )
        );
    }

    /** Accounts reaching their term soon, with the interest that will fall due. */
    public function maturing(int $days = 30): array
    {
        return $this->all(['maturing_in' => $days]);
    }

    /** @return array<string,int> */
    public function counts(): array
    {
        $counts = ['active' => 0, 'matured' => 0, 'closed' => 0, 'rolled_over' => 0, 'cancelled' => 0, 'pending' => 0];
        foreach (Database::select('SELECT status, COUNT(*) AS n FROM accounts GROUP BY status') as $row) {
            $counts[$row['status']] = (int) $row['n'];
        }
        $counts['total'] = array_sum($counts);
        return $counts;
    }

    /** @return array<string,int> accounts per product code, for the filter chips */
    public function countsByProduct(): array
    {
        $out = [];
        foreach (Database::select(
            "SELECT pr.code, COUNT(a.id) AS n FROM products pr
          LEFT JOIN accounts a ON a.product_id = pr.id AND a.status IN ('active','matured')
           GROUP BY pr.id, pr.code ORDER BY pr.sort_order"
        ) as $row) {
            $out[$row['code']] = (int) $row['n'];
        }
        return $out;
    }

    public function heldTotal(): int
    {
        return (int) Database::value("SELECT COALESCE(SUM(balance), 0) FROM accounts WHERE status IN ('active','matured')");
    }

    private function shape(array $r): array
    {
        $balance  = (int) $r['balance'];
        $target   = $r['target_amount'] === null ? null : (int) $r['target_amount'];
        $interest = Interest::earned($r);
        // What this account will earn if it runs its full term. Before maturity
        // `interest_due` is 0 — breaking early pays no interest — but a screen listing
        // what falls due soon needs the figure the saver is actually working towards.
        $atMaturity = Interest::flat(
            (int) $r['principal'] > 0 ? (int) $r['principal'] : $balance,
            (float) $r['rate_pct']
        );

        return [
            'id'            => (int) $r['id'],
            'account_no'    => $r['account_no'],
            'product'       => $r['product_code'],
            'product_name'  => $r['product_name'],
            'family'        => $r['family'],
            'holder_kind'   => $r['group_id'] !== null ? 'group' : 'individual',
            'holder'        => $r['group_id'] !== null ? $r['group_name'] : $r['customer_name'],
            'holder_code'   => $r['group_id'] !== null ? $r['group_code'] : $r['customer_code'],
            'customer_id'   => $r['customer_id'] === null ? null : (int) $r['customer_id'],
            'group_id'      => $r['group_id'] === null ? null : (int) $r['group_id'],
            'market'        => $r['market'],
            'collector'     => $r['collector'],
            'collector_id'  => $r['collector_id'] === null ? null : (int) $r['collector_id'],
            'package'       => $r['package_name'],
            'term_months'   => (int) $r['term_months'],
            'rate_pct'      => (float) $r['rate_pct'],
            'term_label'    => $r['term_label'],
            'target'        => $target,
            'principal'     => (int) $r['principal'],
            'balance'       => $balance,
            // What it would pay out today: balance plus interest, with nothing deducted.
            'interest_due'  => $interest,
            'interest_at_maturity' => $atMaturity,
            'payout'        => $balance + $interest,
            'payout_at_maturity'   => $balance + $atMaturity,
            'interest_paid' => (int) $r['interest_paid'],
            'progress'      => $target !== null && $target > 0 ? min(100, (int) round($balance / $target * 100)) : null,
            'opened_on'     => $r['opened_on'],
            'matures_on'    => $r['matures_on'],
            'early'         => Interest::isEarly($r),
            'can_withdraw_at_will' => (bool) $r['withdraw_at_will'],
            'can_roll_over' => (bool) $r['allow_rollover'],
            'status'        => $r['status'],
            'last_paid'     => $r['last_paid'],
            'note'          => $r['note'],
        ];
    }
}
