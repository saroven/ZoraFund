<?php

namespace App\Modules\Debt\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Requests\PaymentDebtRequest;
use App\Modules\Debt\Requests\SimulatePayoffRequest;
use App\Modules\Debt\Requests\StoreDebtRequest;
use App\Modules\Debt\Requests\UpdateDebtRequest;
use App\Modules\Debt\Resources\V1\DebtResource;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Debt\Services\PayoffSimulatorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class DebtApiController extends BaseApiController
{
    public function __construct(
        private DebtService $debtService,
        private PayoffSimulatorService $simulatorService
    ) {}

    /**
     * List all debts and liability metrics.
     */
    public function index(Request $request): JsonResponse
    {
        $debts = $this->debtService->getAll();
        $totalBalance = (float) $debts->where('status', '!=', 'paid_off')->sum('current_balance');
        $totalMinimum = (float) $debts->where('status', '!=', 'paid_off')->sum('minimum_payment');

        return $this->respondSuccess([
            'debts' => DebtResource::collection($debts),
            'summary' => [
                'total_liabilities' => round($totalBalance, 2),
                'total_monthly_minimum' => round($totalMinimum, 2),
                'active_debts_count' => $debts->where('status', '!=', 'paid_off')->count(),
            ],
        ]);
    }

    /**
     * Create a new debt record.
     */
    public function store(StoreDebtRequest $request): JsonResponse
    {
        Gate::authorize('create', Debt::class);

        $user = $request->user();
        $limit = $user->getEntitlementLimit('max_debts', 3);

        if ($limit !== -1 && Debt::where('user_id', $user->id)->active()->count() >= $limit) {
            $planName = $user->currentPlan()?->name ?? 'Free';

            return $this->respondForbidden(
                "Your current plan ({$planName}) is limited to {$limit} active debt liabilities. Please upgrade your subscription for unlimited liabilities."
            );
        }

        $validated = $request->validated();
        $accountId = $request->input('account_id');

        $debt = $this->debtService->create($validated, $accountId);

        return $this->respondCreated(new DebtResource($debt), 'Debt recorded successfully.');
    }

    /**
     * View debt details and payment history.
     */
    public function show(Debt $debt): JsonResponse
    {
        Gate::authorize('view', $debt);

        return $this->respondSuccess(new DebtResource($debt->load('payments.account')));
    }

    /**
     * Update debt parameters.
     */
    public function update(UpdateDebtRequest $request, Debt $debt): JsonResponse
    {
        Gate::authorize('update', $debt);

        if ($request->has('current_balance')) {
            return $this->respondError(
                'Balance is managed via payments. Use "Record Payment" to reduce or settle this liability.',
                422
            );
        }

        $validated = $request->validated();

        if (($validated['status'] ?? null) === 'paid_off' && (float) $debt->current_balance > 0) {
            return $this->respondError(
                'A liability with an outstanding balance cannot be manually marked as paid off. Record payments to settle the balance.',
                422
            );
        }

        $updated = $this->debtService->update($debt, $validated);

        return $this->respondSuccess(new DebtResource($updated), 'Debt updated successfully.');
    }

    /**
     * Delete a debt record.
     */
    public function destroy(Debt $debt): JsonResponse
    {
        Gate::authorize('delete', $debt);

        $this->debtService->delete($debt);

        return $this->respondSuccess(null, 'Debt deleted successfully.');
    }

    /**
     * Record a debt payment.
     */
    public function recordPayment(PaymentDebtRequest $request, Debt $debt): JsonResponse
    {
        Gate::authorize('update', $debt);

        $validated = $request->validated();
        $requested = (float) $validated['amount'];
        // Report the actually applied amount: overpayments are clamped to
        // the outstanding balance inside recordPayment (web mirrors this).
        $applied = min($requested, max(0, (float) $debt->current_balance));

        $updated = $this->debtService->recordPayment(
            $debt,
            $requested,
            $validated['account_id'] ?? null
        );

        return $this->respondSuccess([
            'debt' => new DebtResource($updated),
            'amount_paid' => round($applied, 2),
        ], $applied < $requested
            ? 'Payment capped at the outstanding balance and recorded successfully.'
            : 'Payment recorded successfully.');
    }

    /**
     * Run payoff simulation for Snowball and Avalanche strategies.
     */
    public function simulation(SimulatePayoffRequest $request): JsonResponse
    {
        $debts = Debt::where('user_id', auth()->id())
            ->active()
            ->where('current_balance', '>', 0)
            ->get()
            ->map(fn (Debt $debt) => [
                'id' => (string) $debt->getKey(),
                'name' => $debt->name,
                'balance' => (float) $debt->current_balance,
                'apr' => (float) ($debt->interest_rate ?? 0),
                'minimum' => (float) ($debt->minimum_payment ?? 0),
            ])
            ->all();

        $extra = (float) ($request->validated('extra') ?? $request->query('extra', 0));

        return $this->respondSuccess([
            'snowball' => $this->simulatorService->simulate($debts, $extra, PayoffSimulatorService::STRATEGY_SNOWBALL),
            'avalanche' => $this->simulatorService->simulate($debts, $extra, PayoffSimulatorService::STRATEGY_AVALANCHE),
        ]);
    }
}
