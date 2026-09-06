<?php

namespace App\Modules\Debt\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Services\DebtService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DebtController extends Controller
{
    public function __construct(
        private DebtService $debtService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Debts/Index', [
            'debts' => $this->debtService->getAll(),
            'summary' => $this->debtService->getSummary(),
            'accounts' => Account::where('user_id', auth()->id())->active()->select('id', 'name', 'type', 'balance')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Debt::class);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', 'in:credit_card,personal_loan,mortgage,car_loan,student_loan,other'],
            'lender_name' => ['nullable', 'string', 'max:255'],
            'total_amount' => ['required', 'numeric', 'min:0.01'],
            'current_balance' => ['nullable', 'numeric', 'min:0'],
            'interest_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'minimum_payment' => ['nullable', 'numeric', 'min:0'],
            'due_day' => ['nullable', 'integer', 'min:1', 'max:31'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'account_id' => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ]);

        $accountId = $validated['account_id'] ?? null;
        unset($validated['account_id']);

        $this->debtService->create($validated, $accountId);

        return redirect()->back()
            ->with('success', 'Liability record created successfully.');
    }

    public function update(Request $request, Debt $debt): RedirectResponse
    {
        Gate::authorize('update', $debt);

        // Balance is ledger-owned: edits cannot set current_balance directly.
        // Use makePayment to reduce/settle. Reject explicitly so API misuse surfaces.
        if ($request->has('current_balance')) {
            return redirect()->back()->withErrors([
                'current_balance' => 'Balance is managed via payments. Use "Record Payment" to reduce or settle this liability.',
            ]);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'type' => ['sometimes', 'in:credit_card,personal_loan,mortgage,car_loan,student_loan,other'],
            'lender_name' => ['nullable', 'string', 'max:255'],
            'total_amount' => ['sometimes', 'numeric', 'min:0.01'],
            'interest_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'minimum_payment' => ['nullable', 'numeric', 'min:0'],
            'due_day' => ['nullable', 'integer', 'min:1', 'max:31'],
            'status' => ['nullable', 'in:active,paid_off,paused'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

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

    public function makePayment(Request $request, Debt $debt): RedirectResponse
    {
        Gate::authorize('update', $debt);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'account_id' => ['required', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ]);

        $requested = (float) $validated['amount'];
        $applied = min($requested, max(0, (float) $debt->current_balance));

        $this->debtService->recordPayment(
            $debt,
            $requested,
            (string) $validated['account_id']
        );

        $message = $applied < $requested
            ? 'Payment capped at the outstanding balance (' . number_format($applied) . ') and recorded successfully.'
            : 'Payment recorded successfully.';

        return redirect()->back()
            ->with('success', $message);
    }
}
