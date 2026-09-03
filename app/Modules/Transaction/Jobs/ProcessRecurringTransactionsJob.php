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
            try {
                $ruleService->postNow($rule);
                $processedCount++;
            } catch (\Throwable $e) {
                Log::error("Failed posting recurring rule {$rule->id}: " . $e->getMessage());
            }
        }

        Log::info("Processed {$processedCount} scheduled recurring rule transactions.");
    }
}
