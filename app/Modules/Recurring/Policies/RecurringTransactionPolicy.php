<?php

namespace App\Modules\Recurring\Policies;

use App\Models\User;
use App\Modules\Recurring\Models\RecurringTransaction;

class RecurringTransactionPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, RecurringTransaction $recurring): bool
    {
        return $user->id === $recurring->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, RecurringTransaction $recurring): bool
    {
        return $user->id === $recurring->user_id;
    }

    public function delete(User $user, RecurringTransaction $recurring): bool
    {
        return $user->id === $recurring->user_id;
    }
}
