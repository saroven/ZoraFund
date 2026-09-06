<?php

namespace App\Modules\Investment\Controllers;

use App\Exceptions\InsufficientLotQuantityException;
use App\Http\Controllers\Controller;
use App\Modules\Investment\Models\Investment;
use App\Modules\Investment\Models\InvestmentSale;
use App\Modules\Investment\Requests\SellInvestmentRequest;
use App\Modules\Investment\Services\InvestmentSaleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class InvestmentSaleController extends Controller
{
    public function __construct(
        private InvestmentSaleService $investmentSaleService
    ) {}

    public function store(SellInvestmentRequest $request, Investment $investment): RedirectResponse
    {
        Gate::authorize('create', [InvestmentSale::class, $investment]);

        try {
            $this->investmentSaleService->sell($investment, $request->validated());
        } catch (InsufficientLotQuantityException $e) {
            throw ValidationException::withMessages([
                'quantity_sold' => $e->getMessage(),
            ]);
        }

        return redirect()->back()
            ->with('success', 'Investment sale recorded successfully.');
    }

    public function index(Investment $investment): JsonResponse
    {
        Gate::authorize('view', $investment);

        return response()->json(
            $this->investmentSaleService->getSalesForLot($investment)
        );
    }

    public function destroy(InvestmentSale $sale): RedirectResponse
    {
        Gate::authorize('delete', $sale);

        $this->investmentSaleService->undoSale($sale);

        return redirect()->back()
            ->with('success', 'Investment sale undone successfully.');
    }
}
