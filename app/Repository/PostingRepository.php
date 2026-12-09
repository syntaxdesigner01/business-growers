<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;

/** The posting ledger: every naira a collector records, pending until an admin approves it. */
final class PostingRepository
{
    private const SELECT = "SELECT p.id, p.reference, p.amount, p.method, p.channel, p.posted_at,
            p.synced_at, p.status, p.note, p.customer_id, p.group_id, p.collector_id, p.account_id,
            c.full_name AS customer, c.customer_code,
            g.name AS group_name, g.group_code,
            s.full_name AS collector, m.name AS market,
            a.account_no, pr.code AS product_code, pr.name AS product_name,
            pk.name AS package
        FROM postings p
        JOIN accounts a ON a.id = p.account_id
        JOIN products pr ON pr.id = a.product_id
        JOIN staff s ON s.id = p.collector_id
        LEFT JOIN customers c ON c.id = p.customer_id
        LEFT JOIN saving_groups g ON g.id = p.group_id
        LEFT JOIN markets m ON m.id = c.market_id
        LEFT JOIN packages pk ON pk.id = a.package_id";

    /** @param array{status?:string|null,collector_id?:int|null,customer_id?:int|null,date?:string|null,limit?:int} $filters */
    public function all(array $filters = []): array
    {
        $where = [];
        $params = [];
        foreach ([
            'status' => 'p.status', 'collector_id' => 'p.collector_id',
            'customer_id' => 'p.customer_id', 'account_id' => 'p.account_id',
        ] as $key => $column) {
            if (!empty($filters[$key])) {
                $where[] = "{$column} = :{$key}";
                $params[$key] = is_numeric($filters[$key]) ? (int) $filters[$key] : $filters[$key];
            }
        }
        if (!empty($filters['product'])) {
            $where[] = 'pr.code = :product';
            $params['product'] = $filters['product'];
        }
        if (!empty($filters['date'])) {
            $where[] = 'DATE(p.posted_at) = :date';
            $params['date'] = $filters['date'];
        }
        $limit = (int) ($filters['limit'] ?? 200);
        $sql = self::SELECT
            . ($where === [] ? '' : ' WHERE ' . implode(' AND ', $where))
            . ' ORDER BY p.posted_at DESC, p.id DESC LIMIT ' . max(1, min($limit, 1000));

        return array_map([$this, 'shape'], Database::select($sql, $params));
    }

    public function find(int $id): ?array
    {
        $row = Database::first(self::SELECT . ' WHERE p.id = :id', ['id' => $id]);
        return $row === null ? null : $this->shape($row);
    }

    public function findByReference(string $reference): ?array
    {
        $row = Database::first(self::SELECT . ' WHERE p.reference = :r', ['r' => $reference]);
        return $row === null ? null : $this->shape($row);
    }

    /** Daily totals for the dashboard wave chart. */
    public function dailyTotals(string $from, string $to): array
    {
        return array_map(
            static fn ($r) => ['date' => $r['day'], 'amount' => (int) $r['amount'], 'count' => (int) $r['n']],
            Database::select(
                "SELECT DATE(posted_at) AS day, SUM(amount) AS amount, COUNT(*) AS n
                 FROM postings WHERE status <> 'reversed' AND DATE(posted_at) BETWEEN :from AND :to
                 GROUP BY day ORDER BY day",
                ['from' => $from, 'to' => $to]
            )
        );
    }

    public function monthlyTotals(int $months = 12): array
    {
        return array_map(
            static fn ($r) => ['month' => $r['ym'], 'amount' => (int) $r['amount']],
            Database::select(
                "SELECT DATE_FORMAT(posted_at, '%Y-%m') AS ym, SUM(amount) AS amount
                 FROM postings WHERE status <> 'reversed'
                   AND posted_at >= DATE_SUB(CURDATE(), INTERVAL :m MONTH)
                 GROUP BY ym ORDER BY ym",
                ['m' => $months]
            )
        );
    }

    public function totalFor(string $date, ?int $collectorId = null): int
    {
        return (int) Database::value(
            "SELECT COALESCE(SUM(amount), 0) FROM postings
             WHERE status <> 'reversed' AND DATE(posted_at) = :d"
            . ($collectorId !== null ? ' AND collector_id = :col' : ''),
            ['d' => $date] + ($collectorId !== null ? ['col' => $collectorId] : [])
        );
    }

    public function pendingCount(): int
    {
        return (int) Database::value("SELECT COUNT(*) FROM postings WHERE status = 'pending'");
    }

    private function shape(array $r): array
    {
        return [
            'id'           => (int) $r['id'],
            'reference'    => $r['reference'],
            // A corporate posting has a group, not a saver, where the name goes.
            'customer'     => $r['customer'] ?? $r['group_name'],
            'customer_id'  => $r['customer_id'] === null ? null : (int) $r['customer_id'],
            'customer_code' => $r['customer_code'] ?? $r['group_code'],
            'group_id'     => $r['group_id'] === null ? null : (int) $r['group_id'],
            'account_id'   => (int) $r['account_id'],
            'account_no'   => $r['account_no'],
            'product'      => $r['product_code'],
            'product_name' => $r['product_name'],
            'collector'    => $r['collector'],
            'collector_id' => (int) $r['collector_id'],
            'market'       => $r['market'],
            'amount'       => (int) $r['amount'],
            'method'       => $r['method'],
            'channel'      => $r['channel'],
            'posted_at'    => $r['posted_at'],
            'synced_at'    => $r['synced_at'],
            'status'       => $r['status'],
            'note'         => $r['note'],
            'package'      => $r['package'],
            'is_package'   => $r['product_code'] === 'food_basket',
        ];
    }
}
