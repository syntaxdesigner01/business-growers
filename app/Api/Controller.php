<?php
declare(strict_types=1);

namespace App\Api;

use App\Auth\Auth;

/** Shared helpers for the API controllers. */
abstract class Controller
{
    /** The signed-in staff member, or a 401. */
    protected function actor(string ...$roles): array
    {
        return Auth::require(...$roles);
    }

    protected function admin(): array
    {
        return Auth::require('admin', 'super_admin');
    }

    protected function superAdmin(): array
    {
        return Auth::require('super_admin');
    }

    protected function collector(): array
    {
        return Auth::require('collector');
    }

    protected function actorId(): int
    {
        return (int) $this->actor()['id'];
    }
}
