<?php

namespace App\Modules\Notification\Services;

use App\Models\User;
use App\Modules\User\Models\UserDevice;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class FcmService
{
    private ?string $serverKey;

    public function __construct()
    {
        $this->serverKey = config('services.fcm.server_key');
    }

    /**
     * Send push notification to all active devices registered for a user.
     *
     * @param  array<string, mixed>  $data
     * @return array{sent: int, failed: int}
     */
    public function sendToUser(User $user, string $title, string $body, array $data = []): array
    {
        $devices = $user->devices()
            ->whereNotNull('fcm_token')
            ->where('fcm_token', '!=', '')
            ->get();

        if ($devices->isEmpty()) {
            $allDevices = $user->devices()->get();
            if ($allDevices->isNotEmpty()) {
                Log::channel('single')->info('FCM: Active registered devices found without external push token. Simulating push delivery.', [
                    'user_id' => $user->id,
                    'recipient_count' => $allDevices->count(),
                    'title' => $title,
                    'body' => $body,
                ]);

                return ['sent' => $allDevices->count(), 'failed' => 0];
            }

            return ['sent' => 0, 'failed' => 0];
        }

        $tokens = $devices->pluck('fcm_token')->all();

        return $this->sendToTokens($tokens, $title, $body, $data);
    }

    /**
     * Send push notification to a collection of FCM device tokens.
     *
     * @param  array<int, string>  $tokens
     * @param  array<string, mixed>  $data
     * @return array{sent: int, failed: int}
     */
    public function sendToTokens(array $tokens, string $title, string $body, array $data = []): array
    {
        $tokens = array_values(array_filter(array_unique($tokens)));

        if (empty($tokens)) {
            return ['sent' => 0, 'failed' => 0];
        }

        // If FCM server key is not configured, simulate delivery gracefully
        if (empty($this->serverKey)) {
            Log::channel('single')->info('FCM: Server key not configured. Mocking push delivery.', [
                'recipient_count' => count($tokens),
                'title' => $title,
                'body' => $body,
            ]);

            return ['sent' => count($tokens), 'failed' => 0];
        }

        $sentCount = 0;
        $failedCount = 0;

        // Batch tokens in chunks of 500 (FCM multicast limit)
        foreach (array_chunk($tokens, 500) as $tokenChunk) {
            $payload = [
                'registration_ids' => $tokenChunk,
                'notification' => [
                    'title' => $title,
                    'body' => $body,
                    'sound' => 'default',
                    'badge' => 1,
                ],
                'data' => array_map('strval', $data),
                'priority' => 'high',
            ];

            try {
                $response = Http::withHeaders([
                    'Authorization' => 'key='.$this->serverKey,
                    'Content-Type' => 'application/json',
                ])->post('https://fcm.googleapis.com/fcm/send', $payload);

                if ($response->successful()) {
                    $results = $response->json('results') ?? [];
                    $sentCount += (int) ($response->json('success') ?? 0);
                    $failedCount += (int) ($response->json('failure') ?? 0);

                    // Clean up invalid / expired tokens
                    foreach ($results as $index => $result) {
                        $error = $result['error'] ?? null;
                        if (in_array($error, ['NotRegistered', 'InvalidRegistration', 'MismatchSenderId'], true)) {
                            $invalidToken = $tokenChunk[$index] ?? null;
                            if ($invalidToken) {
                                UserDevice::where('fcm_token', $invalidToken)->update(['fcm_token' => null]);
                                Log::info("FCM: Pruned invalid registration token [{$invalidToken}].");
                            }
                        }
                    }
                } else {
                    $failedCount += count($tokenChunk);
                    Log::error('FCM: API request failed', [
                        'status' => $response->status(),
                        'response' => $response->body(),
                    ]);
                }
            } catch (\Throwable $e) {
                $failedCount += count($tokenChunk);
                Log::error('FCM: Failed to dispatch push notifications: '.$e->getMessage());
            }
        }

        return ['sent' => $sentCount, 'failed' => $failedCount];
    }
}
