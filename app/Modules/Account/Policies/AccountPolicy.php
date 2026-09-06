<?php

namespace App\Modules\Account\Policies;

use App\Models\User;
use App\Modules\Account\Models\Account;

class AccountPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Account $account): bool
    {
        return $user->id === $account->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Account $account): bool
    {
        return $user->id === $account->user_id;
    }

    public function delete(User $user, Account $account): bool
    {
        return $user->id === $account->user_id;
    }

    public function restore(User $user, Account $account): bool
    {
        return $user->id === $account->user_id;
    }
}
