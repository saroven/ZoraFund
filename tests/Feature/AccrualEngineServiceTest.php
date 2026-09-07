<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Investment\Models\FixedIncome;
use App\Modules\Investment\Services\AccrualEngineService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccrualEngineServiceTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private AccrualEngineService $engine;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create(['plan' => 'pro']);
        $this->engine = app(AccrualEngineService::class);
    }

    public function test_daily_accrual_calculation_and_aggregation(): void
    {
        $startDate = Carbon::today()->subDays(10)->toDateString();
        $maturityDate = Carbon::today()->addYear()->toDateString();

        $fdr = new FixedIncome([
            'bank' => 'DBBL',
            'kind' => 'FDR',
            'principal' => 365000, // 365,000 * 10% / 365 = 100 per day
            'rate' => 10,
            'start_date' => $startDate,
            'maturity_date' => $maturityDate,
            'status' => 'open',
        ]);
        $fdr->user_id = $this->user->id;
        $fdr->save();

        $processed = $this->engine->processDailyAccruals(Carbon::today());

        $this->assertEquals(1, $processed);
        $this->assertDatabaseHas('daily_accrued_incomes', [
            'user_id' => $this->user->id,
            'investment_id' => $fdr->id,
            'accrued_date' => Carbon::today()->toDateString(),
            'daily_amount' => 100.0,
            'cumulative_amount' => 1000.0,
        ]);

        $totalAccrued = $this->engine->getTotalAccruedInterestForUser($this->user->id);
        $this->assertEquals(1000.0, $totalAccrued);
    }
}
