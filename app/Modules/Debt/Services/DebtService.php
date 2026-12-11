<?php

namespace App\Modules\Debt\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Contact\Models\Contact;
use App\Modules\Contact\Services\ContactService;
use App\Modules\Debt\Models\Debt;
use App\Modules\Notification\Services\ReminderService;
use App\Services\LedgerService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class DebtService
{
    public function __construct(
        private LedgerService $ledgerService
    ) {}

    public function getAll(): Collection
    {
        return Debt::where('user_id', auth()->id())
            ->with(['payments.account'])
            ->orderByRaw("CASE status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 WHEN 'paid_off' THEN 2 END")
            ->orderByRaw('next_payment_date IS NULL, next_payment_date ASC')
            ->orderBy('created_at', 'desc')
            ->get();
    }

    public function getUpcoming(int $limit = 5): Collection
    {
        return Debt::where('user_id', auth()->id())
            ->where('status', 'active')
            ->whereNotNull('next_payment_date')
            ->orderBy('next_payment_date')
            ->limit($limit)
            ->get();
    }

    public function create(array $data, ?string $accountId = null): Debt
    {
        return DB::transaction(function () use ($data, $accountId) {
            $ownerId = $data['user_id'] ?? auth()->id();
            abort_unless($ownerId, 401);
            unset($data['user_id']);

            // If current_balance not specified, default to total_amount
            if (! isset($data['current_balance']) || $data['current_balance'] === null || $data['current_balance'] === '') {
                $data['current_balance'] = $data['total_amount'];
            }

            $data['total_amount'] = round((float) $data['total_amount'], 2);
            $data['current_balance'] = round((float) $data['current_balance'], 2);
            abort_if($data['current_balance'] > $data['total_amount'], 422, 'Current balance cannot exceed the total amount.');

            if ((float) $data['current_balance'] <= 0) {
                $data['status'] = 'paid_off';
            }

            if ($accountId) {
                $data['linked_account_id'] = $accountId;
            }

            // Link or auto-create Contact Book entry when a lender is specified
            if (! empty($data['contact_id'])) {
                $contact = Contact::where('user_id', $ownerId)->find($data['contact_id']);
                if ($contact && empty($data['lender_name'])) {
                    $data['lender_name'] = $contact->name;
                }
            } elseif (! empty($data['lender_name'])) {
                $contact = app(ContactService::class)->findOrCreateByName($ownerId, $data['lender_name']);
                $data['contact_id'] = $contact->id;
            }

            $debt = Debt::create($data);
            $debt->user_id = $debt->user_id ?: $ownerId;
            $debt->save();

            // Credit only the amount still owed: the already-paid portion
            // never passes through the account, so it must not be credited.
            if ($accountId) {
                $account = Account::where('user_id', $debt->user_id)->find($accountId);
                abort_if(! $account, 422, 'Selected account not found.');
                if ($data['current_balance'] > 0) {
                    $this->ledgerService->recordDebtIssuance($account, $debt, $data['current_balance']);
                }
            }

            return $debt;
        });
    }

    public function update(Debt $debt, array $data): Debt
    {
        // current_balance is ledger-owned (recordPayment only). Strip defensively
        // in case a caller bypasses controller validation.
        unset($data['current_balance'], $data['account_id'], $data['linked_account_id']);

        if (isset($data['total_amount'])) {
            $data['total_amount'] = round((float) $data['total_amount'], 2);
            abort_if($data['total_amount'] < round((float) $debt->current_balance, 2), 422, 'Total amount cannot be less than the current balance.');
        }

        $debt->update($data);

        return $debt->fresh();
    }

    public function delete(Debt $debt): bool
    {
        return DB::transaction(function () use ($debt) {
            $debt = Debt::whereKey($debt->getKey())->lockForUpdate()->firstOrFail();

            // Payments may have come from any account: only auto-reverse when
            // every payment came from the linked account. Otherwise the money
            // would stay out while the liability vanishes — require explicit
            // write-off instead of silently deleting.
            $foreignPayments = $debt->payments()->where('account_id', '!=', $debt->linked_account_id)->exists();
            abort_if($foreignPayments && (float) $debt->current_balance > 0, 422, 'Debt has payments from other accounts; settle it before deleting.');

            if ($debt->linked_account_id) {
                // Cash payments (no account) leave no transaction, so they are
                // invisible above. Derive the expected balance from the ledger:
                // issued - paid-through-account must equal current_balance,
                // otherwise the reversal below would mint or burn money.
                $issued = (float) $debt->payments()->where('type', 'credit')->sum('amount');
                $paidThroughAccount = (float) $debt->payments()->where('type', 'debit')->sum('amount');
                $expected = round(max(0, $issued - $paidThroughAccount), 2);
                // Only block when a reversal would actually move money.
                abort_if((float) $debt->current_balance > 0 && abs($expected - round((float) $debt->current_balance, 2)) > 0.005, 422, 'Debt has payments made outside the linked account; settle it before deleting.');
            }

            if ($debt->linked_account_id && (float) $debt->current_balance > 0) {
                $account = Account::withTrashed()->where('user_id', $debt->user_id)->find($debt->linked_account_id);
                if ($account) {
                    // Reverse remaining unpaid balance from bank account
                    $reversalAmount = (float) $debt->current_balance;
                    $this->ledgerService->recordDebtReversal($account, $debt, $reversalAmount);
                }
            }

            return $debt->delete();
        });
    }

    public function recordPayment(Debt $debt, float $paymentAmount, ?string $accountId = null): Debt
    {
        abort_if($paymentAmount <= 0, 422, 'Payment amount must be greater than zero.');

        return DB::transaction(function () use ($debt, $paymentAmount, $accountId) {
            // Lock the ledger row first: concurrent payments must serialize.
            $debt = Debt::whereKey($debt->getKey())->lockForUpdate()->firstOrFail();

            // Never deduct more than is owed: clamp first, deduct the applied amount.
            $currentBalance = round(max(0, (float) $debt->current_balance), 2);
            $appliedAmount = round(min($paymentAmount, $currentBalance), 2);
            $newBalance = round(max(0, $currentBalance - $appliedAmount), 2);
            $status = $newBalance <= 0 ? 'paid_off' : ($debt->status === 'paid_off' ? 'active' : $debt->status);

            $nextPaymentDate = $debt->next_payment_date
                ? $debt->next_payment_date->copy()->addMonthNoOverflow()->toDateString()
                : now()->addMonthNoOverflow()->toDateString();

            $debt->update([
                'current_balance' => $newBalance,
                'status' => $status,
                'last_paid_at' => now(),
                'next_payment_date' => $newBalance <= 0 ? null : $nextPaymentDate,
            ]);

            if ($appliedAmount > 0 && $accountId) {
                $account = Account::where('user_id', $debt->user_id)->findOrFail($accountId);
                $this->ledgerService->recordDebtPayment($account, $debt, $appliedAmount);
            }

            // Dismiss matching EMI notifications. Money movement wins:
            // a notification failure degrades to a stale bell item, never a failed payment.
            try {
                app(ReminderService::class)
                    ->dismissForPayable($debt->user_id, 'debt', $debt->getKey());
            } catch (\Throwable $e) {
                report($e);
            }

            return $debt->fresh(['payments.account']);
        });
    }

    public function getSummary(?string $userId = null): array
    {
        $targetUserId = $userId ?? auth()->id();
        $debts = Debt::where('user_id', $targetUserId)->get();
        $activeDebts = $debts->where('status', 'active');
        // Paused debts still owe money: include them in liability totals.
        $liabilityDebts = $debts->where('status', '!=', 'paid_off');

        $totalLiabilities = $liabilityDebts->sum('current_balance');
        $totalOriginalPrincipal = $liabilityDebts->sum('total_amount');
        $totalPaidPrincipal = max(0, $totalOriginalPrincipal - $totalLiabilities);
        $monthlyMinimums = $liabilityDebts->sum('minimum_payment');

        // Weighted APR calculation
        $weightedAprSum = 0;
        foreach ($liabilityDebts as $d) {
            if ($d->interest_rate && $d->current_balance > 0) {
                $weightedAprSum += ($d->current_balance * $d->interest_rate);
            }
        }
        $weightedApr = $totalLiabilities > 0 ? round($weightedAprSum / $totalLiabilities, 2) : 0;

        return [
            'total_debts' => $debts->count(),
            'active_debts' => $activeDebts->count(),
            'paid_off_debts' => $debts->where('status', 'paid_off')->count(),
            'total_liabilities' => (float) $totalLiabilities,
            'total_paid_principal' => (float) $totalPaidPrincipal,
            'monthly_minimums' => (float) $monthlyMinimums,
            'weighted_apr' => (float) $weightedApr,
        ];
    }
}
