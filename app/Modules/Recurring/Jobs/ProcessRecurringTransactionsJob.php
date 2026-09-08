<?php

namespace App\Modules\Recurring\Jobs;

use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Services\RecurringTransactionService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\Middleware\WithoutOverlapping;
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

    public function middleware(): array
    {
        return [new WithoutOverlapping];
    }

    public function handle(RecurringTransactionService $recurringTransactionService): void
    {
        $today = Carbon::today()->toDateString();
        $processedCount = 0;

        // Auto-recorded schedules with required accounts
        $dueRecurring = RecurringTransaction::where('status', 'active')
            ->where('auto_record', true)
            ->whereNotNull('account_id')
            ->whereDate('next_due_date', '<=', $today)
            ->get();

        foreach ($dueRecurring as $recurring) {
            // Transfer type requires destination account
            if ($recurring->type === 'transfer' && ! $recurring->to_account_id) {
                continue;
            }

            $maxCatchup = 366; // Safety cap
            $iterations = 0;

            while (
                $recurring->next_due_date->toDateString() <= $today &&
                $recurring->status === 'active' &&
                $iterations < $maxCatchup
            ) {
                $previousDueDate = $recurring->next_due_date->toDateString();

                try {
                    $recurringTransactionService->settle($recurring, ['settle_date' => $previousDueDate]);
                    $processedCount++;
                    $recurring->refresh();
                    $iterations++;

                    if ($recurring->next_due_date->toDateString() === $previousDueDate) {
                        Log::warning("Recurring transaction {$recurring->id} due date did not advance. Terminating loop.");
                        break;
                    }
                } catch (\Throwable $e) {
                    $meta = is_array($recurring->metadata) ? $recurring->metadata : [];
                    $failures = ($meta['auto_record_failures'] ?? 0) + 1;
                    $meta['auto_record_failures'] = $failures;

                    if ($failures >= 3) {
                        $recurring->status = 'paused';
                        Log::warning("Recurring transaction {$recurring->id} auto-record paused after {$failures} consecutive failures: ".$e->getMessage());
                    } else {
                        Log::error("Failed auto-recording recurring transaction {$recurring->id} (attempt {$failures}/3): ".$e->getMessage());
                    }

                    $recurring->metadata = $meta;
                    $recurring->save();
                    break;
                }
            }
        }

        Log::info("Processed {$processedCount} scheduled recurring transactions.");
    }
}
