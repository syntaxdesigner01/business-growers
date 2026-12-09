<?php
declare(strict_types=1);

/**
 * Front controller. Apache (FallbackResource) and `php -S … public/index.php` send every
 * request that is not a real file in /public here.
 *
 * Order: real files → /api → /health → page routes (with their sign-in guards).
 */

require dirname(__DIR__) . '/app/bootstrap.php';

// Load the classes we need for this file. The rest of the app is loaded by the autoloader.

use App\Auth\Auth;
use App\Http\Request;
use App\Support\Database;
use App\View;

$routes  = require ZD_ROOT . '/app/routes.php';
$request = Request::fromGlobals();
$path    = $request->path;

// Built-in dev server: let it serve real files from /public itself.
if (PHP_SAPI === 'cli-server' && $path !== '/' && is_file(__DIR__ . $path)) {
    return false;
}

if (str_starts_with($path, '/api/')) {
    Auth::start();
    /** @var App\Http\Router $api */
    $api = require ZD_ROOT . '/app/api.php';
    if ($api->dispatch($request)) {
        exit;
    }
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'No such endpoint.']);
    exit;
}

if ($path === '/health') {
    header('Content-Type: application/json');
    echo json_encode(['app' => 'ok', 'php' => PHP_VERSION, 'database' => Database::status()], JSON_PRETTY_PRINT);
    exit;
}

/**
 * Pages used to come in pairs — a desktop one and a phone one under /m. They are single
 * responsive pages now, so the old phone paths move on permanently.
 */
const GONE = [
    '/m'             => '/',
    '/m/about'       => '/about',
    '/m/contact'     => '/contact',
    '/m/privacy'     => '/privacy',
    '/m/staff/login' => '/collector/login',
    '/m/collector'   => '/collector',
];

if (isset(GONE[$path])) {
    header('Location: ' . GONE[$path], true, 301);
    exit;
}

/** View names that no longer exist, now that each page is one responsive view. */
const MERGED_VIEWS = [
    'Mobile'        => '/',
    'MobileAbout'   => '/about',
    'MobileContact' => '/contact',
    'MobilePrivacy' => '/privacy',
    'CollectorApp'  => '/collector',
    'CollectorDesk' => '/collector',
];

// Old design-file names still work: /Admin.html and the older /Admin.dc.html both → /admin
if (preg_match('~^/([A-Za-z]+)\.(?:dc\.)?html$~', $path, $m)) {
    if (isset(MERGED_VIEWS[$m[1]])) {
        header('Location: ' . MERGED_VIEWS[$m[1]], true, 301);
        exit;
    }
    foreach ($routes as $route => $config) {
        if ($config['view'] === $m[1]) {
            header('Location: ' . $route, true, 301);
            exit;
        }
    }
}

if (!isset($routes[$path])) {
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
       . '<title>Not found</title><body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;background:#F4FAF5;color:#0B1F3A">'
       . '<div style="text-align:center"><h1 style="color:#1C8236">Page not found</h1><p><a style="color:#1C8236" href="/">Back to home</a></p></div>';
    exit;
}

$route = $routes[$path];

// Staff pages need the right role; savers never sign in at all.
if (!empty($route['guard'])) {
    $user = Auth::user();
    if ($user === null) {
        header('Location: ' . $route['login'] . '?next=' . urlencode($path), true, 302);
        exit;
    }
    if (!in_array($user['role'], $route['guard'], true)) {
        // Signed in, but on the wrong console: send them to the one they can use.
        $home = $user['role'] === 'collector' ? '/collector' : '/admin';
        header('Location: ' . $home, true, 302);
        exit;
    }
}

// Already signed in and looking at a login page: go on through.
if (!empty($route['guest'])) {
    $user = Auth::user();
    if ($user !== null) {
        header('Location: ' . ($user['role'] === 'collector' ? '/collector' : '/admin'), true, 302);
        exit;
    }
}

$view = new View(ZD_ROOT . '/views', $routes, ZD_ROOT . '/storage/cache');
header('Content-Type: text/html; charset=utf-8');
echo $view->render($path, $route);
