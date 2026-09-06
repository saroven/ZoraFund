<?php

namespace App\Modules\Investment\Policies;

use App\Models\User;
use App\Modules\Investment\Models\TradeExecution;

class TradeExecutionPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, TradeExecution $tradeExecution): bool
    {
        return $user->id === $tradeExecution->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, TradeExecution $tradeExecution): bool
    {
        return $user->id === $tradeExecution->user_id;
    }

    public function delete(User $user, TradeExecution $tradeExecution): bool
    {
        return $user->id === $tradeExecution->user_id;
    }
}
