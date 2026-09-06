<?php

namespace Tests\Unit;

use App\Models\User;
use App\Modules\Budget\Models\Budget;
use App\Modules\Budget\Policies\BudgetPolicy;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Policies\DebtPolicy;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Policies\GoalPolicy;
use App\Modules\Insight\Models\Insight;
use App\Modules\Insight\Policies\InsightPolicy;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Policies\RecurringTransactionPolicy;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Policies\CategoryPolicy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PoliciesTest extends TestCase
{
    use RefreshDatabase;

    private User $user1;
    private User $user2;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user1 = User::factory()->create();
        $this->user2 = User::factory()->create();
    }

    public function test_goal_policy_authorizes_owner_and_denies_other_user(): void
    {
        $policy = new GoalPolicy();
        $goal = new Goal(['name' => 'Emergency Fund', 'target_amount' => 1000]);
        $goal->user_id = $this->user1->id;

        $this->assertTrue($policy::class === GoalPolicy::class);
        $this->assertTrue($policy->viewAny($this->user1));
        $this->assertTrue($policy->create($this->user1));

        $this->assertTrue($policy->view($this->user1, $goal));
        $this->assertTrue($policy->update($this->user1, $goal));
        $this->assertTrue($policy->delete($this->user1, $goal));

        $this->assertFalse($policy->view($this->user2, $goal));
        $this->assertFalse($policy->update($this->user2, $goal));
        $this->assertFalse($policy->delete($this->user2, $goal));
    }

    public function test_budget_policy_authorizes_owner_and_denies_other_user(): void
    {
        $policy = new BudgetPolicy();
        $budget = new Budget(['amount' => 500, 'month' => '2026-09']);
        $budget->user_id = $this->user1->id;

        $this->assertTrue($policy->viewAny($this->user1));
        $this->assertTrue($policy->create($this->user1));

        $this->assertTrue($policy->view($this->user1, $budget));
        $this->assertTrue($policy->update($this->user1, $budget));
        $this->assertTrue($policy->delete($this->user1, $budget));

        $this->assertFalse($policy->view($this->user2, $budget));
        $this->assertFalse($policy->update($this->user2, $budget));
        $this->assertFalse($policy->delete($this->user2, $budget));
    }

    public function test_debt_policy_authorizes_owner_and_denies_other_user(): void
    {
        $policy = new DebtPolicy();
        $debt = new Debt(['name' => 'Car Loan', 'type' => 'car_loan', 'total_amount' => 15000, 'current_balance' => 10000]);
        $debt->user_id = $this->user1->id;

        $this->assertTrue($policy->viewAny($this->user1));
        $this->assertTrue($policy->create($this->user1));

        $this->assertTrue($policy->view($this->user1, $debt));
        $this->assertTrue($policy->update($this->user1, $debt));
        $this->assertTrue($policy->delete($this->user1, $debt));

        $this->assertFalse($policy->view($this->user2, $debt));
        $this->assertFalse($policy->update($this->user2, $debt));
        $this->assertFalse($policy->delete($this->user2, $debt));
    }

    public function test_recurring_transaction_policy_authorizes_owner_and_denies_other_user(): void
    {
        $policy = new RecurringTransactionPolicy();
        $recurring = new RecurringTransaction(['name' => 'Netflix', 'type' => 'expense', 'amount' => 15, 'frequency' => 'monthly', 'next_due_date' => now()]);
        $recurring->user_id = $this->user1->id;

        $this->assertTrue($policy->viewAny($this->user1));
        $this->assertTrue($policy->create($this->user1));

        $this->assertTrue($policy->view($this->user1, $recurring));
        $this->assertTrue($policy->update($this->user1, $recurring));
        $this->assertTrue($policy->delete($this->user1, $recurring));

        $this->assertFalse($policy->view($this->user2, $recurring));
        $this->assertFalse($policy->update($this->user2, $recurring));
        $this->assertFalse($policy->delete($this->user2, $recurring));
    }

    public function test_insight_policy_authorizes_owner_and_denies_other_user(): void
    {
        $policy = new InsightPolicy();
        $insight = new Insight(['type' => 'low_balance', 'title' => 'Warning', 'description' => 'Low funds', 'severity' => 'warning']);
        $insight->user_id = $this->user1->id;

        $this->assertTrue($policy->viewAny($this->user1));
        $this->assertTrue($policy->create($this->user1));

        $this->assertTrue($policy->view($this->user1, $insight));
        $this->assertTrue($policy->update($this->user1, $insight));
        $this->assertTrue($policy->delete($this->user1, $insight));

        $this->assertFalse($policy->view($this->user2, $insight));
        $this->assertFalse($policy->update($this->user2, $insight));
        $this->assertFalse($policy->delete($this->user2, $insight));
    }

    public function test_category_policy_prevents_system_category_mutation_and_protects_custom_categories(): void
    {
        $policy = new CategoryPolicy();

        $systemCategory = new Category(['name' => 'Food', 'type' => 'expense', 'is_system' => true]);
        $userCategory = new Category(['name' => 'Hobby', 'type' => 'expense', 'is_system' => false]);
        $userCategory->user_id = $this->user1->id;

        // View system category is allowed for all users
        $this->assertTrue($policy->view($this->user1, $systemCategory));
        $this->assertTrue($policy->view($this->user2, $systemCategory));

        // System category cannot be updated or deleted by anyone
        $this->assertFalse($policy->update($this->user1, $systemCategory));
        $this->assertFalse($policy->delete($this->user1, $systemCategory));

        // Custom category operations are allowed for owner, denied for other user
        $this->assertTrue($policy->view($this->user1, $userCategory));
        $this->assertTrue($policy->update($this->user1, $userCategory));
        $this->assertTrue($policy->delete($this->user1, $userCategory));

        $this->assertFalse($policy->view($this->user2, $userCategory));
        $this->assertFalse($policy->update($this->user2, $userCategory));
        $this->assertFalse($policy->delete($this->user2, $userCategory));
    }
}
