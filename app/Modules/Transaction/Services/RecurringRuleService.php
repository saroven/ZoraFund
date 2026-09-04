<?php

namespace App\Modules\Transaction\Services;

use App\Modules\Transaction\Models\RecurringRule;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class RecurringRuleService
{
    public function __construct(
        private TransactionService $transactionService
    ) {}

    /**
     * Get all recurring rules for authenticated user.
     */
    public function getAllForUser(string $userId): Collection
    {
        return RecurringRule::where('user_id', $userId)
            ->with(['account', 'toAccount', 'category'])
            ->orderBy('next_due_date', 'asc')
            ->get();
    }

    /**
     * Create a new recurring rule.
     */
    public function create(array $data): RecurringRule
    {
        $startDate = isset($data['start_date']) ? Carbon::parse($data['start_date']) : Carbon::today();
        $data['start_date'] = $startDate->toDateString();
        $data['next_due_date'] = $startDate->toDateString();
        // Owner comes from the BelongsToUser trait (web context only).
        unset($data['user_id']);
        $data['status'] = $data['status'] ?? 'active';
        $data['frequency'] = $data['frequency'] ?? 'monthly';

        return RecurringRule::create($data);
    }

    /**
     * Update an existing recurring rule.
     */
    public function update(RecurringRule $rule, array $data): RecurringRule
    {
        $rule->update($data);
        return $rule->fresh(['account', 'toAccount', 'category']);
    }

    /**
     * Toggle pause / active status.
     */
    public function togglePause(RecurringRule $rule): RecurringRule
    {
        $rule->status = $rule->status === 'active' ? 'paused' : 'active';
        $rule->save();
        return $rule;
    }

    /**
     * Delete a recurring rule.
     */
    public function delete(RecurringRule $rule): bool
    {
        return $rule->delete();
    }

    /**
     * Manually trigger posting a transaction from a rule right now.
     */
    public function postNow(RecurringRule $rule): void
    {
        DB::transaction(function () use ($rule) {
            $postingDate = Carbon::parse($rule->next_due_date)->toDateString();
            $uniqueReference = "REC-RULE-{$rule->id}-{$postingDate}";

            // Duplicate prevention: Check if transaction has already been posted for this rule & date
            $alreadyExists = Transaction::where('user_id', $rule->user_id)
                ->where('account_id', $rule->account_id)
                ->where('reference', $uniqueReference)
                ->exists();

            if (!$alreadyExists) {
                // Create actual transaction entry in transactions table
                $this->transactionService->create([
                    'user_id' => $rule->user_id,
                    'account_id' => $rule->account_id,
                    'to_account_id' => $rule->to_account_id,
                    'category_id' => $rule->category_id,
                    'type' => $rule->type,
                    'amount' => $rule->amount,
                    'description' => "Scheduled (" . ucfirst($rule->frequency) . "): {$rule->title}",
                    'payee' => $rule->payee,
                    'transaction_date' => $postingDate,
                    'reference' => $uniqueReference,
                    'tags' => ['recurring', 'automated', $rule->frequency],
                ]);
            }

            // Update rule next due date and last posted at
            $nextDate = $this->calculateNextDueDate(Carbon::parse($rule->next_due_date), $rule->frequency);
            $rule->update([
                'last_posted_at' => now(),
                'next_due_date' => $nextDate->toDateString(),
            ]);
        });
    }

    /**
     * Calculate next due date according to frequency.
     */
    public function calculateNextDueDate(Carbon $fromDate, string $frequency): Carbon
    {
        $date = $fromDate->copy();

        return match ($frequency) {
            'daily' => $date->addDay(),
            'weekly' => $date->addWeek(),
            'yearly' => $date->addYear(),
            'monthly' => $date->addMonth(),
            default => $date->addMonth(),
        };
    }
}
