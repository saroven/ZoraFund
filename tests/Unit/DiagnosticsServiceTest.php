<?php

namespace Tests\Unit;

use App\Modules\HealthScore\Services\DiagnosticsService;
use Tests\TestCase;

class DiagnosticsServiceTest extends TestCase
{
    private DiagnosticsService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new DiagnosticsService();
    }

    private function makeRaw(
        float $income = 0,
        float $expense = 0,
        float $minimums = 0,
        float $progress = 0,
        float $liquid = 0,
    ): array {
        return [
            'monthly' => ['income' => $income, 'expense' => $expense],
            'debtSummary' => ['monthly_minimums' => $minimums],
            'goalSummary' => ['overall_progress' => $progress],
            'liquidAssets' => $liquid,
        ];
    }

    public function test_returns_four_diagnostic_items(): void
    {
        $diagnostics = $this->service->buildDiagnostics($this->makeRaw());

        $this->assertCount(4, $diagnostics);
    }

    public function test_each_item_has_required_keys(): void
    {
        $diagnostics = $this->service->buildDiagnostics($this->makeRaw(
            income: 5000, expense: 2000, minimums: 500, progress: 60, liquid: 12000
        ));

        foreach ($diagnostics as $item) {
            $this->assertArrayHasKey('key', $item);
            $this->assertArrayHasKey('label', $item);
            $this->assertArrayHasKey('value', $item);
            $this->assertArrayHasKey('score', $item);
            $this->assertArrayHasKey('recommendation', $item);
            $this->assertIsInt($item['score']);
            $this->assertIsString($item['recommendation']);
        }
    }

    public function test_uses_slug_keys(): void
    {
        $diagnostics = $this->service->buildDiagnostics($this->makeRaw());
        $keys = array_column($diagnostics, 'key');

        $this->assertContains('savings_rate', $keys);
        $this->assertContains('emergency_fund', $keys);
        $this->assertContains('debt_to_income', $keys);
        $this->assertContains('goal_progress', $keys);
    }

    public function test_excellent_savings_gets_positive_recommendation(): void
    {
        $diagnostics = $this->service->buildDiagnostics($this->makeRaw(
            income: 10000, expense: 1000,
        ));

        $savings = collect($diagnostics)->firstWhere('key', 'savings_rate');

        $this->assertGreaterThanOrEqual(80, $savings['score']);
        $this->assertStringContainsString('Excellent', $savings['recommendation']);
    }

    public function test_zero_income_scores_zero_savings(): void
    {
        $diagnostics = $this->service->buildDiagnostics($this->makeRaw(income: 0, expense: 0));

        $savings = collect($diagnostics)->firstWhere('key', 'savings_rate');

        $this->assertSame(0, $savings['score']);
        $this->assertStringContainsString('Critical', $savings['recommendation']);
    }

    public function test_high_dti_gets_warning_recommendation(): void
    {
        $diagnostics = $this->service->buildDiagnostics($this->makeRaw(
            income: 5000, minimums: 2500,
        ));

        $dti = collect($diagnostics)->firstWhere('key', 'debt_to_income');

        $this->assertStringContainsString('consolidation', $dti['recommendation']);
    }

    public function test_healthy_emergency_fund_gets_positive_recommendation(): void
    {
        $diagnostics = $this->service->buildDiagnostics($this->makeRaw(
            expense: 3000, liquid: 24000,
        ));

        $emergency = collect($diagnostics)->firstWhere('key', 'emergency_fund');

        $this->assertGreaterThanOrEqual(80, $emergency['score']);
        $this->assertStringContainsString('6+ months', $emergency['recommendation']);
    }

    public function test_low_goal_progress_gets_urgent_recommendation(): void
    {
        $diagnostics = $this->service->buildDiagnostics($this->makeRaw(progress: 10));

        $goal = collect($diagnostics)->firstWhere('key', 'goal_progress');

        $this->assertSame(10, $goal['score']);
        $this->assertStringContainsString('urgent', $goal['recommendation']);
    }
}
