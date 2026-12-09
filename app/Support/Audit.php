<?php
declare(strict_types=1);

namespace App\Support;

/** Every write action records a row here. Financial rows are never hard-deleted, so this is the trail. */
final class Audit
{
    public static function log(?int $staffId, string $action, string $subject, array $details = []): void
    {
        Database::insert('audit_log', [
            'staff_id' => $staffId,
            'action'   => $action,
            'subject'  => $subject,
            'details'  => $details === [] ? null : json_encode($details, JSON_UNESCAPED_UNICODE),
        ]);
    }
}
