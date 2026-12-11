<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\HealthScore\Jobs\GenerateDailyHealthScoreSnapshotJob;
use App\Modules\HealthScore\Models\HealthScoreSnapshot;
use App\Modules\HealthScore\Services\HealthScoreService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HealthScoreSnapshotTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private HealthScoreService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->service = app(HealthScoreService::class);
    }

    public function test_can_record_health_score_snapshot(): void
    {
        $snapshot = $this->service->recordSnapshot($this->user);

        $this->assertDatabaseHas('health_score_snapshots', [
            'id' => $snapshot->id,
            'user_id' => $this->user->id,
            'period_type' => 'daily',
        ]);
        $this->assertIsInt($snapshot->score);
        $this->assertIsString($snapshot->grade);
    }

    public function test_snapshot_upsert_on_same_date(): void
    {
        $first = $this->service->recordSnapshot($this->user);
        $second = $this->service->recordSnapshot($this->user);

        $this->assertEquals($first->id, $second->id);
        $this->assertEquals(1, HealthScoreSnapshot::withoutGlobalScopes()->where('user_id', $this->user->id)->count());
    }

    public function test_returns_history_and_delta(): void
    {
        // Record older snapshot
        HealthScoreSnapshot::withoutGlobalScopes()->create([
            'user_id' => $this->user->id,
            'score' => 70,
            'grade' => 'good',
            'savings_rate_score' => 60,
            'emergency_fund_score' => 80,
            'debt_to_income_score' => 70,
            'goal_progress_score' => 50,
            'snapshot_date' => now()->subDays(5)->format('Y-m-d'),
            'period_type' => 'daily',
        ]);

        $score = $this->service->getScore($this->user);

        $this->assertArrayHasKey('delta', $score);
        $this->assertArrayHasKey('history', $score);
        $this->assertNotEmpty($score['history']);
        $this->assertIsInt($score['delta']['points']);
    }

    public function test_daily_job_generates_snapshots_for_users(): void
    {
        GenerateDailyHealthScoreSnapshotJob::dispatchSync();

        $this->assertDatabaseHas('health_score_snapshots', [
            'user_id' => $this->user->id,
        ]);
    }

    public function test_history_endpoint_returns_json(): void
    {
        $response = $this->actingAs($this->user)->getJson('/api/health-score/history');

        $response->assertOk()
            ->assertJsonStructure([
                'success',
                'data' => [
                    'history',
                    'delta' => ['points', 'direction'],
                ],
            ]);
    }
}
