<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Goal\Models\Goal;
use App\Modules\Insight\Models\Insight;
use App\Modules\Insight\Services\InsightEngine;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InsightEngineTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Account $account;

    private InsightEngine $engine;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create(['currency' => 'USD']);
        $this->account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Main Account',
            'balance' => 5000,
            'currency' => 'USD',
            'is_active' => true,
        ]);
        $this->engine = app(InsightEngine::class);
    }

    public function test_check_spending_spike_rule_and_sql_subquery(): void
    {
        // Past 10 days: $100 per day
        for ($i = 1; $i <= 10; $i++) {
            Transaction::create([
                'user_id' => $this->user->id,
                'account_id' => $this->account->id,
                'type' => 'debit',
                'amount' => 100,
                'transaction_date' => now()->subDays($i)->toDateString(),
            ]);
        }

        // Today: $400 (4x daily average)
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 400,
            'transaction_date' => today()->toDateString(),
        ]);

        $this->engine->analyze($this->user->id);

        $insight = Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'spending_spike')
            ->active()
            ->first();

        $this->assertNotNull($insight);
        $this->assertSame('Unusual spending detected today', $insight->title);
        $this->assertStringContainsString('USD 400.00', $insight->description);

        // Auto-resolution: add a huge transaction in past days so today spending is no longer >3x average
        for ($i = 11; $i <= 20; $i++) {
            Transaction::create([
                'user_id' => $this->user->id,
                'account_id' => $this->account->id,
                'type' => 'debit',
                'amount' => 500,
                'transaction_date' => now()->subDays($i)->toDateString(),
            ]);
        }

        $this->engine->analyze($this->user->id);

        $activeSpike = Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'spending_spike')
            ->active()
            ->first();

        $this->assertNull($activeSpike);
    }

    public function test_check_high_spending_rule_and_auto_resolution(): void
    {
        $foodCategory = Category::create(['user_id' => $this->user->id, 'name' => 'Food', 'type' => 'expense']);
        $billsCategory = Category::create(['user_id' => $this->user->id, 'name' => 'Bills', 'type' => 'expense']);

        // Food = 800, Bills = 200 (Total 1000, Food = 80%)
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $foodCategory->id,
            'type' => 'debit',
            'amount' => 800,
            'transaction_date' => now()->toDateString(),
        ]);
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $billsCategory->id,
            'type' => 'debit',
            'amount' => 200,
            'transaction_date' => now()->toDateString(),
        ]);

        $this->engine->analyze($this->user->id);

        $foodInsight = Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'high_spending')
            ->active()
            ->get()
            ->first(fn ($i) => ($i->data['category_id'] ?? null) === $foodCategory->id);

        $this->assertNotNull($foodInsight);
        $this->assertSame('High spending on Food', $foodInsight->title);
        $this->assertStringContainsString('USD 800.00', $foodInsight->description);

        // Dilute spending: add 3000 to Bills -> Food becomes 800/4000 = 20% (<= 30%)
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $billsCategory->id,
            'type' => 'debit',
            'amount' => 3000,
            'transaction_date' => now()->toDateString(),
        ]);

        $this->engine->analyze($this->user->id);

        $activeFoodInsight = Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'high_spending')
            ->active()
            ->get()
            ->first(fn ($i) => ($i->data['category_id'] ?? null) === $foodCategory->id);

        $this->assertNull($activeFoodInsight);
    }

    public function test_check_low_balance_rule_and_auto_resolution(): void
    {
        $lowAccount = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Checking',
            'balance' => 500,
            'currency' => 'USD',
            'is_active' => true,
        ]);

        $this->engine->analyze($this->user->id);

        $insight = Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'low_balance')
            ->active()
            ->first();

        $this->assertNotNull($insight);
        $this->assertStringContainsString('Checking account has only USD 500.00', $insight->description);

        // Restore balance above threshold
        $lowAccount->update(['balance' => 2500]);

        $this->engine->analyze($this->user->id);

        $activeInsight = Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'low_balance')
            ->active()
            ->first();

        $this->assertNull($activeInsight);
    }

    public function test_check_goal_progress_rule_and_auto_resolution(): void
    {
        $goal = Goal::create([
            'user_id' => $this->user->id,
            'name' => 'Vacation',
            'target_amount' => 10000,
            'current_amount' => 1000,
            'target_date' => now()->addDays(5)->toDateString(),
            'status' => 'active',
        ]);
        $goal->created_at = now()->subDays(30);
        $goal->save();

        $this->engine->analyze($this->user->id);

        $insight = Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'goal_at_risk')
            ->active()
            ->first();

        $this->assertNotNull($insight);
        $this->assertSame("Goal 'Vacation' is behind schedule", $insight->title);

        // Mark goal as completed
        $goal->update(['current_amount' => 10000, 'status' => 'completed']);

        $this->engine->analyze($this->user->id);

        $activeInsight = Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'goal_at_risk')
            ->active()
            ->first();

        $this->assertNull($activeInsight);
    }

    public function test_check_income_drop_rule(): void
    {
        Carbon::setTestNow(now()->startOfMonth()->addDays(16));

        // Last month income: $10,000
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'credit',
            'amount' => 10000,
            'transaction_date' => now()->subMonth()->toDateString(),
        ]);

        // This month income: $2,000 (-80%)
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'credit',
            'amount' => 2000,
            'transaction_date' => now()->toDateString(),
        ]);

        $this->engine->analyze($this->user->id);

        $insight = Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'income_drop')
            ->active()
            ->first();

        $this->assertNotNull($insight);
        $this->assertSame('Income has decreased significantly', $insight->title);
        $this->assertStringContainsString('USD 2,000.00', $insight->description);

        Carbon::setTestNow();
    }
}
