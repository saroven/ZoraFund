<?php

namespace App\Modules\Investment\Controllers;

use App\Exceptions\InsufficientBalanceException;
use App\Http\Controllers\Controller;
use App\Modules\Account\Services\AccountService;
use App\Modules\Investment\Models\Investment;
use App\Modules\Investment\Requests\StoreInvestmentRequest;
use App\Modules\Investment\Requests\UpdateInvestmentRequest;
use App\Modules\Investment\Services\InvestmentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class InvestmentController extends Controller
{
    public function __construct(
        private InvestmentService $investmentService,
        private AccountService $accountService
    ) {}

    public function index(): Response
    {
        Gate::authorize('viewAny', Investment::class);

        $liquidAccounts = $this->accountService->getAll()
            ->filter(fn ($acc) => in_array($acc->type, ['bank', 'wallet', 'cash']))
            ->values();

        return Inertia::render('Investments/Index', [
            'investments' => $this->investmentService->getAll(),
            'trashedInvestments' => $this->investmentService->getTrashed(),
            'summary' => $this->investmentService->getSummary(),
            'accounts' => $liquidAccounts,
        ]);
    }

    public function store(StoreInvestmentRequest $request): RedirectResponse
    {
        Gate::authorize('create', Investment::class);

        try {
            $this->investmentService->create($request->validated());
        } catch (InsufficientBalanceException $e) {
            throw ValidationException::withMessages([
                'account_id' => $e->getMessage(),
            ]);
        }

        return redirect()->back()
            ->with('success', 'Investment position recorded successfully.');
    }

    public function show(Investment $investment): Response
    {
        Gate::authorize('view', $investment);

        return Inertia::render('Investments/Show', [
            'investment' => $investment,
        ]);
    }

    public function update(UpdateInvestmentRequest $request, Investment $investment): RedirectResponse
    {
        Gate::authorize('update', $investment);

        $this->investmentService->update($investment, $request->validated());

        return redirect()->back()
            ->with('success', 'Investment position updated successfully.');
    }

    public function destroy(Investment $investment): RedirectResponse
    {
        Gate::authorize('delete', $investment);

        $this->investmentService->delete($investment);

        return redirect()->back()
            ->with('success', 'Investment deleted successfully.');
    }

    public function restore(Investment $investment): RedirectResponse
    {
        Gate::authorize('restore', $investment);

        $this->investmentService->restore($investment);

        return redirect()->back()
            ->with('success', 'Investment restored successfully.');
    }
}
