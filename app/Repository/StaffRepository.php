<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;

/** Reads staff. Collectors carry today's round figures so the staff table can show progress. */
final class StaffRepository
{
    /** @return list<array<string,mixed>> */
    public function all(?string $role = null): array
    {
        $rows = Database::select(
            "SELECT s.*, m.name AS market,
                    (SELECT COUNT(*) FROM customers c WHERE c.collector_id = s.id AND c.status = 'active') AS savers
             FROM staff s
             LEFT JOIN markets m ON m.id = s.market_id
             WHERE s.deleted_at IS NULL AND s.role != 'super_admin'" . ($role !== null ? ' AND s.role = :role' : '') . '
             ORDER BY FIELD(s.role, :r1, :r2, :r3), s.full_name',
            ($role !== null ? ['role' => $role] : []) + ['r1' => 'super_admin', 'r2' => 'admin', 'r3' => 'collector']
        );
        return array_map([$this, 'shape'], $rows);
    }

    public function find(int $id): ?array
    {
        $row = Database::first(
            'SELECT s.*, m.name AS market FROM staff s LEFT JOIN markets m ON m.id = s.market_id
             WHERE s.id = :id AND s.deleted_at IS NULL',
            ['id' => $id]
        );
        return $row === null ? null : $this->shape($row);
    }

    /** Collector performance for a day: target against what was actually posted. */
    public function collectorPerformance(string $date): array
    {
        $rows = Database::select(
            "SELECT s.id, s.full_name, s.daily_target, s.status, m.name AS market,
                    COALESCE(SUM(CASE WHEN p.status <> 'reversed' THEN p.amount END), 0) AS collected,
                    COUNT(DISTINCT CASE WHEN p.status <> 'reversed' THEN p.customer_id END) AS savers_paid,
                    (SELECT COUNT(*) FROM customers c WHERE c.collector_id = s.id AND c.status = 'active') AS savers
             FROM staff s
             LEFT JOIN markets m ON m.id = s.market_id
             LEFT JOIN postings p ON p.collector_id = s.id AND DATE(p.posted_at) = :d
             WHERE s.role = 'collector' AND s.deleted_at IS NULL
             GROUP BY s.id, m.name
             ORDER BY collected DESC",
            ['d' => $date]
        );
        return array_map(static fn ($r) => [
            'id'          => (int) $r['id'],
            'name'        => $r['full_name'],
            'market'      => $r['market'],
            'status'      => $r['status'],
            'target'      => (int) $r['daily_target'],
            'collected'   => (int) $r['collected'],
            'savers'      => (int) $r['savers'],
            'savers_paid' => (int) $r['savers_paid'],
        ], $rows);
    }

    public function markets(): array
    {
        return array_map(
            static fn ($r) => ['id' => (int) $r['id'], 'name' => $r['name'], 'lga' => $r['lga'], 'state' => $r['state']],
            Database::select('SELECT id, name, lga, state FROM markets ORDER BY name')
        );
    }

    private function shape(array $r): array
    {
        return [
            'id'         => (int) $r['id'],
            'code'       => $r['staff_code'],
            'name'       => $r['full_name'],
            'phone'      => $r['phone'],
            'email'      => $r['email'],
            'role'       => $r['role'],
            'market'     => $r['market'],
            'market_id'  => $r['market_id'] === null ? null : (int) $r['market_id'],
            'target'     => (int) $r['daily_target'],
            'status'     => $r['status'],
            'savers'     => (int) ($r['savers'] ?? 0),
            'last_login' => $r['last_login_at'],
            'since'      => $r['created_at'],
        ];
    }
}
