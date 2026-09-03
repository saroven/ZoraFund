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
        // Auto-complete if current >= target
        if (isset($data['current_amount']) && isset($goal->target_amount)) {
            if ($data['current_amount'] >= $goal->target_amount) {
                $data['status'] = 'completed';
            }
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
        $newAmount = $goal->current_amount + $amount;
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

        return [
            'total' => $goals->count(),
            'active' => $goals->where('status', 'active')->count(),
            'completed' => $goals->where('status', 'completed')->count(),
            'total_target' => $goals->where('status', 'active')->sum('target_amount'),
            'total_saved' => $goals->where('status', 'active')->sum('current_amount'),
            'overall_progress' => $goals->where('status', 'active')->avg('progress_percentage') ?? 0,
        ];
    }
}
