<?php
declare(strict_types=1);

namespace App\Http;

use App\Auth\Csrf;
use App\Support\Database;
use Throwable;

/**
 * Matches /api/... requests to a controller method. Patterns may hold {placeholders},
 * which arrive as extra arguments after the Request.
 */
final class Router
{
    /** @var list<array{method:string,regex:string,keys:list<string>,handler:array{0:class-string,1:string}}> */
    private array $routes = [];

    public function get(string $pattern, array $handler): void
    {
        $this->add('GET', $pattern, $handler);
    }

    public function post(string $pattern, array $handler): void
    {
        $this->add('POST', $pattern, $handler);
    }

    public function patch(string $pattern, array $handler): void
    {
        $this->add('PATCH', $pattern, $handler);
    }

    public function delete(string $pattern, array $handler): void
    {
        $this->add('DELETE', $pattern, $handler);
    }

    private function add(string $method, string $pattern, array $handler): void
    {
        $keys  = [];
        $regex = preg_replace_callback('~\{(\w+)}~', static function ($m) use (&$keys) {
            $keys[] = $m[1];
            return '([^/]+)';
        }, $pattern);
        $this->routes[] = ['method' => $method, 'regex' => '~^' . $regex . '$~', 'keys' => $keys, 'handler' => $handler];
    }

    /** Runs the matching route and prints JSON. Returns false when no API route matches the path. */
    public function dispatch(Request $request): bool
    {
        $pathMatched = false;
        foreach ($this->routes as $route) {
            if (!preg_match($route['regex'], $request->path, $m)) {
                continue;
            }
            $pathMatched = true;
            if ($route['method'] !== $request->method) {
                continue;
            }
            $this->run($request, $route['handler'], array_slice($m, 1));
            return true;
        }
        if ($pathMatched) {
            Response::error('That method is not allowed on this endpoint.', 405);
            return true;
        }
        return false;
    }

    private function run(Request $request, array $handler, array $params): void
    {
        [$class, $method] = $handler;
        try {
            Csrf::verify($request);
            (new $class())->{$method}($request, ...$params);
        } catch (HttpException $e) {
            Response::error($e->getMessage(), $e->status(), $e->extra());
        } catch (Throwable $e) {
            if (Database::connection()->inTransaction()) {
                Database::connection()->rollBack();
            }
            // The detail goes to the log, never to the caller — except when APP_DEBUG=1
            // is set in .env, for diagnosing a host where the log itself isn't reachable.
            // Off by default and never set by anything in this repo; see .env.example.
            error_log('[zion-api] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
            $extra = (getenv('APP_DEBUG') ?: '') === '1'
                ? ['debug' => $e->getMessage() . ' @ ' . basename($e->getFile()) . ':' . $e->getLine() . ' (' . get_class($e) . ')']
                : [];
            Response::error('Something went wrong. Please try again.', 500, $extra);
        }
    }
}
