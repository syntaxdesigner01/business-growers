<?php
declare(strict_types=1);

namespace App\Http;

use RuntimeException;

/** Thrown anywhere in an API call to end it with a status code and a message. */
final class HttpException extends RuntimeException
{
    /**
     * @param array<string,mixed> $extra Machine-readable fields merged into the JSON body,
     *                                   for the handful of failures a screen must tell
     *                                   apart from every other error of the same status.
     */
    public function __construct(string $message, private int $status = 400, private array $extra = [])
    {
        parent::__construct($message);
    }

    public function status(): int
    {
        return $this->status;
    }

    /** @return array<string,mixed> */
    public function extra(): array
    {
        return $this->extra;
    }

    public static function badRequest(string $message): self
    {
        return new self($message, 400);
    }

    public static function unauthorized(string $message = 'Please sign in.'): self
    {
        return new self($message, 401);
    }

    public static function forbidden(string $message = 'You do not have permission to do that.'): self
    {
        return new self($message, 403);
    }

    public static function notFound(string $message = 'Not found.'): self
    {
        return new self($message, 404);
    }

    public static function conflict(string $message): self
    {
        return new self($message, 409);
    }

    /**
     * A write whose CSRF token did not match. Deliberately 403 and not the usual 419:
     * Apache has no reason phrase for 419 and rewrites it to 500 on the way out, so the
     * browser could not tell an expired token from a crash and never retried. The
     * `code` is what the front end keys on, since 403 is also a permission denial.
     */
    public static function csrf(string $message = 'Your session expired. Refresh the page and try again.'): self
    {
        return new self($message, 403, ['code' => 'csrf']);
    }
}
