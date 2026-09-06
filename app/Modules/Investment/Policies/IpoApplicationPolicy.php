<?php

namespace App\Modules\Investment\Policies;

use App\Models\User;
use App\Modules\Investment\Models\IpoApplication;

class IpoApplicationPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, IpoApplication $ipoApplication): bool
    {
        return $user->id === $ipoApplication->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, IpoApplication $ipoApplication): bool
    {
        return $user->id === $ipoApplication->user_id;
    }

    public function delete(User $user, IpoApplication $ipoApplication): bool
    {
        return $user->id === $ipoApplication->user_id;
    }
}
