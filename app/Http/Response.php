<?php
declare(strict_types=1);

namespace App\Http;

/** JSON out, in one shape: { ok: true, data: … } or { ok: false, error: "…" }. */
final class Response
{
    public static function ok(mixed $data = null, int $status = 200): void
    {
        self::send(['ok' => true, 'data' => $data], $status);
    }

    public static function error(string $message, int $status = 400, array $extra = []): void
    {
        self::send(['ok' => false, 'error' => $message] + $extra, $status);
    }

    private static function send(array $payload, int $status): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}
