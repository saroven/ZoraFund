<?php

namespace App\Modules\Investment\Policies;

use App\Models\User;
use App\Modules\Investment\Models\Investment;
use App\Modules\Investment\Models\InvestmentSale;

class InvestmentSalePolicy
{
    public function view(User $user, InvestmentSale $sale): bool
    {
        return $user->id === $sale->user_id;
    }

    public function create(User $user, Investment $investment): bool
    {
        return $user->id === $investment->user_id;
    }

    public function delete(User $user, InvestmentSale $sale): bool
    {
        return $user->id === $sale->user_id;
    }
}
