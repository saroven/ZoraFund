<?php

namespace App\Services;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Resources\V1\AccountResource;
use App\Modules\Account\Services\AccountService;
use App\Modules\Budget\Models\Budget;
use App\Modules\Budget\Resources\V1\BudgetResource;
use App\Modules\Contact\Models\Contact;
use App\Modules\Contact\Resources\V1\ContactResource;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Resources\V1\DebtResource;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Resources\V1\GoalResource;
use App\Modules\Goal\Services\GoalService;
use App\Modules\Insight\Models\Insight;
use App\Modules\Insight\Resources\V1\InsightResource;
use App\Modules\Lending\Models\Lending;
use App\Modules\Lending\Resources\V1\LendingResource;
use App\Modules\Lending\Services\LendingService;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Resources\V1\RecurringResource;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Resources\V1\CategoryResource;
use App\Modules\Transaction\Resources\V1\TransactionResource;
use App\Modules\Transaction\Services\TransactionService;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SyncService
{
    public function __construct(
        private TransactionService $transactionService,
        private LedgerService $ledgerService
    ) {}

    /**
     * Delta sync across all user-owned entities. When $since is null/empty,
     * returns the full lifetime (used for initial bootstrap on mobile).
     */
    public function getDelta(User $user, ?string $since): array
    {
        $sinceDate = null;
        if ($since) {
            $cleaned = str_replace(' ', '+', $since);
            try {
                $sinceDate = Carbon::parse($cleaned);
            } catch (\Throwable) {
                $sinceDate = null;
            }
        }

        $applySince = fn ($query) => $sinceDate
            ? $query->where('updated_at', '>=', $sinceDate)
            : $query;

        $accounts = $applySince(
            Account::withTrashed()->where('user_id', $user->id)
        )->get();

        $transactions = $applySince(
            Transaction::withTrashed()
                ->where('user_id', $user->id)
                ->with(['account', 'toAccount', 'category'])
        )->get();

        $categories = $applySince(
            Category::where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->orWhere('is_system', true);
            })
        )->get();

        $goals = $applySince(
            Goal::withTrashed()->where('user_id', $user->id)
        )->get();

        $debts = $applySince(
            Debt::withTrashed()->where('user_id', $user->id)
        )->get();

        $contacts = $applySince(
            Contact::withTrashed()->where('user_id', $user->id)
        )->get();

        $lendings = $applySince(
            Lending::withTrashed()->where('user_id', $user->id)
        )->get();

        $budgets = $applySince(
            Budget::withTrashed()->where('user_id', $user->id)
        )->get();

        $recurring = $applySince(
            RecurringTransaction::withTrashed()
                ->where('user_id', $user->id)
                ->with(['account', 'toAccount', 'category'])
        )->get();

        $insights = $applySince(
            Insight::where('user_id', $user->id)
        )->get();

        $notifications = $applySince(
            DatabaseNotification::where('notifiable_type', User::class)
                ->where('notifiable_id', $user->id)
        )->get();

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
                'upserted' => DebtResource::collection($debts->whereNull('deleted_at')),
                'deleted_ids' => $debts->whereNotNull('deleted_at')->pluck('id')->values(),
            ],
            'contacts' => [
                'upserted' => ContactResource::collection($contacts->whereNull('deleted_at')),
                'deleted_ids' => $contacts->whereNotNull('deleted_at')->pluck('id')->values(),
            ],
            'lendings' => [
                'upserted' => LendingResource::collection($lendings->whereNull('deleted_at')),
                'deleted_ids' => $lendings->whereNotNull('deleted_at')->pluck('id')->values(),
            ],
            'budgets' => [
                'upserted' => BudgetResource::collection($budgets->whereNull('deleted_at')),
                'deleted_ids' => $budgets->whereNotNull('deleted_at')->pluck('id')->values(),
            ],
            'recurring' => [
                'upserted' => RecurringResource::collection($recurring->whereNull('deleted_at')),
                'deleted_ids' => $recurring->whereNotNull('deleted_at')->pluck('id')->values(),
            ],
            'insights' => [
                'upserted' => InsightResource::collection($insights),
                'deleted_ids' => [],
            ],
            'notifications' => [
                'upserted' => $notifications->map(fn ($n) => [
                    'id' => $n->id,
                    'type' => $n->type,
                    'notifiable_type' => $n->notifiable_type,
                    'notifiable_id' => $n->notifiable_id,
                    'data' => $n->data,
                    'read_at' => $n->read_at?->toIso8601String(),
                    'created_at' => $n->created_at?->toIso8601String(),
                    'updated_at' => $n->updated_at?->toIso8601String(),
                    'deleted_at' => null,
                ])->values(),
                'deleted_ids' => [],
            ],
        ];
    }

    /**
     * Batch apply mixed-entity mutations from the mobile outbox. Per-item
     * result carries status ('success' | 'stale' | 'not_found' | 'validation_error').
     * LWW: a mutation is 'stale' if the server row's updated_at is newer than
     * the caller's client_updated_at.
     */
    public function batchApplyMutations(User $user, array $mutations): array
    {
        $results = [];

        foreach ($mutations as $mutation) {
            $results[] = $this->applyMutation($user, $mutation);
        }

        $user->increment('user_change_sequence');

        return [
            'synced_at' => now()->toIso8601String(),
            'current_sequence' => (int) $user->fresh()->user_change_sequence,
            'results' => $results,
        ];
    }

    private function applyMutation(User $user, array $mutation): array
    {
        $clientId = $mutation['client_id'] ?? null;
        $entity = $mutation['entity'] ?? null;
        $action = $mutation['action'] ?? null;
        $entityId = $mutation['entity_id'] ?? null;
        $clientUpdatedAt = isset($mutation['client_updated_at'])
            ? Carbon::parse($mutation['client_updated_at'])
            : now();
        $payload = $mutation['payload'] ?? [];

        try {
            return DB::transaction(function () use ($user, $clientId, $entity, $action, $entityId, $clientUpdatedAt, $payload) {
                $modelClass = $this->modelFor($entity);
                if ($modelClass === null) {
                    return $this->result($clientId, 'validation_error', ['error' => "Unknown entity: {$entity}"]);
                }

                $payload = $this->sanitizePayload($payload);

                if ($action === 'create') {
                    return $this->applyCreate($user, $modelClass, $entity, $clientId, $entityId, $payload);
                }

                $record = $this->newQueryFor($modelClass)
                    ->where('user_id', $user->id)
                    ->lockForUpdate()
                    ->find($entityId);

                if ($record === null) {
                    return $this->result($clientId, 'not_found', ['entity_id' => $entityId]);
                }

                if ($record->updated_at && $record->updated_at->gt($clientUpdatedAt)) {
                    return $this->result($clientId, 'stale', [
                        'entity_snapshot' => $this->snapshot($entity, $record),
                    ]);
                }

                if ($action === 'update') {
                    if ($entity === 'transaction') {
                        // Already-deleted transactions are immutable.
                        if ($record->deleted_at !== null) {
                            return $this->result($clientId, 'stale', [
                                'entity_snapshot' => $this->snapshot($entity, $record),
                            ]);
                        }

                        if ($record->debt_id !== null || $record->lending_id !== null || ! empty($record->metadata['is_allocation'])) {
                            return $this->result($clientId, 'validation_error', [
                                'error' => 'Loan-linked and allocation transactions are managed via their own modules.',
                            ]);
                        }

                        unset($payload['debt_id'], $payload['lending_id']);
                        if (isset($payload['metadata']['is_allocation'])) {
                            unset($payload['metadata']['is_allocation']);
                        }
                        $payload = $this->scopeForeignKeys($user, $entity, $payload);

                        // Keep ledger in sync: reverse old effect, apply new.
                        $this->ledgerService->reverseTransaction($record);
                        $record->fill($payload)->save();
                        $this->ledgerService->applyTransaction($record->fresh());

                        return $this->result($clientId, 'success', [
                            'entity_snapshot' => $this->snapshot($entity, $record->fresh()),
                        ]);
                    }

                    $payload = $this->scopeForeignKeys($user, $entity, $payload);

                    if ($entity === 'debt' && array_key_exists('payment_amount', $payload)) {
                        // Offline payment: route through DebtService so the
                        // account is debited and only the applied amount counts.
                        $paymentAmount = (float) $payload['payment_amount'];
                        $paymentAccountId = $payload['payment_account_id'] ?? null;
                        unset($payload['payment_amount'], $payload['payment_account_id'], $payload['current_balance'], $payload['status']);
                        $record->fill($payload)->save();
                        app(DebtService::class)->recordPayment($record->fresh(), $paymentAmount, $paymentAccountId);

                        return $this->result($clientId, 'success', [
                            'entity_snapshot' => $this->snapshot($entity, $record->fresh()),
                        ]);
                    }

                    if ($entity === 'debt') {
                        unset($payload['current_balance']);
                        if (($payload['status'] ?? null) === 'paid_off' && (float) $record->current_balance > 0) {
                            unset($payload['status']);
                        }
                    }
                    if ($entity === 'lending') {
                        unset($payload['principal_amount'], $payload['outstanding_balance'], $payload['linked_account_id']);
                    }
                    if ($entity === 'account') {
                        unset($payload['balance'], $payload['initial_balance']);
                    }
                    if ($entity === 'recurring') {
                        unset($payload['cycles_completed'], $payload['last_paid_date']);
                    }
                    if ($entity === 'category') {
                        unset($payload['is_system']);
                    }
                    if ($entity === 'insight') {
                        $payload = array_intersect_key($payload, ['is_read' => true]);
                    }
                    if ($entity === 'budget' && isset($payload['amount'])) {
                        $payload['amount'] = round((float) $payload['amount'], 2);
                        if ($payload['amount'] < 0) {
                            return $this->result($clientId, 'validation_error', ['error' => 'Budget amount cannot be negative.']);
                        }
                    }
                    if ($entity === 'goal') {
                        $hasDeposit = array_key_exists('deposit_amount', $payload);
                        $hasWithdraw = array_key_exists('withdraw_amount', $payload);
                        $depositAmount = $hasDeposit ? (float) $payload['deposit_amount'] : 0.0;
                        $depositAccountId = $hasDeposit ? ($payload['deposit_account_id'] ?? null) : null;
                        $withdrawAmount = $hasWithdraw ? (float) $payload['withdraw_amount'] : 0.0;
                        $withdrawAccountId = $hasWithdraw ? ($payload['withdraw_account_id'] ?? null) : null;
                        unset($payload['current_amount'], $payload['deposit_amount'], $payload['deposit_account_id'], $payload['withdraw_amount'], $payload['withdraw_account_id']);

                        $record->fill($payload)->save();

                        if ($hasDeposit) {
                            app(GoalService::class)->addDeposit($record->fresh(), $depositAmount, $depositAccountId);
                        }
                        if ($hasWithdraw) {
                            app(GoalService::class)->withdraw($record->fresh(), $withdrawAmount, $withdrawAccountId);
                        }

                        return $this->result($clientId, 'success', [
                            'entity_snapshot' => $this->snapshot($entity, $record->fresh()),
                        ]);
                    }

                    $record->fill($payload)->save();

                    return $this->result($clientId, 'success', [
                        'entity_snapshot' => $this->snapshot($entity, $record->fresh()),
                    ]);
                }

                if ($action === 'delete') {
                    if ($entity === 'transaction') {
                        // Avoid double-reversing an already-deleted transaction.
                        if ($record->deleted_at !== null) {
                            return $this->result($clientId, 'success', [
                                'entity_id' => $entityId,
                                'deleted_at' => $record->deleted_at->toIso8601String(),
                            ]);
                        }
                        if ($record->debt_id !== null || $record->lending_id !== null || ! empty($record->metadata['is_allocation'])) {
                            return $this->result($clientId, 'validation_error', [
                                'error' => 'Loan-linked and allocation transactions are managed via their own modules.',
                            ]);
                        }
                        $this->ledgerService->reverseTransaction($record);
                    }

                    if (in_array($entity, ['debt', 'lending', 'goal', 'account'], true)) {
                        if ($record->deleted_at !== null) {
                            return $this->result($clientId, 'success', [
                                'entity_id' => $entityId,
                                'deleted_at' => $record->deleted_at->toIso8601String(),
                            ]);
                        }
                        // Route through the services so reversal/guard rules apply.
                        match ($entity) {
                            'debt' => app(DebtService::class)->delete($record),
                            'lending' => app(LendingService::class)->delete($record),
                            'goal' => app(GoalService::class)->delete($record),
                            default => app(AccountService::class)->delete($record),
                        };

                        return $this->result($clientId, 'success', [
                            'entity_id' => $entityId,
                            'deleted_at' => now()->toIso8601String(),
                        ]);
                    }

                    $record->delete();

                    return $this->result($clientId, 'success', [
                        'entity_id' => $entityId,
                        'deleted_at' => now()->toIso8601String(),
                    ]);
                }

                return $this->result($clientId, 'validation_error', ['error' => "Unknown action: {$action}"]);
            });
        } catch (\Throwable $e) {
            return $this->result($clientId, 'validation_error', ['error' => $e->getMessage()]);
        }
    }

    private function applyCreate(User $user, string $modelClass, string $entity, ?string $clientId, ?string $entityId, array $payload): array
    {
        // Scope the idempotency lookup to this user.
        $existing = $this->newQueryFor($modelClass)
            ->where('user_id', $user->id)
            ->find($entityId);

        if ($existing !== null) {
            return $this->result($clientId, 'success', [
                'entity_snapshot' => $this->snapshot($entity, $existing),
                'idempotent' => true,
            ]);
        }

        // Enforce plan limits on offline creates.
        if ($entitlementError = $this->checkEntitlementForCreate($user, $entity, $payload)) {
            return $this->result($clientId, 'validation_error', ['error' => $entitlementError]);
        }

        if ($entity === 'transaction' && array_key_exists('tags', $payload)) {
            $payload['tags'] = TransactionService::normalizeTags($payload['tags']);
        }

        // Null foreign keys not owned by this user.
        $payload = $this->scopeForeignKeys($user, $entity, $payload);

        if ($entity === 'insight') {
            return $this->result($clientId, 'validation_error', [
                'error' => 'Insights are generated by the server.',
            ]);
        }

        if ($entity === 'account') {
            $initial = round((float) ($payload['initial_balance'] ?? $payload['balance'] ?? 0), 2);
            $payload['initial_balance'] = $initial;
            $payload['balance'] = $initial;
        }

        if ($entity === 'goal') {
            if (isset($payload['target_amount'])) {
                $payload['target_amount'] = round((float) $payload['target_amount'], 2);
            }
            if (isset($payload['current_amount'])) {
                $payload['current_amount'] = round((float) $payload['current_amount'], 2);
            }
        }

        if ($entity === 'category') {
            $payload['is_system'] = false;
        }

        if ($entity === 'recurring') {
            unset($payload['cycles_completed'], $payload['last_paid_date']);
        }

        if ($entity === 'budget' && isset($payload['amount'])) {
            $payload['amount'] = round((float) $payload['amount'], 2);
            if ($payload['amount'] < 0) {
                return $this->result($clientId, 'validation_error', ['error' => 'Budget amount cannot be negative.']);
            }
        }

        if ($entity === 'transaction') {
            $payload['debt_id'] = null;
            $payload['lending_id'] = null;
            if (isset($payload['metadata']['is_allocation'])) {
                unset($payload['metadata']['is_allocation']);
            }
        }

        if ($entity === 'debt') {
            $total = round((float) ($payload['total_amount'] ?? $payload['current_balance'] ?? 0), 2);
            $current = round((float) ($payload['current_balance'] ?? $total), 2);
            if ($current > $total) {
                return $this->result($clientId, 'validation_error', [
                    'error' => 'Current balance cannot exceed the total amount.',
                ]);
            }
            $payload['total_amount'] = $total;
            $payload['current_balance'] = $current;
        }

        if ($entity === 'lending') {
            $principal = round((float) ($payload['principal_amount'] ?? 0), 2);
            $outstanding = round((float) ($payload['outstanding_balance'] ?? $principal), 2);
            if ($outstanding > $principal) {
                return $this->result($clientId, 'validation_error', [
                    'error' => 'Outstanding balance cannot exceed the principal amount.',
                ]);
            }
            $payload['principal_amount'] = $principal;
            $payload['outstanding_balance'] = $outstanding;
        }

        $record = new $modelClass;
        $record->id = $entityId;
        $record->user_id = $user->id;
        $record->fill($payload);
        $record->save();

        if ($entity === 'transaction') {
            $this->ledgerService->applyTransaction($record->fresh());
        }

        if ($entity === 'debt' && ! empty($record->linked_account_id) && (float) $record->current_balance > 0) {
            $account = Account::where('user_id', $user->id)->find($record->linked_account_id);
            if ($account) {
                $this->ledgerService->recordDebtIssuance($account, $record, (float) $record->current_balance);
            }
        }

        if ($entity === 'lending' && ! empty($record->linked_account_id) && (float) $record->outstanding_balance > 0) {
            $account = Account::where('user_id', $user->id)->find($record->linked_account_id);
            if ($account) {
                $this->ledgerService->recordLendingDisbursement($account, $record, (float) $record->outstanding_balance);
            }
        }

        return $this->result($clientId, 'success', [
            'entity_snapshot' => $this->snapshot($entity, $record->fresh()),
        ]);
    }

    private function newQueryFor(string $modelClass)
    {
        return in_array(SoftDeletes::class, class_uses_recursive($modelClass), true)
            ? $modelClass::withTrashed()
            : $modelClass::query();
    }

    private function sanitizePayload(array $payload): array
    {
        foreach (['account_id', 'to_account_id', 'category_id', 'debt_id', 'lending_id', 'contact_id', 'linked_account_id', 'payment_account_id', 'deposit_account_id', 'withdraw_account_id'] as $fk) {
            if (array_key_exists($fk, $payload) && $payload[$fk] === '') {
                $payload[$fk] = null;
            }
        }

        return $payload;
    }

    /** Entitlement error for a blocked sync create, or null when allowed. */
    private function checkEntitlementForCreate(User $user, string $entity, array $payload): ?string
    {
        $limitMap = [
            'account' => ['key' => 'max_accounts', 'default' => 3, 'label' => 'accounts'],
            'goal' => ['key' => 'max_goals', 'default' => 3, 'label' => 'savings goals'],
            'debt' => ['key' => 'max_debts', 'default' => 3, 'label' => 'active debt liabilities'],
            'recurring' => ['key' => 'max_recurring', 'default' => 5, 'label' => 'active recurring schedules'],
            'budget' => ['key' => 'max_budgets', 'default' => 2, 'label' => 'budget targets per month'],
        ];

        if (! isset($limitMap[$entity])) {
            return null;
        }

        $cfg = $limitMap[$entity];
        $limit = $user->getEntitlementLimit($cfg['key'], $cfg['default']);
        if ($limit === -1) {
            return null;
        }

        $count = match ($entity) {
            'account' => Account::withoutGlobalScope('user')->where('user_id', $user->id)->count(),
            'goal' => Goal::withoutGlobalScope('user')->where('user_id', $user->id)->count(),
            'debt' => Debt::withoutGlobalScope('user')->where('user_id', $user->id)->active()->count(),
            'recurring' => RecurringTransaction::withoutGlobalScope('user')->where('user_id', $user->id)->where('status', 'active')->count(),
            'budget' => Budget::withoutGlobalScope('user')
                ->where('user_id', $user->id)
                ->where('month', $payload['month'] ?? now()->format('Y-m'))
                ->count(),
            default => 0,
        };

        if ($count >= $limit) {
            $planName = $user->currentPlan()?->name ?? 'Free';

            return "Your current plan ({$planName}) is limited to {$limit} {$cfg['label']}. Please upgrade your subscription.";
        }

        return null;
    }

    /** Null out FK values that do not belong to $user. */
    private function scopeForeignKeys(User $user, string $entity, array $payload): array
    {
        $fkMap = [
            'account_id' => Account::class,
            'payment_account_id' => Account::class,
            'deposit_account_id' => Account::class,
            'withdraw_account_id' => Account::class,
            'to_account_id' => Account::class,
            'linked_account_id' => Account::class,
            'category_id' => Category::class,
            'debt_id' => Debt::class,
            'lending_id' => Lending::class,
            'contact_id' => Contact::class,
        ];

        foreach ($fkMap as $fk => $modelClass) {
            if (! array_key_exists($fk, $payload) || $payload[$fk] === null) {
                continue;
            }

            if ($modelClass === Category::class) {
                $owned = Category::userCategories($user->id)
                    ->where('id', $payload[$fk])
                    ->exists();
            } else {
                $owned = $modelClass::withoutGlobalScope('user')
                    ->where('user_id', $user->id)
                    ->where('id', $payload[$fk])
                    ->exists();
            }

            if (! $owned) {
                $payload[$fk] = null;
            }
        }

        return $payload;
    }

    private function result(?string $clientId, string $status, array $extra = []): array
    {
        return array_merge([
            'client_id' => $clientId,
            'status' => $status,
        ], $extra);
    }

    private function modelFor(?string $entity): ?string
    {
        return match ($entity) {
            'account' => Account::class,
            'transaction' => Transaction::class,
            'category' => Category::class,
            'budget' => Budget::class,
            'goal' => Goal::class,
            'debt' => Debt::class,
            'contact' => Contact::class,
            'lending' => Lending::class,
            'recurring' => RecurringTransaction::class,
            'insight' => Insight::class,
            default => null,
        };
    }

    private function snapshot(string $entity, $record): array
    {
        return match ($entity) {
            'account' => (new AccountResource($record))->toArray(request()),
            'transaction' => (new TransactionResource($record->load(['account', 'toAccount', 'category'])))->toArray(request()),
            'category' => (new CategoryResource($record))->toArray(request()),
            'budget' => (new BudgetResource($record))->toArray(request()),
            'goal' => (new GoalResource($record))->toArray(request()),
            'debt' => (new DebtResource($record))->toArray(request()),
            'contact' => (new ContactResource($record))->toArray(request()),
            'lending' => (new LendingResource($record))->toArray(request()),
            'recurring' => (new RecurringResource($record->load(['account', 'toAccount', 'category'])))->toArray(request()),
            'insight' => (new InsightResource($record))->toArray(request()),
            default => [],
        };
    }

    /**
     * Kept for backwards-compat callers; delegates to batchApplyMutations
     * by wrapping legacy transaction payloads.
     *
     * @deprecated Use batchApplyMutations with mutations[] schema.
     */
    public function batchUploadTransactions(User $user, array $transactionsData): array
    {
        $mutations = array_map(fn ($tx) => [
            'client_id' => $tx['client_tx_id'] ?? (string) Str::uuid(),
            'entity' => 'transaction',
            'action' => 'create',
            'entity_id' => $tx['id'] ?? (string) Str::uuid(),
            'client_updated_at' => now()->toIso8601String(),
            'payload' => $tx,
        ], $transactionsData);

        return $this->batchApplyMutations($user, $mutations);
    }
}
