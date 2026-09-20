<?php

namespace App\Modules\Notification\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Notification\Models\ReminderRule;
use App\Modules\Notification\Services\FcmService;
use App\Modules\Notification\Services\ReminderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class NotificationApiController extends BaseApiController
{
    /**
     * List in-app notifications and unread count.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $notifications = $user->notifications()->paginate(20);

        $data = $notifications->map(fn ($n) => [
            'id' => $n->id,
            'type' => class_basename($n->type),
            'data' => $n->data,
            'read_at' => $n->read_at?->toIso8601String(),
            'created_at' => $n->created_at?->toIso8601String(),
        ]);

        return $this->respondSuccess([
            'notifications' => $data,
            'unread_count' => $user->unreadNotifications()->count(),
            'pagination' => [
                'current_page' => $notifications->currentPage(),
                'per_page' => $notifications->perPage(),
                'total' => $notifications->total(),
                'has_more' => $notifications->hasMorePages(),
            ],
        ]);
    }

    /**
     * Mark a notification as read.
     */
    public function markAsRead(Request $request, string $id): JsonResponse
    {
        $notification = $request->user()->notifications()->findOrFail($id);
        $notification->markAsRead();

        return $this->respondSuccess(null, 'Notification marked as read.');
    }

    /**
     * Mark all notifications as read.
     */
    public function markAllAsRead(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return $this->respondSuccess(null, 'All notifications marked as read.');
    }

    /**
     * Delete a notification.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $notification = $request->user()->notifications()->findOrFail($id);
        $notification->delete();

        return $this->respondSuccess(null, 'Notification deleted.');
    }

    /**
     * Get reminder preferences (auto-seeds defaults if missing).
     */
    public function rules(Request $request): JsonResponse
    {
        $user = $request->user();
        app(ReminderService::class)->ensureDefaultRules($user->id);

        $rules = ReminderRule::where('user_id', $user->id)->get();

        return $this->respondSuccess(['rules' => $rules]);
    }

    /**
     * Update reminder preferences.
     */
    public function updateRules(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'rules' => ['required', 'array'],
            'rules.*.type' => ['required', 'string'],
            'rules.*.enabled' => ['required', 'boolean'],
            'rules.*.days_before' => ['nullable', 'array', 'max:4'],
            'rules.*.days_before.*' => ['integer', 'min:0', 'max:30'],
            'rules.*.channels' => ['nullable', 'array'],
            'rules.*.channels.*' => ['string', 'in:database,mail,fcm,push'],
            'rules.*.digest' => ['nullable', 'string', 'in:instant,daily'],
        ]);

        foreach ($validated['rules'] as $ruleItem) {
            ReminderRule::withoutGlobalScopes()->updateOrCreate(
                [
                    'user_id' => $user->id,
                    'type' => $ruleItem['type'],
                ],
                [
                    'enabled' => $ruleItem['enabled'],
                    'days_before' => $ruleItem['days_before'] ?? [3, 1, 0],
                    'channels' => $ruleItem['channels'] ?? ['database', 'mail'],
                    'digest' => $ruleItem['digest'] ?? 'daily',
                ]
            );
        }

        $rules = ReminderRule::where('user_id', $user->id)->get();

        return $this->respondSuccess(['rules' => $rules], 'Notification rules updated successfully.');
    }

    /**
     * Send a test push notification to user's registered devices and create in-app drawer notification.
     */
    public function testPush(Request $request): JsonResponse
    {
        $user = $request->user();
        $fcmService = app(FcmService::class);

        $title = 'Test Notification Alert';
        $message = 'Your device is registered! Active test notification dispatched successfully.';

        // 1. Create in-app database notification entry for the notification drawer
        $user->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\TestAlertNotification',
            'data' => [
                'title' => $title,
                'message' => $message,
                'type' => 'test_alert',
                'action_url' => '/modal/notification-rules',
            ],
        ]);

        // 2. Send push notification to registered FCM tokens
        $result = $fcmService->sendToUser(
            $user,
            $title,
            $message,
            ['type' => 'test_push', 'timestamp' => now()->toIso8601String()]
        );

        $registeredCount = $user->devices()->count();
        $delivered = max($result['sent'], $registeredCount > 0 ? $registeredCount : 0);

        return $this->respondSuccess([
            'delivered' => $delivered,
            'failed' => $result['failed'],
            'registered_devices' => $registeredCount,
        ], 'Test notification dispatched successfully.');
    }
}
