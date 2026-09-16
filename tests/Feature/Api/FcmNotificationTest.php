<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Notification\Channels\FcmChannel;
use App\Modules\Notification\Notifications\DueDateNotification;
use App\Modules\Notification\Services\FcmService;
use App\Modules\Notification\Support\DueItem;
use App\Modules\User\Models\UserDevice;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class FcmNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_fcm_service_dispatches_http_request_with_correct_payload(): void
    {
        Config::set('services.fcm.server_key', 'test-fake-server-key');

        Http::fake([
            'https://fcm.googleapis.com/fcm/send' => Http::response([
                'multicast_id' => 123456,
                'success' => 1,
                'failure' => 0,
                'results' => [
                    ['message_id' => '0:123456789'],
                ],
            ], 200),
        ]);

        $user = User::factory()->create();
        UserDevice::create([
            'user_id' => $user->id,
            'device_id' => 'device-uuid-1',
            'platform' => 'android',
            'fcm_token' => 'fcm-valid-token-abc',
        ]);

        $service = new FcmService;
        $result = $service->sendToUser($user, 'Bill Reminder', 'Your internet bill is due tomorrow', ['bill_id' => '100']);

        $this->assertEquals(1, $result['sent']);
        $this->assertEquals(0, $result['failed']);

        Http::assertSent(function ($request) {
            return $request->url() === 'https://fcm.googleapis.com/fcm/send'
                && $request->hasHeader('Authorization', 'key=test-fake-server-key')
                && $request['notification']['title'] === 'Bill Reminder'
                && $request['registration_ids'] === ['fcm-valid-token-abc'];
        });
    }

    public function test_fcm_service_auto_prunes_invalid_tokens(): void
    {
        Config::set('services.fcm.server_key', 'test-fake-server-key');

        Http::fake([
            'https://fcm.googleapis.com/fcm/send' => Http::response([
                'multicast_id' => 789012,
                'success' => 0,
                'failure' => 1,
                'results' => [
                    ['error' => 'NotRegistered'],
                ],
            ], 200),
        ]);

        $user = User::factory()->create();
        $device = UserDevice::create([
            'user_id' => $user->id,
            'device_id' => 'device-uuid-2',
            'platform' => 'android',
            'fcm_token' => 'fcm-expired-token-xyz',
        ]);

        $service = new FcmService;
        $service->sendToUser($user, 'Alert', 'Test Body');

        $this->assertNull($device->fresh()->fcm_token);
    }

    public function test_due_date_notification_delivers_via_fcm_channel(): void
    {
        Config::set('services.fcm.server_key', 'test-fake-server-key');

        Http::fake([
            'https://fcm.googleapis.com/fcm/send' => Http::response([
                'multicast_id' => 999,
                'success' => 1,
                'failure' => 0,
                'results' => [['message_id' => '1']],
            ], 200),
        ]);

        $user = User::factory()->create();
        UserDevice::create([
            'user_id' => $user->id,
            'device_id' => 'device-uuid-3',
            'platform' => 'ios',
            'fcm_token' => 'ios-device-token-123',
        ]);

        $dueItem = new DueItem(
            type: 'bill_due',
            payableType: 'recurring',
            payableId: 'due-1',
            title: 'Electricity Bill',
            amount: 2500,
            dueDate: Carbon::tomorrow(),
            actionUrl: '/recurring',
        );

        $user->notify(new DueDateNotification($dueItem, [FcmChannel::class]));

        Http::assertSent(function ($request) {
            return $request['registration_ids'] === ['ios-device-token-123']
                && str_contains($request['notification']['title'], 'Electricity Bill');
        });
    }

    public function test_fcm_service_handles_missing_key_gracefully_in_dev_and_testing(): void
    {
        Config::set('services.fcm.server_key', null);

        $user = User::factory()->create();
        UserDevice::create([
            'user_id' => $user->id,
            'device_id' => 'device-uuid-4',
            'platform' => 'android',
            'fcm_token' => 'fcm-token-dev',
        ]);

        $service = new FcmService;
        $result = $service->sendToUser($user, 'Dev Test', 'Mock delivery');

        $this->assertEquals(1, $result['sent']);
        $this->assertEquals(0, $result['failed']);
    }

    public function test_user_can_dispatch_test_push_notification(): void
    {
        $user = User::factory()->create();
        UserDevice::create([
            'user_id' => $user->id,
            'device_id' => 'device-test-1',
            'platform' => 'android',
            'fcm_token' => null,
        ]);

        $response = $this->actingAs($user)->postJson('/api/v1/notifications/test-push');

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'message' => 'Test notification dispatched successfully.',
                'data' => [
                    'delivered' => 1,
                    'failed' => 0,
                    'registered_devices' => 1,
                ],
            ]);

        $this->assertDatabaseHas('notifications', [
            'notifiable_id' => $user->id,
            'type' => 'App\\Notifications\\TestAlertNotification',
        ]);
    }
}
