<?php
declare(strict_types=1);

namespace App\Api;

use App\Auth\Auth;
use App\Auth\Csrf;
use App\Http\Request;
use App\Http\Response;
use App\Repository\DashboardRepository;
use App\Repository\PackageRepository;
use App\Repository\StaffRepository;
use App\Service\LoanService;
use App\Service\ResetService;
use App\Support\Database;
use App\Support\Settings;

/** Sign in, sign out, and the two calls every screen makes when it loads. */
final class AuthController extends Controller
{
    /** Who is signed in, plus the CSRF token every write needs. */
    public function session(Request $request): void
    {
        $user = Auth::user();
        Response::ok([
            'signed_in' => $user !== null,
            'csrf'      => Csrf::token(),
            'staff'     => $user === null ? null : $this->publicStaff($user),
        ]);
    }

    public function loginAdmin(Request $request): void
    {
        Auth::attemptAdmin($request->required('email'), $request->required('password'));
        Response::ok([
            'staff'    => $this->publicStaff(Auth::user()),
            'csrf'     => Csrf::token(),
            'redirect' => '/admin',
        ]);
    }

    public function loginCollector(Request $request): void
    {
        Auth::attemptCollector($request->required('email'), $request->required('pin'));
        Response::ok([
            'staff'    => $this->publicStaff(Auth::user()),
            'csrf'     => Csrf::token(),
            'redirect' => '/collector',
        ]);
    }

    public function logout(Request $request): void
    {
        Auth::logout();
        Response::ok(['redirect' => '/staff/login']);
    }

    /** Admin self-service password reset: request a link, and consume it. */
    public function forgotPassword(Request $request): void
    {
        (new ResetService())->forgotAdminPassword($request->required('email'));
        Response::ok(['sent' => true]);
    }

    public function resetPassword(Request $request): void
    {
        (new ResetService())->resetAdminPassword($request->required('token'), $request->required('password'));
        Response::ok(['reset' => true]);
    }

    /** The collector-side half of the office's "Send code" two-factor PIN reset. */
    public function confirmCollectorReset(Request $request): void
    {
        (new ResetService())->confirmCollectorReset(
            $request->required('token'),
            $request->required('otp'),
            $request->required('pin')
        );
        Response::ok(['confirmed' => true]);
    }

    /** Reference data a screen needs once: markets, packages, settings, sidebar badges. */
    public function bootstrap(Request $request): void
    {
        $user = $this->actor();
        $staff = new StaffRepository();
        $isAdmin = Auth::isAdmin();

        Response::ok([
            'staff'       => $this->publicStaff($user),
            'markets'     => $staff->markets(),
            'packages'    => (new PackageRepository())->packages(),
            'settings'    => Settings::all(),
            'states'      => LoanService::STATES,
            'badges'      => $isAdmin ? (new DashboardRepository())->badges() : [],
            'permissions' => $this->permissionMatrix(),
            'collectors'  => $isAdmin ? array_map(
                static fn ($c) => ['id' => $c['id'], 'name' => $c['name'], 'market' => $c['market']],
                $staff->all('collector')
            ) : [],
        ]);
    }

    /** @return array<string,array<string,bool>> role → permission → allowed */
    private function permissionMatrix(): array
    {
        $matrix = [];
        foreach (Database::select('SELECT role, permission, allowed FROM role_permissions ORDER BY role, permission') as $row) {
            $matrix[$row['role']][$row['permission']] = (bool) $row['allowed'];
        }
        return $matrix;
    }

    private function publicStaff(array $staff): array
    {
        return [
            'id'          => (int) $staff['id'],
            'code'        => $staff['staff_code'],
            'name'        => $staff['full_name'],
            'role'        => $staff['role'],
            'email'       => $staff['email'],
            'phone'       => $staff['phone'],
            'market'      => $staff['market_name'] ?? null,
            'market_id'   => $staff['market_id'] === null ? null : (int) $staff['market_id'],
            'target'      => (int) $staff['daily_target'],
            'is_super'    => $staff['role'] === 'super_admin',
            'last_login'  => $staff['last_login_at'] ?? null,
        ];
    }
}
