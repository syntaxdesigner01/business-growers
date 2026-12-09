<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;

/** Cash a collector hands in to the office at the end of a round. */
final class RemittanceRepository
{
    private const SELECT = 'SELECT r.*, s.full_name AS collector, m.name AS market, cf.full_name AS confirmed_by_name
        FROM remittances r
        JOIN staff s ON s.id = r.collector_id
        JOIN markets m ON m.id = r.market_id
        LEFT JOIN staff cf ON cf.id = r.confirmed_by';

    public function all(?string $status = null, ?int $collectorId = null): array
    {
        $where = [];
        $params = [];
        if ($status !== null) {
            $where[] = 'r.status = :status';
            $params['status'] = $status;
        }
        if ($collectorId !== null) {
            $where[] = 'r.collector_id = :col';
            $params['col'] = $collectorId;
        }
        $rows = Database::select(
            self::SELECT . ($where === [] ? '' : ' WHERE ' . implode(' AND ', $where)) . ' ORDER BY r.round_date DESC, r.id DESC',
            $params
        );
        return array_map([$this, 'shape'], $rows);
    }

    public function find(int $id): ?array
    {
        $row = Database::first(self::SELECT . ' WHERE r.id = :id', ['id' => $id]);
        return $row === null ? null : $this->shape($row);
    }

    public function forRound(int $collectorId, string $date): ?array
    {
        $row = Database::first(
            self::SELECT . ' WHERE r.collector_id = :col AND r.round_date = :d',
            ['col' => $collectorId, 'd' => $date]
        );
        return $row === null ? null : $this->shape($row);
    }

    public function pendingCount(): int
    {
        return (int) Database::value("SELECT COUNT(*) FROM remittances WHERE status = 'pending'");
    }

    private function shape(array $r): array
    {
        $expected = (int) $r['expected'];
        $handedIn = (int) $r['handed_in'];
        return [
            'id'           => (int) $r['id'],
            'reference'    => $r['reference'],
            'collector'    => $r['collector'],
            'collector_id' => (int) $r['collector_id'],
            'market'       => $r['market'],
            'round_date'   => $r['round_date'],
            'expected'     => $expected,
            'handed_in'    => $handedIn,
            'difference'   => $handedIn - $expected,
            'method'       => $r['method'],
            'status'       => $r['status'],
            'confirmed_by' => $r['confirmed_by_name'],
            'confirmed_at' => $r['confirmed_at'],
            'note'         => $r['note'],
        ];
    }
}
