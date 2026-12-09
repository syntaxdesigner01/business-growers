<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Support\Audit;
use App\Support\Database;
use App\Support\Settings;

/** Settings and the roles & permissions matrix. Super admin only. */
final class SettingsController extends Controller
{
    public function index(Request $request): void
    {
        $this->admin();
        Response::ok([
            'settings'    => Settings::all(),
            'permissions' => $this->matrix(),
        ]);
    }

    /**
     * Settings that no longer exist. The client removed every fee and the 30-day cycle,
     * so these keys are refused outright rather than quietly written back and ignored.
     */
    private const RETIRED = [
        'cycle_days'              => 'There is no savings cycle any more — a term belongs to the product.',
        'min_daily_amount'        => 'There is no agreed daily amount — savers put in what they like.',
        'package_cash_out_fee'    => 'Cashing out a basket is free. The co-op charges no fees.',
        'withdrawal_notice_days'  => 'Notice is set in hours now — use withdrawal_notice_hours (48).',
    ];

    public function update(Request $request): void
    {
        $this->superAdmin();
        $values = $request->input('settings');
        if (!is_array($values) || $values === []) {
            throw HttpException::badRequest('Nothing to save.');
        }
        foreach ($values as $key => $value) {
            if (!is_string($key) || !is_scalar($value)) {
                throw HttpException::badRequest('Settings must be simple values.');
            }
            if (isset(self::RETIRED[$key])) {
                throw HttpException::badRequest(self::RETIRED[$key]);
            }
            Settings::set($key, (string) $value);
        }
        Audit::log($this->actorId(), 'settings.update', 'settings', array_keys($values));
        Response::ok(Settings::all());
    }

    /** The on/off grid on Settings → Roles & permissions. */
    public function permissions(Request $request): void
    {
        $this->superAdmin();
        $changes = $request->input('permissions');
        if (!is_array($changes) || $changes === []) {
            throw HttpException::badRequest('Nothing to save.');
        }

        Database::transaction(function () use ($changes) {
            foreach ($changes as $role => $perms) {
                if (!in_array($role, ['super_admin', 'admin', 'collector'], true) || !is_array($perms)) {
                    throw HttpException::badRequest('Unknown role in the permission list.');
                }
                foreach ($perms as $permission => $allowed) {
                    Database::execute(
                        'INSERT INTO role_permissions (role, permission, allowed) VALUES (:role, :perm, :allowed)
                         ON DUPLICATE KEY UPDATE allowed = :allowed2',
                        [
                            'role'     => $role,
                            'perm'     => (string) $permission,
                            'allowed'  => $allowed ? 1 : 0,
                            'allowed2' => $allowed ? 1 : 0,
                        ]
                    );
                }
            }
        });

        Audit::log($this->actorId(), 'permissions.update', 'role_permissions', array_keys($changes));
        Response::ok($this->matrix());
    }

    private function matrix(): array
    {
        $matrix = [];
        foreach (Database::select('SELECT role, permission, allowed FROM role_permissions ORDER BY role, permission') as $row) {
            $matrix[$row['role']][$row['permission']] = (bool) $row['allowed'];
        }
        return $matrix;
    }
}
