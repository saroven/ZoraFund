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
use Illuminate\Support\Facades\Validator;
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
        $batchClientTimestamps = [];

        foreach ($mutations as $mutation) {
            $results[] = $this->applyMutation($user, $mutation, $batchClientTimestamps);
        }

        $user->increment('user_change_sequence');

        return [
            'synced_at' => now()->toIso8601String(),
            'current_sequence' => (int) $user->fresh()->user_change_sequence,
            'results' => $results,
        ];
    }

    private function applyMutation(User $user, array $mutation, array &$batchClientTimestamps = []): array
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
            return DB::transaction(function () use ($user, $clientId, $entity, $action, $entityId, $clientUpdatedAt, $payload, &$batchClientTimestamps) {
                $modelClass = $this->modelFor($entity);
                if ($modelClass === null) {
                    return $this->result($clientId, 'validation_error', ['error' => "Unknown entity: {$entity}"]);
                }

                $payload = $this->sanitizePayload($payload);

                if ($action === 'create') {
                    if ($entity === 'notification') {
                        return $this->result($clientId, 'validation_error', ['error' => 'Notifications cannot be created by clients.']);
                    }

                    $res = $this->applyCreate($user, $modelClass, $entity, $clientId, $entityId, $payload);
                    if (($res['status'] ?? null) === 'success' && $entityId !== null) {
                        $batchClientTimestamps["{$entity}:{$entityId}"] = $clientUpdatedAt;
                    }

                    return $res;
                }

                if ($entity === 'notification') {
                    $record = DatabaseNotification::query()
                        ->where('notifiable_type', User::class)
                        ->where('notifiable_id', $user->id)
                        ->lockForUpdate()
                        ->find($entityId);
                } else {
                    $record = $this->newQueryFor($modelClass)
                        ->where('user_id', $user->id)
                        ->lockForUpdate()
                        ->find($entityId);
                }

                if ($record === null) {
                    return $this->result($clientId, 'not_found', ['entity_id' => $entityId]);
                }

                $batchKey = "{$entity}:{$entityId}";
                $priorBatchTs = $batchClientTimestamps[$batchKey] ?? null;
                $isSequentialSameBatch = $priorBatchTs !== null && $clientUpdatedAt->gte($priorBatchTs);

                if (! $isSequentialSameBatch && $record->updated_at && $record->updated_at->gt($clientUpdatedAt)) {
                    return $this->result($clientId, 'stale', [
                        'entity_snapshot' => $this->snapshot($entity, $record),
                    ]);
                }

                if ($action === 'update') {
                    if ($entity === 'notification') {
                        $updateData = [];
                        if (array_key_exists('read_at', $payload)) {
                            $updateData['read_at'] = $payload['read_at'] ? Carbon::parse($payload['read_at']) : null;
                        }
                        if ($updateData !== []) {
                            $record->forceFill($updateData)->save();
                        }
                        $batchClientTimestamps[$batchKey] = $clientUpdatedAt;

                        return $this->result($clientId, 'success', [
                            'entity_snapshot' => $this->snapshot($entity, $record->fresh()),
                        ]);
                    }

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
                        if (isset($payload['metadata']) && is_array($payload['metadata'])) {
                            $existingMeta = is_array($record->metadata) ? $record->metadata : [];
                            $incomingMeta = $payload['metadata'];
                            unset(
                                $incomingMeta['is_allocation'],
                                $incomingMeta['is_fee'],
                                $incomingMeta['transfer_id'],
                                $incomingMeta['goal_id'],
                                $incomingMeta['receipt_path'],
                            );
                            $payload['metadata'] = array_merge($existingMeta, $incomingMeta);
                        }

                        $hadAccountId = array_key_exists('account_id', $payload) && $payload['account_id'] !== null;
                        $hadToAccountId = array_key_exists('to_account_id', $payload) && $payload['to_account_id'] !== null;
                        $payload = $this->scopeForeignKeys($user, $entity, $payload);

                        if ($hadAccountId && $payload['account_id'] === null) {
                            return $this->result($clientId, 'validation_error', ['error' => 'Invalid account_id.']);
                        }
                        if ($hadToAccountId && $payload['to_account_id'] === null) {
                            return $this->result($clientId, 'validation_error', ['error' => 'Invalid to_account_id.']);
                        }

                        if ($error = $this->validateSyncUpdate($user, $entity, $payload)) {
                            return $this->result($clientId, 'validation_error', ['error' => $error]);
                        }

                        $resultingType = $payload['type'] ?? $record->type;
                        $resultingAccountId = $payload['account_id'] ?? $record->account_id;
                        $resultingToAccountId = array_key_exists('to_account_id', $payload)
                            ? $payload['to_account_id']
                            : $record->to_account_id;

                        if ($resultingType === 'transfer') {
                            if (empty($resultingToAccountId)) {
                                return $this->result($clientId, 'validation_error', [
                                    'error' => 'Transfer transactions require a destination account.',
                                ]);
                            }
                            if ($resultingToAccountId === $resultingAccountId) {
                                return $this->result($clientId, 'validation_error', [
                                    'error' => 'Source and destination accounts must be different.',
                                ]);
                            }
                        }

                        // Keep ledger in sync: reverse old effect, apply new.
                        $this->ledgerService->reverseTransaction($record);
                        $record->fill($payload)->save();
                        $this->ledgerService->applyTransaction($record->fresh());
                        $batchClientTimestamps[$batchKey] = $clientUpdatedAt;

                        return $this->result($clientId, 'success', [
                            'entity_snapshot' => $this->snapshot($entity, $record->fresh()),
                        ]);
                    }

                    $payload = $this->scopeForeignKeys($user, $entity, $payload);

                    // Normalize legacy client type values before validation.
                    if (isset($payload['type'])) {
                        $payload['type'] = match ($entity) {
                            'recurring' => match (strtolower((string) $payload['type'])) {
                                'credit' => 'income',
                                'debit' => 'expense',
                                default => strtolower((string) $payload['type']),
                            },
                            'account' => match (strtolower((string) $payload['type'])) {
                                'checking', 'savings' => 'bank',
                                'loan' => 'other',
                                default => strtolower((string) $payload['type']),
                            },
                            default => $payload['type'],
                        };
                    }

                    if ($error = $this->validateSyncUpdate($user, $entity, $payload)) {
                        return $this->result($clientId, 'validation_error', ['error' => $error]);
                    }

                    if ($entity === 'debt' && array_key_exists('payment_amount', $payload)) {
                        // Offline payment: route through DebtService so the
                        // account is debited and only the applied amount counts.
                        $paymentAmount = (float) $payload['payment_amount'];
                        $paymentAccountId = $payload['payment_account_id'] ?? null;
                        unset($payload['payment_amount'], $payload['payment_account_id'], $payload['current_balance'], $payload['status']);
                        $record->fill($payload)->save();
                        app(DebtService::class)->recordPayment($record->fresh(), $paymentAmount, $paymentAccountId);
                        $batchClientTimestamps[$batchKey] = $clientUpdatedAt;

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
                        unset($payload['principal_amount'], $payload['outstanding_balance'], $payload['linked_account_id'], $payload['status']);
                    }
                    if ($entity === 'account') {
                        unset($payload['balance'], $payload['initial_balance']);
                        if (isset($payload['type'])) {
                            $payload['type'] = match (strtolower((string) $payload['type'])) {
                                'checking', 'savings' => 'bank',
                                'loan' => 'other',
                                default => strtolower((string) $payload['type']),
                            };
                        }
                    }
                    if ($entity === 'recurring') {
                        unset($payload['cycles_completed'], $payload['last_paid_date']);
                        if (isset($payload['type'])) {
                            // Legacy clients used credit/debit for recurring.
                            $payload['type'] = match (strtolower((string) $payload['type'])) {
                                'credit' => 'income',
                                'debit' => 'expense',
                                default => strtolower((string) $payload['type']),
                            };
                        }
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
                        $batchClientTimestamps[$batchKey] = $clientUpdatedAt;

                        return $this->result($clientId, 'success', [
                            'entity_snapshot' => $this->snapshot($entity, $record->fresh()),
                        ]);
                    }

                    $record->fill($payload)->save();
                    $batchClientTimestamps[$batchKey] = $clientUpdatedAt;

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
            $payload['type'] = match (strtolower((string) ($payload['type'] ?? ''))) {
                'checking', 'savings' => 'bank',
                'loan' => 'other',
                default => strtolower((string) ($payload['type'] ?? '')),
            };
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
            if (isset($payload['type'])) {
                $payload['type'] = match (strtolower((string) $payload['type'])) {
                    'credit' => 'income',
                    'debit' => 'expense',
                    default => strtolower((string) $payload['type']),
                };
            }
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

        if ($error = $this->validateSyncCreate($user, $entity, $payload)) {
            return $this->result($clientId, 'validation_error', ['error' => $error]);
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

    /** Mirror of the FormRequest rules for sync creates; runs after FK scoping. */
    private function validateSyncCreate(User $user, string $entity, array $payload): ?string
    {
        $tz = $user->timezone ?? config('app.timezone');

        $rules = match ($entity) {
            'account' => [
                'name' => ['required', 'string', 'max:255'],
                'type' => ['required', 'in:cash,bank,wallet,credit_card,investment,other,checking,savings,loan'],
                'initial_balance' => ['required', 'numeric', 'min:0', 'max:9999999999.99'],
                'currency' => ['nullable', 'string', 'size:3'],
                'provider' => ['nullable', 'string', 'max:255'],
                'account_number' => ['nullable', 'string', 'max:255'],
                'notes' => ['nullable', 'string', 'max:1000'],
            ],
            'goal' => [
                'name' => ['required', 'string', 'max:255'],
                'description' => ['nullable', 'string', 'max:1000'],
                'target_amount' => ['required', 'numeric', 'min:1'],
                'current_amount' => ['nullable', 'numeric', 'min:0'],
                'target_date' => ['nullable', 'date'],
                'priority' => ['nullable', 'in:low,medium,high'],
            ],
            'budget' => [
                'category_id' => ['required', 'uuid'],
                'amount' => ['required', 'numeric', 'min:0.01'],
                'month' => ['required', 'string', 'regex:/^\d{4}-\d{2}$/'],
                'notes' => ['nullable', 'string', 'max:500'],
            ],
            'recurring' => [
                'type' => ['required', 'in:expense,income,transfer'],
                'name' => ['required', 'string', 'max:255'],
                'description' => ['nullable', 'string', 'max:1000'],
                'amount' => ['required', 'numeric', 'min:0.01'],
                'frequency' => ['required', 'in:daily,weekly,biweekly,fortnightly,monthly,quarterly,yearly'],
                'billing_day' => ['nullable', 'integer', 'min:1', 'max:31'],
                'next_due_date' => ['required', 'date'],
                'end_date' => ['nullable', 'date', 'after_or_equal:next_due_date'],
                'total_cycles' => ['nullable', 'integer', 'min:1'],
                'reminder_days' => ['nullable', 'integer', 'min:0', 'max:30'],
                'auto_record' => ['nullable', 'boolean'],
                'to_account_id' => ['nullable', 'different:account_id'],
            ],
            'category' => [
                'name' => ['required', 'string', 'max:255'],
                'type' => ['required', 'in:credit,debit,income,expense,transfer'],
                'color' => ['nullable', 'string', 'max:50'],
            ],
            'contact' => [
                'name' => ['required', 'string', 'max:255'],
                'phone' => ['nullable', 'string', 'max:100'],
                'email' => ['nullable', 'email', 'max:255'],
                'relationship' => ['nullable', 'string', 'max:100'],
                'notes' => ['nullable', 'string', 'max:1000'],
            ],
            'debt' => [
                'name' => ['required', 'string', 'max:255'],
                'type' => ['required', 'in:credit_card,personal_loan,mortgage,car_loan,student_loan,other'],
                'total_amount' => ['required', 'numeric', 'min:0.01'],
                'current_balance' => ['nullable', 'numeric', 'min:0'],
                'interest_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
                'minimum_payment' => ['nullable', 'numeric', 'min:0'],
                'tenure_months' => ['nullable', 'integer', 'min:1', 'max:360'],
                'next_payment_date' => ['nullable', 'date'],
                'start_date' => ['nullable', 'date'],
            ],
            'lending' => [
                'borrower_name' => ['required_without:contact_id', 'nullable', 'string', 'max:255'],
                'principal_amount' => ['required', 'numeric', 'min:0.01'],
                'outstanding_balance' => ['nullable', 'numeric', 'min:0'],
                'lent_on' => ['nullable', 'date'],
                'due_date' => ['nullable', 'date'],
                'purpose' => ['nullable', 'string', 'max:255'],
                'borrower_contact' => ['nullable', 'string', 'max:255'],
                'notes' => ['nullable', 'string', 'max:1000'],
                'include_in_net_worth' => ['nullable', 'boolean'],
            ],
            'transaction' => [
                'account_id' => ['required', 'uuid'],
                'to_account_id' => ['nullable', 'required_if:type,transfer', 'uuid', 'different:account_id'],
                'category_id' => ['nullable', 'uuid'],
                'type' => ['required', 'in:credit,debit,transfer'],
                'amount' => ['required', 'numeric', 'min:0.01', 'max:9999999999.99'],
                'transaction_date' => ['required', 'date', 'before_or_equal:'.Carbon::now($tz)->addDay()->toDateString()],
                'description' => ['nullable', 'string', 'max:500'],
                'notes' => ['nullable', 'string', 'max:2000'],
                'payee' => ['nullable', 'string', 'max:255'],
                'reference' => ['nullable', 'string', 'max:255'],
            ],
            default => [],
        };

        if ($rules === []) {
            return null;
        }

        $validator = Validator::make($payload, $rules);

        return $validator->fails() ? $validator->errors()->first() : null;
    }

    /** Mirror of the update rules for sync edits of non-ledger fields. */
    private function validateSyncUpdate(User $user, string $entity, array $payload): ?string
    {
        $rules = match ($entity) {
            'account' => [
                'name' => ['sometimes', 'string', 'max:255'],
                'type' => ['sometimes', 'in:cash,bank,wallet,credit_card,investment,other,checking,savings,loan'],
                'currency' => ['nullable', 'string', 'size:3'],
                'provider' => ['nullable', 'string', 'max:255'],
                'account_number' => ['nullable', 'string', 'max:255'],
                'notes' => ['nullable', 'string', 'max:1000'],
            ],
            'goal' => [
                'name' => ['sometimes', 'string', 'max:255'],
                'target_amount' => ['sometimes', 'numeric', 'min:1'],
                'target_date' => ['nullable', 'date'],
                'priority' => ['nullable', 'in:low,medium,high'],
                'status' => ['nullable', 'in:active,completed,paused,cancelled'],
            ],
            'budget' => [
                'amount' => ['sometimes', 'numeric', 'min:0.01'],
                'month' => ['sometimes', 'string', 'regex:/^\d{4}-\d{2}$/'],
            ],
            'recurring' => [
                'type' => ['sometimes', 'in:expense,income,transfer'],
                'name' => ['sometimes', 'string', 'max:255'],
                'amount' => ['sometimes', 'numeric', 'min:0.01'],
                'frequency' => ['sometimes', 'in:daily,weekly,biweekly,fortnightly,monthly,quarterly,yearly'],
                'next_due_date' => ['sometimes', 'date'],
                'end_date' => ['nullable', 'date'],
                'billing_day' => ['nullable', 'integer', 'min:1', 'max:31'],
                'to_account_id' => ['nullable', 'different:account_id'],
            ],
            'category' => [
                'name' => ['sometimes', 'string', 'max:255'],
                'type' => ['sometimes', 'in:credit,debit,income,expense,transfer'],
                'color' => ['nullable', 'string', 'max:50'],
            ],
            'contact' => [
                'name' => ['sometimes', 'string', 'max:255'],
                'email' => ['nullable', 'email', 'max:255'],
                'phone' => ['nullable', 'string', 'max:100'],
            ],
            'debt' => [
                'name' => ['sometimes', 'string', 'max:255'],
                'type' => ['sometimes', 'in:credit_card,personal_loan,mortgage,car_loan,student_loan,other'],
                'total_amount' => ['sometimes', 'numeric', 'min:0.01'],
                'interest_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
                'minimum_payment' => ['nullable', 'numeric', 'min:0'],
                'tenure_months' => ['nullable', 'integer', 'min:1', 'max:360'],
                'next_payment_date' => ['nullable', 'date'],
                'start_date' => ['nullable', 'date'],
                'status' => ['nullable', 'in:active,paid_off,paused'],
            ],
            'lending' => [
                'borrower_name' => ['sometimes', 'string', 'max:255'],
                'lent_on' => ['nullable', 'date'],
                'due_date' => ['nullable', 'date'],
            ],
            'transaction' => [
                'type' => ['sometimes', 'in:credit,debit,transfer'],
                'amount' => ['sometimes', 'numeric', 'min:0.01', 'max:9999999999.99'],
                'transaction_date' => ['sometimes', 'date'],
                'to_account_id' => ['nullable', 'different:account_id'],
            ],
            default => [],
        };

        if ($rules === []) {
            return null;
        }

        $validator = Validator::make($payload, $rules);

        return $validator->fails() ? $validator->errors()->first() : null;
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
            'notification' => DatabaseNotification::class,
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
            'notification' => [
                'id' => $record->id,
                'type' => $record->type,
                'notifiable_type' => $record->notifiable_type,
                'notifiable_id' => $record->notifiable_id,
                'data' => $record->data,
                'read_at' => $record->read_at?->toIso8601String(),
                'created_at' => $record->created_at?->toIso8601String(),
                'updated_at' => $record->updated_at?->toIso8601String(),
                'deleted_at' => null,
            ],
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
