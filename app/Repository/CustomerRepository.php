<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;

/**
 * Reads savers, with what they hold rolled in.
 *
 * A saver can hold several accounts at once, so the list views carry the total held and
 * how many accounts it is spread across; the detail view lists them. There is no agreed
 * daily amount and no cycle to report a day number against.
 */
final class CustomerRepository
{
    /** One row per saver: their details plus a roll-up of the accounts they hold. */
    private const SELECT = "SELECT c.id, c.customer_code, c.full_name, c.phone, c.email, c.stall, c.trade,
            c.status, c.created_at, c.market_id, c.collector_id,
            m.name AS market, s.full_name AS collector,
            COALESCE(a.held, 0)      AS held,
            COALESCE(a.accounts, 0)  AS accounts,
            a.products,
            a.last_paid
        FROM customers c
        JOIN markets m ON m.id = c.market_id
        LEFT JOIN staff s ON s.id = c.collector_id
        LEFT JOIN (
            SELECT ac.customer_id,
                   SUM(ac.balance)        AS held,
                   COUNT(*)               AS accounts,
                   GROUP_CONCAT(p.name ORDER BY p.sort_order SEPARATOR ', ') AS products,
                   MAX(ac.updated_at)     AS last_paid
              FROM accounts ac
              JOIN products p ON p.id = ac.product_id
             WHERE ac.status IN ('active','matured')
             GROUP BY ac.customer_id
        ) a ON a.customer_id = c.id";

    /**
     * @param array{status?:string|null,collector_id?:int|null,market_id?:int|null,
     *              product?:string|null,search?:string|null} $filters
     * @return list<array<string,mixed>>
     */
    public function all(array $filters = []): array
    {
        [$where, $params] = $this->filters($filters);
        $rows = Database::select(self::SELECT . $where . ' ORDER BY c.full_name', $params);
        return array_map([$this, 'shape'], $rows);
    }

    public function find(int $id): ?array
    {
        $row = Database::first(self::SELECT . ' WHERE c.id = :id', ['id' => $id]);
        if ($row === null) {
            return null;
        }
        $customer = $this->shape($row);
        $customer['accounts_held'] = (new AccountRepository())->forCustomer($id);
        return $customer;
    }

    /** The saver picker in the loan form and the collector filters need a light list. */
    public function pickList(?int $collectorId = null): array
    {
        $rows = Database::select(
            "SELECT c.id, c.customer_code, c.full_name, m.name AS market,
                    COALESCE(SUM(a.balance), 0) AS held,
                    COUNT(a.id) AS accounts
             FROM customers c
             JOIN markets m ON m.id = c.market_id
             LEFT JOIN accounts a ON a.customer_id = c.id AND a.status IN ('active','matured')
             WHERE c.status = 'active'" . ($collectorId !== null ? ' AND c.collector_id = :col' : '') . '
             GROUP BY c.id, c.customer_code, c.full_name, m.name
             ORDER BY c.full_name',
            $collectorId !== null ? ['col' => $collectorId] : []
        );
        return array_map(static fn ($r) => [
            'id'       => (int) $r['id'],
            'code'     => $r['customer_code'],
            'name'     => $r['full_name'],
            'market'   => $r['market'],
            'balance'  => (int) $r['held'],
            'accounts' => (int) $r['accounts'],
        ], $rows);
    }

