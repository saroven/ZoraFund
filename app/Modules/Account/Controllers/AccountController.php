<?php

namespace App\Modules\Account\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Services\AccountService;
use App\Modules\Account\Requests\StoreAccountRequest;
use App\Modules\Account\Requests\UpdateAccountRequest;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function __construct(
        private AccountService $accountService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Accounts/Index', [
            'accounts' => $this->accountService->getAll(),
            'summary' => $this->accountService->getSummaryByType(),
            'netWorth' => $this->accountService->getNetWorth(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Accounts/Create');
    }

    public function store(StoreAccountRequest $request): RedirectResponse
    {
        $this->accountService->create($request->validated());

        return redirect()->route('accounts.index')
            ->with('success', 'Account created successfully.');
    }

    public function show(Account $account): Response
    {
        return Inertia::render('Accounts/Show', [
            'account' => $account->load(['transactions.category', 'transactions.toAccount']),
        ]);
    }

    public function edit(Account $account): Response
    {
        return Inertia::render('Accounts/Edit', [
            'account' => $account,
        ]);
    }

    public function update(UpdateAccountRequest $request, Account $account): RedirectResponse
    {
        $this->accountService->update($account, $request->validated());

        return redirect()->route('accounts.index')
            ->with('success', 'Account updated successfully.');
    }

    public function destroy(Account $account): RedirectResponse
    {
        $this->accountService->delete($account);

        return redirect()->route('accounts.index')
            ->with('success', 'Account deleted successfully.');
    }
}
