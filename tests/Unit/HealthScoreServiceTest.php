<?php

namespace Tests\Unit;

use App\Modules\Account\Services\AccountService;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Goal\Services\GoalService;
use App\Modules\HealthScore\Services\DiagnosticsService;
use App\Modules\HealthScore\Services\HealthScoreService;
use App\Modules\Transaction\Services\TransactionService;
use Mockery;
use Tests\TestCase;

class HealthScoreServiceTest extends TestCase
{
    private function makeService(
        array $monthly = ['income' => 0, 'expense' => 0],
        array $debt = ['monthly_minimums' => 0],
        array $goals = ['overall_progress' => 0],
        float $liquid = 0.0,
    ): HealthScoreService {
        $transactions = Mockery::mock(TransactionService::class);
        $transactions->shouldReceive('getMonthlyTotals')->andReturn($monthly);

        $debts = Mockery::mock(DebtService::class);
        $debts->shouldReceive('getSummary')->andReturn($debt);

        $goalsService = Mockery::mock(GoalService::class);
        $goalsService->shouldReceive('getSummary')->andReturn($goals);

        $accounts = Mockery::mock(AccountService::class);
        $accounts->shouldReceive('getLiquidAssets')->andReturn($liquid);

        $diagnostics = Mockery::mock(DiagnosticsService::class);

        return new HealthScoreService($accounts, $debts, $goalsService, $transactions, $diagnostics);
    }

    public function test_weights_sum_to_one(): void
    {
        $this->assertEqualsWithDelta(1.0, array_sum(HealthScoreService::WEIGHTS), 0.0001);
    }

    public function test_composite_uses_protection_first_weighting(): void
    {
        // Sub-scores: savings 33, emergency 17, DTI 10, goals 80.
        // Protection-first: 33*.25 + 17*.30 + 10*.30 + 80*.15 = 28.35 -> 28 (critical).
        // Equal weights would give 35 (fair) — this pins the new weighting.
        $service = $this->makeService(
            ['income' => 10000, 'expense' => 9000],
            ['monthly_minimums' => 3600],
            ['overall_progress' => 80],
            9000.0,
        );

        $score = $service->getScore();

        $this->assertSame(33, $score['subs']['savings_rate']['score']);
        $this->assertSame(17, $score['subs']['emergency_fund']['score']);
        $this->assertSame(10, $score['subs']['debt_to_income']['score']);
        $this->assertSame(80, $score['subs']['goal_progress']['score']);
        $this->assertSame(28, $score['composite']);
        $this->assertSame('critical', $score['grade']);
    }

    public function test_perfect_inputs_score_excellent(): void
    {
        $service = $this->makeService(
            ['income' => 10000, 'expense' => 0],
            ['monthly_minimums' => 0],
            ['overall_progress' => 100],
            60000.0,
        );

        $score = $service->getScore();

        $this->assertSame(100, $score['composite']);
        $this->assertSame('excellent', $score['grade']);
    }

    public function test_empty_state_scores_unrated_when_user_has_no_financial_data(): void
    {
        // When a fresh user has no income, expense, assets, debts, or goals,
        // they should receive an unrated status rather than an alarming or inaccurate score.
        $service = $this->makeService();

        $score = $service->getScore();

        $this->assertFalse($score['has_data']);
        $this->assertSame(0, $score['composite']);
        $this->assertSame('unrated', $score['grade']);
        $this->assertSame(0, $score['subs']['savings_rate']['score']);
        $this->assertSame('Awaiting data', $score['subs']['savings_rate']['label']);
        $this->assertSame(0, $score['subs']['emergency_fund']['score']);
        $this->assertSame('Awaiting data', $score['subs']['emergency_fund']['label']);
        $this->assertSame(0, $score['subs']['debt_to_income']['score']);
        $this->assertSame('Awaiting data', $score['subs']['debt_to_income']['label']);
        $this->assertSame(0, $score['subs']['goal_progress']['score']);
        $this->assertSame('Awaiting data', $score['subs']['goal_progress']['label']);
    }

    public function test_user_with_income_and_no_debt_gets_full_debt_score(): void
    {
        // User with active cashflow and 0 debt should receive full 100 on debt-to-income.
        $service = $this->makeService(
            ['income' => 5000, 'expense' => 3000],
            ['monthly_minimums' => 0],
            ['overall_progress' => 50],
            10000.0,
        );

        $score = $service->getScore();

        $this->assertTrue($score['has_data']);
        $this->assertSame(100, $score['subs']['debt_to_income']['score']);
        $this->assertSame('0% DTI', $score['subs']['debt_to_income']['label']);
    }
}
