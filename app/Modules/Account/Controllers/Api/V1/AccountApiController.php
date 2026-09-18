<?php

namespace App\Modules\Account\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Requests\ReconcileAccountRequest;
use App\Modules\Account\Requests\StoreAccountRequest;
use App\Modules\Account\Requests\UpdateAccountRequest;
use App\Modules\Account\Resources\V1\AccountResource;
use App\Modules\Account\Services\AccountService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AccountApiController extends BaseApiController
{
    public function __construct(
        private AccountService $accountService
    ) {}

    /**
     * List all accounts for the authenticated user.
     */
    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['type', 'is_active']);
        $accounts = $this->accountService->getAll($filters);

        return $this->respondSuccess([
            'accounts' => AccountResource::collection($accounts),
            'summary' => $this->accountService->getSummaryByType(),
            'net_worth' => round($this->accountService->getNetWorth(), 2),
            'liquid_assets' => round($this->accountService->getLiquidAssets(), 2),
        ]);
    }

    /**
     * Create a new account.
     */
    public function store(StoreAccountRequest $request): JsonResponse
    {
        $user = $request->user();
        $limit = $user->getEntitlementLimit('max_accounts', 3);

        if ($limit !== -1 && $user->accounts()->count() >= $limit) {
            $planName = $user->currentPlan()?->name ?? 'Free';

            return $this->respondForbidden(
                "Your current plan ({$planName}) is limited to {$limit} accounts. Please upgrade for unlimited accounts."
            );
        }

        $account = $this->accountService->create($request->validated());

        return $this->respondCreated(new AccountResource($account), 'Account created successfully.');
    }

    /**
     * View account details.
     */
    public function show(Account $account): JsonResponse
    {
        Gate::authorize('view', $account);

        return $this->respondSuccess(new AccountResource($account));
    }

    /**
     * List soft-deleted accounts for restore.
     */
    public function trashed(): JsonResponse
    {
        return $this->respondSuccess([
            'accounts' => AccountResource::collection($this->accountService->getTrashed()),
        ]);
    }

    /**
     * Update an account.
     */
    public function update(UpdateAccountRequest $request, Account $account): JsonResponse
    {
        Gate::authorize('update', $account);

        $updated = $this->accountService->update($account, $request->validated());

        return $this->respondSuccess(new AccountResource($updated), 'Account updated successfully.');
    }

    /**
     * Soft-delete an account.
     */
    public function destroy(Account $account): JsonResponse
    {
        Gate::authorize('delete', $account);

        $this->accountService->delete($account);

        return $this->respondSuccess(null, 'Account deleted successfully.');
    }

    /**
     * Restore a soft-deleted account.
     */
    public function restore(string $id): JsonResponse
    {
        $account = Account::onlyTrashed()->where('id', $id)->firstOrFail();
        Gate::authorize('restore', $account);

        $this->accountService->restore($account);

        return $this->respondSuccess(new AccountResource($account->fresh()), 'Account restored successfully.');
    }

    /**
     * Reconcile account balance against a bank statement.
     */
    public function reconcile(ReconcileAccountRequest $request, Account $account): JsonResponse
    {
        Gate::authorize('update', $account);

        $reconciliation = $this->accountService->reconcile($account, $request->validated());

        return $this->respondSuccess([
            'reconciliation' => $reconciliation,
            'account' => new AccountResource($account->fresh()),
        ], 'Account balance reconciled successfully.');
    }
}
