<?php

namespace App\Modules\Goal\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Goal\Models\Goal;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class GoalService
{
    public function getAll(): Collection
    {
        return Goal::orderByRaw("CASE status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 WHEN 'completed' THEN 2 WHEN 'cancelled' THEN 3 END")
            ->orderBy('target_date')
            ->get();
    }

    public function create(array $data): Goal
    {
        return Goal::create($data);
    }

    public function update(Goal $goal, array $data): Goal
    {
        // Resolve status against the NEW target and amount together, and
        // revert completed -> active when the balance drops below target.
        $target = $data['target_amount'] ?? $goal->target_amount;
        $current = $data['current_amount'] ?? $goal->current_amount;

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
        return $goal->delete();
    }

    public function addDeposit(Goal $goal, float $amount, ?string $accountId = null): Goal
    {
        // Deposits only land on active goals and never overshoot the target.
        abort_if($goal->status !== 'active', 422, 'Deposits are only allowed on active goals.');
        abort_unless($accountId, 422, 'A funding account is required for goal deposits.');

        return DB::transaction(function () use ($goal, $amount, $accountId) {
            $goal = Goal::whereKey($goal->getKey())->lockForUpdate()->firstOrFail();
            abort_if($goal->status !== 'active', 422, 'Deposits are only allowed on active goals.');

            $account = Account::where('user_id', $goal->user_id)->lockForUpdate()->findOrFail($accountId);

            $newAmount = min($goal->current_amount + $amount, $goal->target_amount);
            $applied = $newAmount - $goal->current_amount;
            $status = $newAmount >= $goal->target_amount ? 'completed' : $goal->status;

            if ($applied > 0) {
                $account->decrement('balance', $applied);

                $tx = new Transaction([
                    'account_id' => $account->id,
                    'type' => 'debit',
                    'amount' => $applied,
                    'description' => "Goal Deposit: {$goal->name}",
                    'transaction_date' => now()->toDateString(),
                    'metadata' => ['goal_id' => $goal->id],
                ]);
                $tx->user_id = $goal->user_id;
                $tx->save();
            }

            $goal->update([
                'current_amount' => $newAmount,
                'status' => $status,
            ]);

            return $goal->fresh();
        });
    }

    public function getSummary(): array
    {
        $goals = Goal::all();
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
