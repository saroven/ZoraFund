<?php

namespace App\Modules\Investment\Policies;

use App\Models\User;
use App\Modules\Investment\Models\FixedIncome;

class FixedIncomePolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, FixedIncome $fixedIncome): bool
    {
        return $user->id === $fixedIncome->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, FixedIncome $fixedIncome): bool
    {
        return $user->id === $fixedIncome->user_id;
    }

    public function delete(User $user, FixedIncome $fixedIncome): bool
    {
        return $user->id === $fixedIncome->user_id;
    }
}
