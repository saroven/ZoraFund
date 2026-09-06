<?php

namespace App\Modules\Investment\Policies;

use App\Models\User;
use App\Modules\Investment\Models\Instrument;

class InstrumentPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Instrument $instrument): bool
    {
        return $user->id === $instrument->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Instrument $instrument): bool
    {
        return $user->id === $instrument->user_id;
    }

    public function delete(User $user, Instrument $instrument): bool
    {
        return $user->id === $instrument->user_id;
    }
}
