<?php

namespace App\Modules\Investment\Policies;

use App\Models\User;
use App\Modules\Investment\Models\BrokerageAccount;

class BrokerageAccountPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, BrokerageAccount $brokerageAccount): bool
    {
        return $user->id === $brokerageAccount->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, BrokerageAccount $brokerageAccount): bool
    {
        return $user->id === $brokerageAccount->user_id;
    }

    public function delete(User $user, BrokerageAccount $brokerageAccount): bool
    {
        return $user->id === $brokerageAccount->user_id;
    }
}
