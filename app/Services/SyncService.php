<?php

namespace App\Services;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Resources\V1\AccountResource;
use App\Modules\Budget\Models\Budget;
use App\Modules\Budget\Resources\V1\BudgetResource;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Resources\V1\DebtResource;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Resources\V1\GoalResource;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Resources\V1\CategoryResource;
use App\Modules\Transaction\Resources\V1\TransactionResource;
use App\Modules\Transaction\Services\TransactionService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class SyncService
{
    public function __construct(
        private TransactionService $transactionService
    ) {}

    /**
     * Get delta updates across all financial entities since a given ISO timestamp.
     */
    public function getDelta(User $user, ?string $since): array
    {
        if ($since) {
            $cleaned = str_replace(' ', '+', $since);
            try {
                $sinceDate = Carbon::parse($cleaned);
            } catch (\Throwable) {
                $sinceDate = Carbon::now()->subMonths(3);
            }
        } else {
            $sinceDate = Carbon::now()->subMonths(3);
        }

        // Accounts delta
        $accounts = Account::withTrashed()
            ->where('user_id', $user->id)
            ->where('updated_at', '>=', $sinceDate)
            ->get();

        // Transactions delta
        $transactions = Transaction::withTrashed()
            ->where('user_id', $user->id)
            ->where('updated_at', '>=', $sinceDate)
            ->with(['account', 'toAccount', 'category'])
            ->get();

        // Categories delta
        $categories = Category::where(function ($q) use ($user) {
            $q->where('user_id', $user->id)->orWhere('is_system', true);
        })
            ->where('updated_at', '>=', $sinceDate)
            ->get();

        // Goals delta
        $goals = Goal::withTrashed()
            ->where('user_id', $user->id)
            ->where('updated_at', '>=', $sinceDate)
            ->get();

        // Debts delta
        $debts = Debt::where('user_id', $user->id)
            ->where('updated_at', '>=', $sinceDate)
            ->get();

        // Budgets delta
        $budgets = Budget::where('user_id', $user->id)
            ->where('updated_at', '>=', $sinceDate)
            ->get();

        return [
            'synced_at' => now()->toIso8601String(),
            'current_sequence' => (int) ($user->user_change_sequence ?? 0),
            'accounts' => [
                'upserted' => AccountResource::collection($accounts->whereNull('deleted_at')),
                'deleted_ids' => $accounts->whereNotNull('deleted_at')->pluck('id')->values(),
            ],
            'transactions' => [
                'upserted' => TransactionResource::collection($transactions->whereNull('deleted_at')),
                'deleted_ids' => $transactions->whereNotNull('deleted_at')->pluck('id')->values(),
            ],
            'categories' => [
                'upserted' => CategoryResource::collection($categories),
                'deleted_ids' => [],
            ],
            'goals' => [
                'upserted' => GoalResource::collection($goals->whereNull('deleted_at')),
                'deleted_ids' => $goals->whereNotNull('deleted_at')->pluck('id')->values(),
            ],
            'debts' => [
                'upserted' => DebtResource::collection($debts),
                'deleted_ids' => [],
            ],
            'budgets' => [
                'upserted' => BudgetResource::collection($budgets),
                'deleted_ids' => [],
            ],
        ];
    }

    /**
     * Batch process offline-created transactions.
     */
    public function batchUploadTransactions(User $user, array $transactionsData): array
    {
        return DB::transaction(function () use ($user, $transactionsData) {
            $created = [];
            $results = [];

            foreach ($transactionsData as $txData) {
                try {
                    $tx = $this->transactionService->create($txData);
                    $resource = new TransactionResource($tx->load(['account', 'toAccount', 'category']));
                    $created[] = $resource;
                    $results[] = [
                        'client_tx_id' => $txData['client_tx_id'] ?? null,
                        'status' => 'success',
                    ];
                } catch (\Throwable $e) {
                    $results[] = [
                        'client_tx_id' => $txData['client_tx_id'] ?? null,
                        'status' => 'failed',
                        'error' => $e->getMessage(),
                    ];
                }
            }

            $user->increment('user_change_sequence');

            return [
                'synced_at' => now()->toIso8601String(),
                'current_sequence' => (int) $user->fresh()->user_change_sequence,
                'processed_count' => count($created),
                'results' => $results,
                'transactions' => $created,
            ];
        });
    }
}
