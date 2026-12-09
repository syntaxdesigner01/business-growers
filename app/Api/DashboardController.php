<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\Request;
use App\Http\Response;
use App\Repository\DashboardRepository;
use App\Repository\MessageRepository;
use App\Support\Database;

/** The admin dashboard and the per-section Overview cards. */
final class DashboardController extends Controller
{
    public function show(Request $request): void
    {
        $this->admin();
        $range = $request->query('range', 'month');
        if (!in_array($range, ['days', 'month', 'year'], true)) {
            $range = 'month';
        }
        Response::ok((new DashboardRepository())->summary($range));
    }

    public function badges(Request $request): void
    {
        $this->admin();
        Response::ok((new DashboardRepository())->badges());
    }

    public function communication(Request $request): void
    {
        $this->admin();
        $messages = new MessageRepository();
        Response::ok([
            'stats' => $messages->stats(),
            'sms'   => $messages->all('sms', 50),
            'recent' => $messages->all(null, 50),
        ]);
    }

    public function audit(Request $request): void
    {
        $this->admin();
        $limit = max(1, min($request->queryInt('limit', 100) ?? 100, 500));
        Response::ok(array_map(static fn ($r) => [
            'id'         => (int) $r['id'],
            'staff'      => $r['staff'],
            'action'     => $r['action'],
            'subject'    => $r['subject'],
            'details'    => $r['details'] === null ? null : json_decode((string) $r['details'], true),
            'created_at' => $r['created_at'],
        ], Database::select(
            'SELECT a.*, s.full_name AS staff FROM audit_log a
             LEFT JOIN staff s ON s.id = a.staff_id
             ORDER BY a.id DESC LIMIT ' . $limit
        )));
    }
}
