<?php

namespace App\Modules\Debt\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Contact\Services\ContactService;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Requests\PaymentDebtRequest;
use App\Modules\Debt\Requests\SimulatePayoffRequest;
use App\Modules\Debt\Requests\StoreDebtRequest;
use App\Modules\Debt\Requests\UpdateDebtRequest;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Debt\Services\PayoffSimulatorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class DebtController extends Controller
{
    public function __construct(
        private DebtService $debtService,
        private PayoffSimulatorService $payoffSimulator,
    ) {}

    public function index(): Response
    {
        return Inertia::render('Debts/Index', [
            'debts' => $this->debtService->getAll(),
            'summary' => $this->debtService->getSummary(),
            'accounts' => Account::where('user_id', auth()->id())->active()->select('id', 'name', 'type', 'balance')->get(),
            'contacts' => app(ContactService::class)->getSelectList(),
        ]);
    }

    public function store(StoreDebtRequest $request): RedirectResponse
    {
        Gate::authorize('create', Debt::class);

        $user = $request->user();
        $limit = $user->getEntitlementLimit('max_debts', 3);

        if ($limit !== -1 && Debt::where('user_id', $user->id)->active()->count() >= $limit) {
            $planName = $user->currentPlan()?->name ?? 'Free';

            return redirect()->back()
                ->with('error', "Your current plan ({$planName}) is limited to {$limit} active debt liabilities. Please upgrade your subscription for unlimited liabilities.");
        }

        $validated = $request->validated();
        $accountId = $validated['account_id'] ?? null;
        unset($validated['account_id']);

        $this->debtService->create($validated, $accountId);

        return redirect()->back()
            ->with('success', 'Liability record created successfully.');
    }

    public function update(UpdateDebtRequest $request, Debt $debt): RedirectResponse
    {
        Gate::authorize('update', $debt);

        // Balance is ledger-owned: edits cannot set current_balance directly.
        // Use makePayment to reduce/settle. Reject explicitly so API misuse surfaces.
        if ($request->has('current_balance')) {
            return redirect()->back()->withErrors([
                'current_balance' => 'Balance is managed via payments. Use "Record Payment" to reduce or settle this liability.',
            ]);
        }

        $validated = $request->validated();

        if (($validated['status'] ?? null) === 'paid_off' && (float) $debt->current_balance > 0) {
            return redirect()->back()->withErrors([
                'status' => 'A liability with an outstanding balance cannot be manually marked as paid off. Record payments to settle the balance.',
            ]);
        }

        $this->debtService->update($debt, $validated);

        return redirect()->back()
            ->with('success', 'Liability record updated successfully.');
    }

    public function destroy(Debt $debt): RedirectResponse
    {
        Gate::authorize('delete', $debt);

        $this->debtService->delete($debt);

        return redirect()->back()
            ->with('success', 'Liability record deleted successfully.');
    }

    public function makePayment(PaymentDebtRequest $request, Debt $debt): RedirectResponse
    {
        Gate::authorize('update', $debt);

        $validated = $request->validated();
        $requested = (float) $validated['amount'];
        $applied = min($requested, max(0, (float) $debt->current_balance));

        $this->debtService->recordPayment(
            $debt,
            $requested,
            (string) $validated['account_id']
        );

        $message = $applied < $requested
            ? 'Payment capped at the outstanding balance ('.number_format($applied).') and recorded successfully.'
            : 'Payment recorded successfully.';

        return redirect()->back()
            ->with('success', $message);
    }

    public function simulation(SimulatePayoffRequest $request): JsonResponse
    {
        Gate::authorize('viewAny', Debt::class);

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

        $extra = (float) $request->validated('extra', 0);

        return response()->json([
            'snowball' => $this->payoffSimulator->simulate($debts, $extra, PayoffSimulatorService::STRATEGY_SNOWBALL),
            'avalanche' => $this->payoffSimulator->simulate($debts, $extra, PayoffSimulatorService::STRATEGY_AVALANCHE),
        ]);
    }
}
