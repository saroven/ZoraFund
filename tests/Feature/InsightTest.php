<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Insight\Models\Insight;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InsightTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_view_insights_index(): void
    {
        $user = User::factory()->create();

        Insight::create([
            'user_id' => $user->id,
            'type' => 'budget_warning',
            'title' => 'High Food Spending',
            'description' => 'You spent 85% of food budget.',
            'severity' => 'warning',
            'is_read' => false,
        ]);

        $response = $this->actingAs($user)->get(route('insights.index'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Insights/Index')
            ->has('insights', 1)
            ->has('summary')
            ->where('summary.total', 1)
            ->where('summary.unread', 1)
            ->where('summary.warning', 1)
        );
    }

    public function test_user_can_mark_insight_as_read(): void
    {
        $user = User::factory()->create();

        $insight = Insight::create([
            'user_id' => $user->id,
            'type' => 'budget_warning',
            'title' => 'High Food Spending',
            'description' => 'You spent 85% of food budget.',
            'severity' => 'warning',
            'is_read' => false,
        ]);

        $response = $this->actingAs($user)->patch(route('insights.read', $insight));

        $response->assertRedirect();
        $this->assertTrue($insight->fresh()->is_read);
    }

    public function test_user_can_mark_all_insights_as_read(): void
    {
        $user = User::factory()->create();

        $insight1 = Insight::create([
            'user_id' => $user->id,
            'type' => 'alert_1',
            'title' => 'Alert 1',
            'description' => 'Description 1',
            'severity' => 'info',
            'is_read' => false,
        ]);

        $insight2 = Insight::create([
            'user_id' => $user->id,
            'type' => 'alert_2',
            'title' => 'Alert 2',
            'description' => 'Description 2',
            'severity' => 'critical',
            'is_read' => false,
        ]);

        $response = $this->actingAs($user)->post(route('insights.mark-all-read'));

        $response->assertRedirect();
        $this->assertTrue($insight1->fresh()->is_read);
        $this->assertTrue($insight2->fresh()->is_read);
    }

    public function test_user_can_dismiss_insight(): void
    {
        $user = User::factory()->create();

        $insight = Insight::create([
            'user_id' => $user->id,
            'type' => 'alert_1',
            'title' => 'Alert 1',
            'description' => 'Description 1',
            'severity' => 'info',
            'is_read' => false,
        ]);

        $response = $this->actingAs($user)->delete(route('insights.destroy', $insight));

        $response->assertRedirect();
        $this->assertDatabaseMissing('insights', ['id' => $insight->id]);
    }

    public function test_user_cannot_access_or_dismiss_another_users_insight(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        $insight = Insight::create([
            'user_id' => $user2->id,
            'type' => 'secret_alert',
            'title' => 'Private Alert',
            'description' => 'Private',
            'severity' => 'critical',
            'is_read' => false,
        ]);

        // User 1 cannot mark read User 2's insight
        $response = $this->actingAs($user1)->patch(route('insights.read', $insight));
        $response->assertNotFound();

        // User 1 cannot dismiss User 2's insight
        $response = $this->actingAs($user1)->delete(route('insights.destroy', $insight));
        $response->assertNotFound();
    }
}
