<?php
declare(strict_types=1);

namespace App\Http;

/** The current request: method, path, query string and the decoded JSON body. */
final class Request
{
    private array $body;

    public function __construct(
        public readonly string $method,
        public readonly string $path,
        private array $query = [],
        ?array $body = null,
    ) {
        $this->body = $body ?? [];
    }

    public static function fromGlobals(): self
    {
        $path = '/' . trim((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH), '/');
        $raw  = file_get_contents('php://input') ?: '';
        $body = $_POST;
        if ($raw !== '' && str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'json')) {
            $decoded = json_decode($raw, true);
            $body = is_array($decoded) ? $decoded : [];
        }
        return new self(strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET'), $path, $_GET, $body);
    }

    public function query(string $key, ?string $default = null): ?string
    {
        $value = $this->query[$key] ?? null;
        return is_scalar($value) && (string) $value !== '' ? (string) $value : $default;
    }

    public function queryInt(string $key, ?int $default = null): ?int
    {
        $value = $this->query($key);
        return $value !== null && is_numeric($value) ? (int) $value : $default;
    }

    public function input(string $key, mixed $default = null): mixed
    {
        return $this->body[$key] ?? $default;
    }

    /** @return array<string,mixed> */
    public function all(): array
    {
        return $this->body;
    }

    public function string(string $key, ?string $default = null): ?string
    {
        $value = $this->input($key, $default);
        if (!is_scalar($value)) {
            return $default;
        }
        $value = trim((string) $value);
        return $value === '' ? $default : $value;
    }

    public function required(string $key): string
    {
        $value = $this->string($key);
        if ($value === null) {
            throw HttpException::badRequest("`{$key}` is required.");
        }
        return $value;
    }

    /** Money is always a whole number of naira. */
    public function requiredInt(string $key, int $min = 0): int
    {
        $value = $this->input($key);
        if (!is_numeric($value)) {
            throw HttpException::badRequest("`{$key}` must be a number.");
        }
        $value = (int) $value;
        if ($value < $min) {
            throw HttpException::badRequest("`{$key}` must be at least {$min}.");
        }
        return $value;
    }

    public function optionalInt(string $key): ?int
    {
        $value = $this->input($key);
        return is_numeric($value) ? (int) $value : null;
    }

    public function enum(string $key, array $allowed, ?string $default = null): ?string
    {
        $value = $this->string($key, $default);
        if ($value !== null && !in_array($value, $allowed, true)) {
            throw HttpException::badRequest("`{$key}` must be one of: " . implode(', ', $allowed) . '.');
        }
        return $value;
    }

    public function header(string $name): ?string
    {
        $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
        return isset($_SERVER[$key]) ? (string) $_SERVER[$key] : null;
    }
}
