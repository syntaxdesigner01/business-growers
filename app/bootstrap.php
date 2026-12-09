<?php
declare(strict_types=1);

/**
 * Boots the application: PSR-4 autoloading for App\ out of /app, .env values into getenv(),
 * error handling and the Lagos time zone. Required once by public/index.php.
 */

define('ZD_ROOT', dirname(__DIR__));

spl_autoload_register(static function (string $class): void {
    if (!str_starts_with($class, 'App\\')) {
        return;
    }
    $file = ZD_ROOT . '/app/' . str_replace('\\', '/', substr($class, 4)) . '.php';
    if (is_file($file)) {
        require $file;
    }
});

// Docker passes DB settings as real environment variables. A plain `php -S` run reads .env instead.
if (is_file(ZD_ROOT . '/.env')) {
    foreach (file(ZD_ROOT . '/.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = explode('=', $line, 2);
        $key = trim($key);
        if (getenv($key) === false) {
            putenv($key . '=' . trim($value, " \t\"'"));
        }
    }
}

date_default_timezone_set('Africa/Lagos');

$isLocal = (getenv('APP_ENV') ?: 'local') === 'local';
ini_set('display_errors', $isLocal ? '1' : '0');
error_reporting(E_ALL);

/**
 * The router catches whatever a controller throws, but anything raised before it
 * runs — reading the request, starting the session, rendering a page — had no
 * handler at all and fell through to PHP's own fatal output. That answered an API
 * call with HTML, and either way it printed the file, the line and the message.
 *
 * The detail belongs in the log. The caller gets a sentence, as JSON on /api so
 * the client can still parse the reply.
 */
set_exception_handler(static function (Throwable $e): void {
    error_log('[zion-fatal] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());

    if (headers_sent()) {
        return;
    }

    $path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

    if (str_starts_with($path, '/api/')) {
        http_response_code(500);
        header('Content-Type: application/json');
        echo json_encode(['ok' => false, 'error' => 'Something went wrong. Please try again.']);
        return;
    }

    http_response_code(500);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><meta charset="utf-8"><title>Something went wrong</title>'
       . '<p style="font:16px system-ui;padding:40px">Something went wrong. Please try again.</p>';
});
