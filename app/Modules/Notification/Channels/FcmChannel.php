<?php

namespace App\Modules\Notification\Channels;

use App\Models\User;
use App\Modules\Notification\Services\FcmService;
use Illuminate\Notifications\Notification;

class FcmChannel
{
    public function __construct(
        private FcmService $fcmService
    ) {}

    /**
     * Send the given notification via Firebase Cloud Messaging.
     */
    public function send(object $notifiable, Notification $notification): void
    {
        if (! ($notifiable instanceof User)) {
            return;
        }

        if (! method_exists($notification, 'toFcm')) {
            return;
        }

        $message = $notification->toFcm($notifiable);
        if (empty($message)) {
            return;
        }

        $title = $message['title'] ?? config('app.name', 'ZoraFund');
        $body = $message['body'] ?? '';
        $data = $message['data'] ?? [];

        $this->fcmService->sendToUser($notifiable, $title, $body, $data);
    }
}
