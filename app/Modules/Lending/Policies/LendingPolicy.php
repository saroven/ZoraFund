<?php

namespace App\Modules\Lending\Policies;

use App\Models\User;
use App\Modules\Lending\Models\Lending;

class LendingPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Lending $lending): bool
    {
        return $user->id === $lending->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Lending $lending): bool
    {
        return $user->id === $lending->user_id;
    }

    public function delete(User $user, Lending $lending): bool
    {
        return $user->id === $lending->user_id;
    }
}
