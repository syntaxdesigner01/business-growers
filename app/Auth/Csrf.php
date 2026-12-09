<?php
declare(strict_types=1);

namespace App\Auth;

use App\Http\HttpException;
use App\Http\Request;

/**
 * One token per session, handed to the browser by GET /api/session and sent back
 * in an X-CSRF-Token header on every write.
 */
final class Csrf
{
    private const KEY = 'zd_csrf';

    public static function token(): string
    {
        Auth::start();
        if (!isset($_SESSION[self::KEY])) {
            self::rotate();
        }
        return (string) $_SESSION[self::KEY];
    }

    public static function rotate(): void
    {
        Auth::start();
        $_SESSION[self::KEY] = bin2hex(random_bytes(32));
    }

    public static function verify(Request $request): void
    {
        if (in_array($request->method, ['GET', 'HEAD', 'OPTIONS'], true)) {
            return;
        }
        $sent = $request->header('X-CSRF-Token') ?? (string) $request->input('_token', '');
        if ($sent === '' || !hash_equals(self::token(), $sent)) {
            throw HttpException::csrf();
        }
    }
}
