<?php
declare(strict_types=1);

namespace App\Auth;

use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;

/**
 * Staff sign-in and the current session.
 * Admins and super admins use email + password; collectors use phone + PIN.
 * Savers never log in — they hear from the office by SMS/email.
 */
final class Auth
{
    private const SESSION_KEY = 'zd_staff_id';

    public static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        session_name('zd_session');
        session_set_cookie_params([
            'lifetime' => 0,
            'path'     => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure'   => (($_SERVER['HTTPS'] ?? '') !== '') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https',
        ]);
        session_start();
    }

    /** @return array<string,mixed>|null the signed-in staff row, with market name joined */
    public static function user(): ?array
    {
        self::start();
        $id = $_SESSION[self::SESSION_KEY] ?? null;
        if (!is_int($id)) {
            return null;
        }
        static $cache = null;
        static $cachedId = null;
        if ($cache !== null && $cachedId === $id) {
            return $cache;
        }
        $cache = Database::first(
            'SELECT s.*, m.name AS market_name FROM staff s
             LEFT JOIN markets m ON m.id = s.market_id
             WHERE s.id = :id AND s.deleted_at IS NULL',
            ['id' => $id]
        );
        $cachedId = $id;
        if ($cache !== null && $cache['status'] === 'suspended') {
            self::logout();
            return null;
        }
        return $cache;
    }

    public static function id(): ?int
    {
        $user = self::user();
        return $user === null ? null : (int) $user['id'];
    }

    public static function check(): bool
    {
        return self::user() !== null;
    }

    public static function role(): ?string
    {
        return self::user()['role'] ?? null;
    }

    public static function isAdmin(): bool
    {
        return in_array(self::role(), ['admin', 'super_admin'], true);
    }

    public static function isSuperAdmin(): bool
    {
        return self::role() === 'super_admin';
    }

    /** Admin console sign-in. */
    public static function attemptAdmin(string $email, string $password): array
    {
        $staff = Database::first(
            "SELECT * FROM staff WHERE email = :email AND role IN ('admin','super_admin') AND deleted_at IS NULL",
            ['email' => strtolower($email)]
        );
        if ($staff === null || $staff['password_hash'] === null || !password_verify($password, (string) $staff['password_hash'])) {
            throw HttpException::unauthorized('That email and password do not match.');
        }
        return self::signIn($staff);
    }

    /** Collector app sign-in. */
    public static function attemptCollector(string $email, string $pin): array
    {
        $staff = Database::first(
            "SELECT * FROM staff WHERE email = :email AND role = 'collector' AND deleted_at IS NULL",
            ['email' => strtolower(trim($email))]
        );
        if ($staff === null || $staff['pin_hash'] === null || !password_verify($pin, (string) $staff['pin_hash'])) {
            throw HttpException::unauthorized('That email and PIN do not match.');
        }
        return self::signIn($staff);
    }

    public static function logout(): void
    {
        self::start();
        $id = $_SESSION[self::SESSION_KEY] ?? null;
        $_SESSION = [];
        session_regenerate_id(true);
        if (is_int($id)) {
            Audit::log($id, 'auth.logout', 'staff:' . $id);
        }
    }

    /** Blocks the call unless the signed-in staff member holds one of the given roles. */
    public static function require(string ...$roles): array
    {
        $user = self::user();
        if ($user === null) {
            throw HttpException::unauthorized();
        }
        if ($roles !== [] && !in_array($user['role'], $roles, true)) {
            throw HttpException::forbidden();
        }
        return $user;
    }

    /** Checks the role_permissions matrix edited in Settings → Roles & permissions. */
    public static function can(string $permission): bool
    {
        $role = self::role();
        if ($role === null) {
            return false;
        }
        if ($role === 'super_admin') {
            return true;
        }
        return (bool) Database::value(
            'SELECT allowed FROM role_permissions WHERE role = :role AND permission = :perm',
            ['role' => $role, 'perm' => $permission]
        );
    }

    public static function requirePermission(string $permission): array
    {
        $user = self::require();
        if (!self::can($permission)) {
            throw HttpException::forbidden('Your role cannot do that.');
        }
        return $user;
    }

    /** Phones are typed with spaces and sometimes +234. Store and compare them as 0803…. */
    public static function normalisePhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (str_starts_with($digits, '234')) {
            $digits = '0' . substr($digits, 3);
        }
        return $digits;
    }

    private static function signIn(array $staff): array
    {
        if ($staff['status'] === 'suspended') {
            throw HttpException::forbidden('This account is suspended. Talk to the office.');
        }
        if ($staff['status'] === 'pending') {
            throw HttpException::forbidden('This account has not been activated yet. Ask the office to activate it.');
        }
        self::start();
        session_regenerate_id(true);
        $_SESSION[self::SESSION_KEY] = (int) $staff['id'];
        Csrf::rotate();
        Database::update('staff', ['last_login_at' => date('Y-m-d H:i:s')], 'id = :id', ['id' => (int) $staff['id']]);
        Audit::log((int) $staff['id'], 'auth.login', 'staff:' . $staff['id'], ['role' => $staff['role']]);
        return $staff;
    }
}
