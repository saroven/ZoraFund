<?php

namespace App\Modules\Transaction\Jobs;

use App\Modules\Transaction\Models\RecurringRule;
use App\Modules\Transaction\Services\RecurringRuleService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;

class ProcessRecurringTransactionsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct()
    {
        $this->onQueue('default');
    }

    public function handle(RecurringRuleService $ruleService): void
    {
        $today = Carbon::today()->toDateString();
        $processedCount = 0;

        // Find active rules due today or overdue
        $dueRules = RecurringRule::where('status', 'active')
            ->where('next_due_date', '<=', $today)
            ->get();

        foreach ($dueRules as $rule) {
            $maxCatchupPerRule = 366; // Safety cap for multi-period catch-up
            $iterations = 0;

            // Loop until next_due_date advances past today (catches up all missed intervals during crontab downtime)
            while ($rule->next_due_date->toDateString() <= $today && $rule->status === 'active' && $iterations < $maxCatchupPerRule) {
                $previousDueDate = $rule->next_due_date->toDateString();

                try {
                    $ruleService->postNow($rule);
                    $processedCount++;
                    $rule->refresh();
                    $iterations++;

                    // Safety check: break if due date failed to advance
                    if ($rule->next_due_date->toDateString() === $previousDueDate) {
                        Log::warning("Recurring rule {$rule->id} due date did not advance. Terminating catch-up loop.");
                        break;
                    }
                } catch (\Throwable $e) {
                    Log::error("Failed posting recurring rule {$rule->id}: " . $e->getMessage());
                    break;
                }
            }
        }

        Log::info("Processed {$processedCount} scheduled recurring rule transactions.");
    }
}
