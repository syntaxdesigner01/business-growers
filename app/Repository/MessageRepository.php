<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;

/** SMS and email the office sends to savers. Rows are queued, then picked up by the sender. */
final class MessageRepository
{
    public function all(?string $channel = null, int $limit = 100): array
    {
        $rows = Database::select(
            'SELECT m.*, s.full_name AS sent_by_name FROM messages m
             LEFT JOIN staff s ON s.id = m.sent_by'
            . ($channel !== null ? ' WHERE m.channel = :channel' : '')
            . ' ORDER BY m.created_at DESC LIMIT ' . max(1, min($limit, 500)),
            $channel !== null ? ['channel' => $channel] : []
        );
        return array_map(static fn ($r) => [
            'id'         => (int) $r['id'],
            'channel'    => $r['channel'],
            'audience'   => $r['audience'],
            'body'       => $r['body'],
            'status'     => $r['status'],
            'units'      => (int) $r['units'],
            'sent_by'    => $r['sent_by_name'],
            'created_at' => $r['created_at'],
        ], $rows);
    }

    public function stats(): array
    {
        $counts = ['queued' => 0, 'sent' => 0, 'delivered' => 0, 'failed' => 0];
        foreach (Database::select('SELECT status, COUNT(*) AS n FROM messages GROUP BY status') as $row) {
            $counts[$row['status']] = (int) $row['n'];
        }
        return [
            'counts' => $counts,
            'units_this_month' => (int) Database::value(
                "SELECT COALESCE(SUM(units), 0) FROM messages WHERE created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')"
            ),
        ];
    }
}
