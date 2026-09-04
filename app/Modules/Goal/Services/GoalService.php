<?php

namespace App\Modules\Goal\Services;

use App\Modules\Goal\Models\Goal;
use Illuminate\Support\Collection;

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

    public function addDeposit(Goal $goal, float $amount): Goal
    {
        // Deposits only land on active goals and never overshoot the target.
        abort_if($goal->status !== 'active', 422, 'Deposits are only allowed on active goals.');

        $newAmount = min($goal->current_amount + $amount, $goal->target_amount);
        $status = $newAmount >= $goal->target_amount ? 'completed' : $goal->status;

        $goal->update([
            'current_amount' => $newAmount,
            'status' => $status,
        ]);

        return $goal->fresh();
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
