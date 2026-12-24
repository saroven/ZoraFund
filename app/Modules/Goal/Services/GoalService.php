<?php

namespace App\Modules\Goal\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Goal\Models\Goal;
use App\Modules\Transaction\Models\Transaction;
use App\Services\LedgerService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class GoalService
{
    public function __construct(
        private LedgerService $ledgerService
    ) {}

    public function getAll(): Collection
    {
        return Goal::orderByRaw("CASE status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 WHEN 'completed' THEN 2 WHEN 'cancelled' THEN 3 END")
            ->orderBy('target_date')
            ->get();
    }

    public function create(array $data): Goal
    {
        // Opening saved balance is ledger-owned (deposits only): accepting a
        // create-time current_amount would conjure savings without debiting
        // any account, inflating totals. Start at zero; fund via deposits.
        // Status is likewise always active at birth (never client-set).
        $data['current_amount'] = 0;
        $data['status'] = 'active';

        return Goal::create($data);
    }

    public function update(Goal $goal, array $data): Goal
    {
        unset($data['current_amount']);

        // Resolve status against the NEW target and existing ledger balance together,
        // and revert completed -> active when the balance drops below target.
        $target = $data['target_amount'] ?? $goal->target_amount;
        $current = $goal->current_amount;

        if ($current >= $target) {
            $data['status'] = 'completed';
        } elseif (($data['status'] ?? $goal->status) === 'completed') {
            $data['status'] = 'active';
        }

        $goal->update($data);

        return $goal->fresh();
    }

    public function delete(Goal $goal): bool
    {
        return DB::transaction(function () use ($goal) {
            $goal = Goal::whereKey($goal->getKey())->lockForUpdate()->firstOrFail();

            // Remove virtual allocation rows with the goal.
            Transaction::where('user_id', $goal->user_id)
                ->where('metadata->goal_id', $goal->id)
                ->where('metadata->is_allocation', true)
                ->delete();

            return (bool) $goal->delete();
        });
    }

    public function addDeposit(Goal $goal, float $amount, ?string $accountId = null): Goal
    {
        abort_if($amount <= 0, 422, 'Deposit amount must be greater than zero.');

        // Deposits only land on active goals and never overshoot the target.
        abort_if($goal->status !== 'active', 422, 'Deposits are only allowed on active goals.');

        return DB::transaction(function () use ($goal, $amount, $accountId) {
            $goal = Goal::whereKey($goal->getKey())->lockForUpdate()->firstOrFail();
            abort_if($goal->status !== 'active', 422, 'Deposits are only allowed on active goals.');

            $current = (float) $goal->current_amount;
            $target = (float) $goal->target_amount;
            $newAmount = round(max(0, min($current + $amount, $target)), 2);
            $applied = round(max(0, $newAmount - $current), 2);
            $status = $newAmount >= $target ? 'completed' : $goal->status;

            if ($applied > 0 && $accountId) {
                $account = Account::where('user_id', $goal->user_id)->findOrFail($accountId);
                $this->ledgerService->recordGoalDeposit($account, $goal, $applied);
            }

            $goal->update([
                'current_amount' => $newAmount,
                'status' => $status,
            ]);

            return $goal->fresh();
        });
    }

    public function withdraw(Goal $goal, float $amount, ?string $accountId = null): Goal
    {
        abort_if($amount <= 0, 422, 'Withdrawal amount must be greater than zero.');

        return DB::transaction(function () use ($goal, $amount, $accountId) {
            $goal = Goal::whereKey($goal->getKey())->lockForUpdate()->firstOrFail();
            abort_if($amount > (float) $goal->current_amount, 422, 'Cannot withdraw more than the currently saved goal balance.');

            $newAmount = round(max(0, (float) $goal->current_amount - $amount), 2);
            $status = $newAmount < (float) $goal->target_amount && $goal->status === 'completed' ? 'active' : $goal->status;

            if ($accountId) {
                $account = Account::where('user_id', $goal->user_id)->findOrFail($accountId);
                $this->ledgerService->recordGoalWithdrawal($account, $goal, round($amount, 2));
            }

            $goal->update([
                'current_amount' => $newAmount,
                'status' => $status,
            ]);

            return $goal->fresh();
        });
    }

    public function getSummary(?string $userId = null): array
    {
        $targetUserId = $userId ?? auth()->id();
        $goals = Goal::where('user_id', $targetUserId)->get();
        $active = $goals->where('status', 'active');

        $totalTarget = (float) $active->sum('target_amount');
        $totalSaved = (float) $active->sum('current_amount');

        // Single weighted definition, shared by page KPIs and widgets.
        return [
            'total' => $goals->count(),
            'active' => $active->count(),
            'completed' => $goals->where('status', 'completed')->count(),
            'total_target' => $totalTarget,
            'total_saved' => $totalSaved,
            'overall_progress' => $totalTarget > 0 ? round(($totalSaved / $totalTarget) * 100, 1) : 0,
        ];
    }
}