    /**
     * Savers a collector should see on today's round, with what they have already paid
     * today and the accounts the collector can post into.
     *
     * Nobody is "due" and nobody is behind — saving is at the customer's will — so this
     * carries days-since-last-payment as a prompt instead of a debt.
     */
    public function roundFor(int $collectorId, string $date): array
    {
        $rows = Database::select(
            "SELECT c.id, c.customer_code, c.full_name, c.phone, c.stall, c.trade,
                    COALESCE(SUM(DISTINCT a.balance), 0) AS held,
                    COALESCE(t.paid_today, 0)  AS paid_today,
                    l.last_posted
             FROM customers c
             LEFT JOIN accounts a ON a.customer_id = c.id AND a.status IN ('active','matured')
             LEFT JOIN (
                 SELECT customer_id, SUM(amount) AS paid_today FROM postings
                  WHERE DATE(posted_at) = :d AND status <> 'reversed' GROUP BY customer_id
             ) t ON t.customer_id = c.id
             LEFT JOIN (
                 SELECT customer_id, MAX(posted_at) AS last_posted FROM postings
                  WHERE status <> 'reversed' GROUP BY customer_id
             ) l ON l.customer_id = c.id
             WHERE c.collector_id = :col AND c.status = 'active'
             GROUP BY c.id, c.customer_code, c.full_name, c.phone, c.stall, c.trade, t.paid_today, l.last_posted
             ORDER BY c.full_name",
            ['col' => $collectorId, 'd' => $date]
        );

        $accounts = (new AccountRepository())->forCollectorRound($collectorId);

        return array_map(static function ($r) use ($accounts, $date) {
            $id = (int) $r['id'];
            $last = $r['last_posted'];
            return [
                'id'         => $id,
                'code'       => $r['customer_code'],
                'name'       => $r['full_name'],
                'phone'      => $r['phone'],
                'stall'      => $r['stall'],
                'trade'      => $r['trade'],
                'balance'    => (int) $r['held'],
                'paid_today' => (int) $r['paid_today'],
                'paid'       => (int) $r['paid_today'] > 0,
                'last_paid'  => $last,
                // Calendar days between postings, not a time-of-day subtraction — a
                // saver who paid earlier today must read as 0, never -1.
                'days_since' => $last === null
                    ? null
                    : (int) (new \DateTime($date))->diff(new \DateTime(substr((string) $last, 0, 10)))->days,
                'accounts'   => $accounts[$id] ?? [],
            ];
        }, $rows);
    }

    /** @return array{active:int,pending:int,paused:int,closed:int,total:int} */
    public function counts(): array
    {
        $counts = ['active' => 0, 'pending' => 0, 'paused' => 0, 'closed' => 0];
        foreach (Database::select('SELECT status, COUNT(*) AS n FROM customers GROUP BY status') as $row) {
            $counts[$row['status']] = (int) $row['n'];
        }
        $counts['total'] = array_sum($counts);
        return $counts;
    }

    private function filters(array $filters): array
    {
        $where = [];
        $params = [];
        if (!empty($filters['status'])) {
            $where[] = 'c.status = :status';
            $params['status'] = $filters['status'];
        }
        if (!empty($filters['collector_id'])) {
            $where[] = 'c.collector_id = :collector_id';
            $params['collector_id'] = (int) $filters['collector_id'];
        }
        if (!empty($filters['market_id'])) {
            $where[] = 'c.market_id = :market_id';
            $params['market_id'] = (int) $filters['market_id'];
        }
        if (!empty($filters['product'])) {
            $where[] = "EXISTS (SELECT 1 FROM accounts ap JOIN products pp ON pp.id = ap.product_id
                                 WHERE ap.customer_id = c.id AND pp.code = :product
                                   AND ap.status IN ('active','matured'))";
            $params['product'] = $filters['product'];
        }
        if (!empty($filters['search'])) {
            $where[] = '(c.full_name LIKE :q OR c.customer_code LIKE :q OR c.phone LIKE :q)';
            $params['q'] = '%' . $filters['search'] . '%';
        }
        return [$where === [] ? '' : ' WHERE ' . implode(' AND ', $where), $params];
    }

    private function shape(array $r): array
    {
        return [
            'id'           => (int) $r['id'],
            'code'         => $r['customer_code'],
            'name'         => $r['full_name'],
            'phone'        => $r['phone'],
            'email'        => $r['email'],
            'market'       => $r['market'],
            'market_id'    => (int) $r['market_id'],
            'stall'        => $r['stall'],
            'trade'        => $r['trade'],
            'collector'    => $r['collector'],
            'collector_id' => $r['collector_id'] === null ? null : (int) $r['collector_id'],
            'status'       => $r['status'],
            'balance'      => (int) ($r['held'] ?? 0),
            'accounts'     => (int) ($r['accounts'] ?? 0),
            'products'     => $r['products'],
            'last_paid'    => $r['last_paid'],
            'joined'       => $r['created_at'],
        ];
    }
}
