<?php

namespace App\Modules\Investment\Controllers;

use App\Exceptions\InsufficientBalanceException;
use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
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
            ->filter(fn ($acc) => in_array($acc->type, Account::LIQUID_TYPES))
            ->values();

        return Inertia::render('Investments/Index', [
            'investments' => $this->investmentService->getAll(),
            'groupedHoldings' => $this->investmentService->getHoldingsGroupedBySymbol(),
            'closedInvestments' => $this->investmentService->getClosed(),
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

        $liquidAccounts = $this->accountService->getAll()
            ->filter(fn ($acc) => in_array($acc->type, Account::LIQUID_TYPES))
            ->values();

        return Inertia::render('Investments/Show', [
            'is_grouped' => false,
            'investment' => $investment->load(['account', 'sales.creditAccount']),
            'accounts' => $liquidAccounts,
        ]);
    }

    public function showGrouped(string $type, string $symbol): Response
    {
        Gate::authorize('viewAny', Investment::class);

        $symbolClean = strtoupper(urldecode($symbol));
        $userId = auth()->id();

        $lots = Investment::with(['account', 'sales.creditAccount'])
            ->where('user_id', $userId)
            ->where('type', $type)
            ->where('symbol', $symbolClean)
            ->orderBy('purchase_date', 'asc')
            ->get();

        if ($lots->isEmpty()) {
            abort(404, 'Holding not found or deleted.');
        }

        $liquidAccounts = $this->accountService->getAll()
            ->filter(fn ($acc) => in_array($acc->type, Account::LIQUID_TYPES))
            ->values();

        $first = $lots->first();
        $totalQuantity = (float) $lots->sum('quantity');
        $totalInvested = (float) $lots->sum('total_invested');
        $currentValue = (float) $lots->sum('current_value');

        $weightedAvgBuyPrice = $totalQuantity > 0 ? round($totalInvested / $totalQuantity, 8) : 0;
        $latestCurrentPrice = (float) $lots->sortByDesc('created_at')->first()->current_price;
        $gainLoss = $currentValue - $totalInvested;
        $gainLossPercentage = $totalInvested > 0 ? round(($gainLoss / $totalInvested) * 100, 2) : 0;

        $aggregate = [
            'name' => $first->name,
            'type' => $first->type,
            'symbol' => $first->symbol,
            'quantity' => $totalQuantity,
            'buy_price' => $weightedAvgBuyPrice,
            'current_price' => $latestCurrentPrice,
            'total_invested' => $totalInvested,
            'current_value' => $currentValue,
            'gain_loss' => $gainLoss,
            'gain_loss_percentage' => $gainLossPercentage,
            'currency' => $first->currency ?? 'BDT',
            'lot_count' => $lots->count(),
        ];

        return Inertia::render('Investments/Show', [
            'is_grouped' => true,
            'aggregate' => $aggregate,
            'lots' => $lots,
            'accounts' => $liquidAccounts,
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
