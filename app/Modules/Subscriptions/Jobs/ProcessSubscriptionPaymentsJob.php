<?php

namespace App\Modules\Subscriptions\Jobs;

use App\Modules\Subscriptions\Models\Subscription;
use App\Modules\Subscriptions\Services\SubscriptionService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;

class ProcessSubscriptionPaymentsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct()
    {
        $this->onQueue('default');
    }

    public function handle(SubscriptionService $subscriptionService): void
    {
        $today = Carbon::today()->toDateString();
        $processedCount = 0;

        // Only auto-recorded subscriptions with a linked account participate.
        // (BelongsToUser scope is a no-op in console, so this sees all users.)
        $dueSubscriptions = Subscription::where('status', 'active')
            ->where('auto_record', true)
            ->whereNotNull('account_id')
            ->where('next_due_date', '<=', $today)
            ->get();

        foreach ($dueSubscriptions as $subscription) {
            $maxCatchupPerSubscription = 366; // Safety cap for multi-period catch-up
            $iterations = 0;

            // Settle each missed due date (backdated) until caught up.
            while ($subscription->next_due_date->toDateString() <= $today && $subscription->status === 'active' && $iterations < $maxCatchupPerSubscription) {
                $previousDueDate = $subscription->next_due_date->toDateString();

                try {
                    $subscriptionService->markPaid($subscription, ['paid_date' => $previousDueDate]);
                    $processedCount++;
                    $subscription->refresh();
                    $iterations++;

                    // Safety check: break if due date failed to advance
                    if ($subscription->next_due_date->toDateString() === $previousDueDate) {
                        Log::warning("Subscription {$subscription->id} due date did not advance. Terminating catch-up loop.");
                        break;
                    }
                } catch (\Throwable $e) {
                    Log::error("Failed posting subscription {$subscription->id}: " . $e->getMessage());
                    break;
                }
            }
        }

        Log::info("Processed {$processedCount} scheduled subscription payments.");
    }
}
