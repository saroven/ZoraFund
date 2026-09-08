<?php

namespace App\Modules\Notification\Policies;

use App\Models\User;
use App\Modules\Notification\Models\ReminderRule;

class ReminderRulePolicy
{
    public function view(User $user, ReminderRule $rule): bool
    {
        return $user->id === $rule->user_id;
    }

    public function update(User $user, ReminderRule $rule): bool
    {
        return $user->id === $rule->user_id;
    }
}
