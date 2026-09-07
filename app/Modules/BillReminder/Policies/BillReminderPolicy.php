<?php

namespace App\Modules\BillReminder\Policies;

use App\Models\User;
use App\Modules\BillReminder\Models\BillReminder;

class BillReminderPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, BillReminder $reminder): bool
    {
        return $user->id === $reminder->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, BillReminder $reminder): bool
    {
        return $user->id === $reminder->user_id;
    }

    public function delete(User $user, BillReminder $reminder): bool
    {
        return $user->id === $reminder->user_id;
    }
}
