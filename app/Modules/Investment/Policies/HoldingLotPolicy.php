<?php

namespace App\Modules\Investment\Policies;

use App\Models\User;
use App\Modules\Investment\Models\HoldingLot;

class HoldingLotPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, HoldingLot $holdingLot): bool
    {
        return $user->id === $holdingLot->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, HoldingLot $holdingLot): bool
    {
        return $user->id === $holdingLot->user_id;
    }

    public function delete(User $user, HoldingLot $holdingLot): bool
    {
        return $user->id === $holdingLot->user_id;
    }
}
