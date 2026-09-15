<?php

namespace App\Modules\Account\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Requests\StoreAccountRequest;
use App\Modules\Account\Requests\UpdateAccountRequest;
use App\Modules\Account\Services\AccountService;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function __construct(
        private AccountService $accountService,
        private TransactionService $transactionService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Accounts/Index', [
            'accounts' => $this->accountService->getAll(),
            'trashedAccounts' => $this->accountService->getTrashed(),
            'summary' => $this->accountService->getSummaryByType(),
            'netWorth' => $this->accountService->getNetWorth(),
        ]);
    }

    public function store(StoreAccountRequest $request): RedirectResponse
    {
        $user = $request->user();
        $limit = $user->getEntitlementLimit('max_accounts', 3);

        if ($limit !== -1 && $user->accounts()->count() >= $limit) {
            $planName = $user->currentPlan()?->name ?? 'Free';

            return redirect()->back()
                ->with('error', "Your current plan ({$planName}) is limited to {$limit} accounts. Please upgrade your subscription for unlimited accounts.");
        }

        $this->accountService->create($request->validated());

        return redirect()->back()
            ->with('success', 'Account created successfully.');
    }

    public function show(Account $account): Response
    {
        Gate::authorize('view', $account);

        return Inertia::render('Accounts/Show', [
            'account' => $account,
            // Capped server-side: never load the full ledger into memory.
            'transactions' => $this->transactionService->getPaginated(20, ['account_id' => $account->id], auth()->id()),
        ]);
    }

    public function update(UpdateAccountRequest $request, Account $account): RedirectResponse
    {
        Gate::authorize('update', $account);

        $this->accountService->update($account, $request->validated());

        return redirect()->back()
            ->with('success', 'Account updated successfully.');
    }

    public function destroy(Account $account): RedirectResponse
    {
        Gate::authorize('delete', $account);

        $this->accountService->delete($account);

        return redirect()->back()
            ->with('success', 'Account deleted successfully.');
    }

    public function restore(Account $account): RedirectResponse
    {
        Gate::authorize('restore', $account);

        $this->accountService->restore($account);

        return redirect()->back()
            ->with('success', 'Account restored successfully.');
    }
}
