<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Recurring\Models\RecurringTransaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_view_dashboard_with_recurring_schedules(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Main Checking',
            'type' => 'bank',
            'balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);

        RecurringTransaction::create([
            'user_id' => $user->id,
            'type' => 'expense',
            'account_id' => $account->id,
            'name' => 'Apartment Rent',
            'amount' => 20000,
            'frequency' => 'monthly',
            'next_due_date' => now()->addDays(5)->toDateString(),
            'status' => 'active',
        ]);

        $response = $this->actingAs($user)->get(route('dashboard'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Dashboard')
            ->has('netWorth')
            ->has('accountsSummary')
            ->has('upcomingRecurring', 1)
            ->has('recurringSummary')
            ->where('upcomingRecurring.0.name', 'Apartment Rent')
            ->where('recurringSummary.active_count', 1)
        );
    }
}
