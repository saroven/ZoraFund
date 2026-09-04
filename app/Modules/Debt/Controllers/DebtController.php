<?php

namespace App\Modules\Debt\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Services\DebtService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
        abort_if($debt->user_id !== auth()->id(), 403);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'type' => ['sometimes', 'in:credit_card,personal_loan,mortgage,car_loan,student_loan,other'],
            'lender_name' => ['nullable', 'string', 'max:255'],
            'total_amount' => ['sometimes', 'numeric', 'min:0.01'],
            'current_balance' => ['sometimes', 'numeric', 'min:0'],
            'interest_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'minimum_payment' => ['nullable', 'numeric', 'min:0'],
            'due_day' => ['nullable', 'integer', 'min:1', 'max:31'],
            'status' => ['nullable', 'in:active,paid_off,paused'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'account_id' => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ]);

        // account_id is only used during creation, not edits
        unset($validated['account_id']);

        $this->debtService->update($debt, $validated);

        return redirect()->back()
            ->with('success', 'Liability record updated successfully.');
    }

    public function destroy(Debt $debt): RedirectResponse
    {
        abort_if($debt->user_id !== auth()->id(), 403);

        $this->debtService->delete($debt);

        return redirect()->back()
            ->with('success', 'Liability record deleted successfully.');
    }

    public function makePayment(Request $request, Debt $debt): RedirectResponse
    {
        abort_if($debt->user_id !== auth()->id(), 403);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'account_id' => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ]);

        $requested = (float) $validated['amount'];
        $applied = min($requested, max(0, (float) $debt->current_balance));

        $this->debtService->recordPayment(
            $debt,
            $requested,
            $validated['account_id'] ?? null
        );

        $message = $applied < $requested
            ? 'Payment capped at the outstanding balance (' . number_format($applied) . ') and recorded successfully.'
            : 'Payment recorded successfully.';

        return redirect()->back()
            ->with('success', $message);
    }
}
