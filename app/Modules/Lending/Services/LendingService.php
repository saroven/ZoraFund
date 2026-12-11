<?php

namespace App\Modules\Lending\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Contact\Models\Contact;
use App\Modules\Contact\Services\ContactService;
use App\Modules\Lending\Models\Lending;
use App\Modules\Notification\Services\ReminderService;
use App\Services\LedgerService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class LendingService
{
    public function __construct(
        private LedgerService $ledgerService
    ) {}

    public function getAll(): Collection
    {
        return Lending::where('user_id', auth()->id())
            ->with(['transactions.account', 'linkedAccount:id,name,type'])
            ->orderByRaw("CASE status WHEN 'active' THEN 0 WHEN 'settled' THEN 1 WHEN 'written_off' THEN 2 END")
            ->orderByRaw('due_date IS NULL, due_date ASC')
            ->orderBy('created_at', 'desc')
            ->get();
    }

    public function getUpcoming(int $limit = 5): Collection
    {
        return Lending::where('user_id', auth()->id())
            ->active()
            ->whereNotNull('due_date')
            ->orderBy('due_date')
            ->limit($limit)
            ->get();
    }

    public function create(array $data, ?string $accountId = null): Lending
    {
        return DB::transaction(function () use ($data, $accountId) {
            $ownerId = $data['user_id'] ?? auth()->id();
            abort_unless($ownerId, 401);
            unset($data['user_id']);

            if (! isset($data['outstanding_balance']) || $data['outstanding_balance'] === null || $data['outstanding_balance'] === '') {
                $data['outstanding_balance'] = $data['principal_amount'];
            }

            $data['principal_amount'] = round((float) $data['principal_amount'], 2);
            $data['outstanding_balance'] = round((float) $data['outstanding_balance'], 2);
            abort_if($data['outstanding_balance'] > $data['principal_amount'], 422, 'Outstanding balance cannot exceed the principal amount.');

            if ((float) $data['outstanding_balance'] <= 0) {
                $data['status'] = 'settled';
            }

            if (empty($data['lent_on'])) {
                $data['lent_on'] = now()->toDateString();
            }

            $data['last_disbursed_at'] = $data['lent_on'];

            if ($accountId) {
                $data['linked_account_id'] = $accountId;
            }

            // Link or auto-create Contact Book entry
            if (! empty($data['contact_id'])) {
                $contact = Contact::where('user_id', $ownerId)->find($data['contact_id']);
                if ($contact) {
                    $data['borrower_name'] = $data['borrower_name'] ?: $contact->name;
                    $data['borrower_contact'] = $data['borrower_contact'] ?? $contact->phone;
                }
            } elseif (! empty($data['borrower_name'])) {
                $contact = app(ContactService::class)->findOrCreateByName(
                    $ownerId,
                    $data['borrower_name'],
                    $data['borrower_contact'] ?? null
                );
                $data['contact_id'] = $contact->id;
            }

            $lending = Lending::create($data);
            $lending->user_id = $lending->user_id ?: $ownerId;
            $lending->save();

            // Debit only the amount still out: the already-recovered portion
            // never leaves the account today, so it must not be debited.
            if ($accountId) {
                $account = Account::where('user_id', $lending->user_id)->find($accountId);
                abort_if(! $account, 422, 'Selected account not found.');
                if ($data['outstanding_balance'] > 0) {
                    $this->ledgerService->recordLendingDisbursement(
                        $account,
                        $lending,
                        $data['outstanding_balance'],
                        'disbursement',
                        $lending->lent_on?->toDateString()
                    );
                }
            }

            return $lending->fresh(['transactions.account', 'linkedAccount:id,name,type']);
        });
    }

    public function update(Lending $lending, array $data): Lending
    {
        // Balances and linked account are ledger-owned.
        unset($data['principal_amount'], $data['outstanding_balance'], $data['account_id'], $data['linked_account_id']);

        if (! empty($data['contact_id'])) {
            $contact = Contact::where('user_id', $lending->user_id)->find($data['contact_id']);
            if ($contact && empty($data['borrower_name'])) {
                $data['borrower_name'] = $contact->name;
            }
        } elseif (array_key_exists('contact_id', $data) && empty($data['contact_id']) && ! empty($data['borrower_name'])) {
            $contact = app(ContactService::class)->findOrCreateByName(
                $lending->user_id,
                $data['borrower_name'],
                $data['borrower_contact'] ?? $lending->borrower_contact
            );
            $data['contact_id'] = $contact->id;
        }

        $lending->update($data);

        return $lending->fresh(['transactions.account', 'linkedAccount:id,name,type']);
    }

    public function topUp(Lending $lending, float $amount, ?string $accountId = null, ?string $date = null, ?string $notes = null): Lending
    {
        abort_if($amount <= 0, 422, 'Top-up amount must be greater than zero.');

        return DB::transaction(function () use ($lending, $amount, $accountId, $date, $notes) {
            $lending = Lending::whereKey($lending->getKey())->lockForUpdate()->firstOrFail();

            abort_if($lending->status === 'written_off', 422, 'Cannot lend more on a loan marked as lost. Create a new loan instead.');

            $disbursementDate = $date ?? now()->toDateString();

            $amount = round($amount, 2);
            $updatePayload = [
                'principal_amount' => round((float) $lending->principal_amount + $amount, 2),
                'outstanding_balance' => round((float) $lending->outstanding_balance + $amount, 2),
                'last_disbursed_at' => $disbursementDate,
                'status' => 'active',
            ];

            if ($accountId && empty($lending->linked_account_id)) {
                $updatePayload['linked_account_id'] = $accountId;
            }

            if (! empty($notes)) {
                $updatePayload['notes'] = trim(($lending->notes ? $lending->notes."\n" : '')."[Top-up {$disbursementDate}] {$notes}");
            }

            $lending->update($updatePayload);

            if ($accountId) {
                $account = Account::where('user_id', $lending->user_id)->findOrFail($accountId);
                $this->ledgerService->recordLendingDisbursement($account, $lending, $amount, 'top_up', $disbursementDate);
            }

            return $lending->fresh(['transactions.account', 'linkedAccount:id,name,type']);
        });
    }

    public function recordRepayment(Lending $lending, float $amount, ?string $accountId = null, ?string $date = null): Lending
    {
        abort_if($amount <= 0, 422, 'Repayment amount must be greater than zero.');

        return DB::transaction(function () use ($lending, $amount, $accountId, $date) {
            $lending = Lending::whereKey($lending->getKey())->lockForUpdate()->firstOrFail();

            abort_if($lending->status === 'written_off', 422, 'Cannot record payment on a loan marked as lost.');
            abort_if($lending->status === 'settled' || (float) $lending->outstanding_balance <= 0, 422, 'This loan is already fully paid back.');

            $outstanding = round(max(0, (float) $lending->outstanding_balance), 2);
            $applied = round(min($amount, $outstanding), 2);
            $newBalance = round(max(0, $outstanding - $applied), 2);
            $status = $newBalance <= 0 ? 'settled' : 'active';
            $repaidDate = $date ?? now()->toDateString();

            $lending->update([
                'outstanding_balance' => $newBalance,
                'last_repaid_at' => $repaidDate,
                'status' => $status,
            ]);

            if ($applied > 0 && $accountId) {
                $account = Account::where('user_id', $lending->user_id)->findOrFail($accountId);
                $this->ledgerService->recordLendingRepayment($account, $lending, $applied, $repaidDate);
            }

            if ($status === 'settled') {
                try {
                    app(ReminderService::class)
                        ->dismissForPayable($lending->user_id, 'lending', $lending->getKey());
                } catch (\Throwable $e) {
                    report($e);
                }
            }

            return $lending->fresh(['transactions.account', 'linkedAccount:id,name,type']);
        });
    }

    public function writeOff(Lending $lending, ?string $reason = null): Lending
    {
        return DB::transaction(function () use ($lending, $reason) {
            $lending = Lending::whereKey($lending->getKey())->lockForUpdate()->firstOrFail();

            abort_if($lending->status === 'written_off', 422, 'This loan is already marked as lost.');
            abort_if($lending->status === 'settled' || (float) $lending->outstanding_balance <= 0, 422, 'This loan is already fully paid back.');

            $remaining = (float) $lending->outstanding_balance;

            if ($remaining > 0 && $lending->linked_account_id) {
                $account = Account::withTrashed()->where('user_id', $lending->user_id)->find($lending->linked_account_id);
                if ($account) {
                    $this->ledgerService->recordLendingWriteOff($account, $lending, $remaining);
                }
            }

            $notes = $lending->notes;
            if (! empty($reason)) {
                $notes = trim(($notes ? $notes."\n" : '').'[Marked as Lost] '.$reason);
            }

            $lending->update([
                'status' => 'written_off',
                'outstanding_balance' => 0,
                'notes' => $notes,
            ]);

            try {
                app(ReminderService::class)
                    ->dismissForPayable($lending->user_id, 'lending', $lending->getKey());
            } catch (\Throwable $e) {
                report($e);
            }

            return $lending->fresh(['transactions.account', 'linkedAccount:id,name,type']);
        });
    }

    public function delete(Lending $lending): bool
    {
        return DB::transaction(function () use ($lending) {
            $lending = Lending::whereKey($lending->getKey())->lockForUpdate()->firstOrFail();

            // Block deletion if repayments have already been collected (would break multi-account audit trail).
            $hasRepayments = $lending->repayments()->exists();
            abort_if($hasRepayments, 422, 'Cannot delete a loan that already has repayments. Mark it as lost instead.');

            // Also block if disbursements came from multiple different accounts.
            if ($lending->linked_account_id) {
                $foreignDisbursements = $lending->disbursements()
                    ->where('account_id', '!=', $lending->linked_account_id)
                    ->exists();
                abort_if($foreignDisbursements, 422, 'Loan has money given from multiple accounts; mark it as lost instead of deleting.');

                // Cash disbursements/repayments (no account) leave no
                // transaction. Derive the expected outstanding from the
                // ledger so the reversal below cannot mint or burn money.
                $disbursed = (float) $lending->transactions()
                    ->whereIn('metadata->lending_action', ['disbursement', 'top_up'])->sum('amount');
                $repaid = (float) $lending->transactions()
                    ->where('metadata->lending_action', 'repayment')->sum('amount');
                $expected = round(max(0, $disbursed - $repaid), 2);
                // Only block when a reversal would actually move money.
                abort_if((float) $lending->outstanding_balance > 0 && abs($expected - round((float) $lending->outstanding_balance, 2)) > 0.005, 422, 'Loan has movements made outside the linked account; mark it as lost instead of deleting.');
            }

            if ($lending->linked_account_id && (float) $lending->outstanding_balance > 0) {
                $account = Account::withTrashed()->where('user_id', $lending->user_id)->find($lending->linked_account_id);
                if ($account) {
                    $this->ledgerService->recordLendingReversal($account, $lending, (float) $lending->outstanding_balance);
                }
            }

            return (bool) $lending->delete();
        });
    }

    public function getSummary(): array
    {
        $lendings = Lending::where('user_id', auth()->id())->get();
        $activeLendings = $lendings->where('status', 'active');

        $totalOutstanding = (float) $activeLendings->sum('outstanding_balance');
        $totalLent = (float) $lendings->where('status', '!=', 'written_off')->sum('principal_amount');
        $totalRecovered = max(0, $totalLent - $totalOutstanding);
        $overdueCount = $activeLendings->filter(fn (Lending $l) => $l->is_overdue)->count();

        return [
            'total_lendings' => $lendings->count(),
            'active_lendings' => $activeLendings->count(),
            'settled_lendings' => $lendings->where('status', 'settled')->count(),
            'written_off_lendings' => $lendings->where('status', 'written_off')->count(),
            'overdue_lendings' => $overdueCount,
            'total_outstanding' => round($totalOutstanding, 2),
            'total_lent' => round($totalLent, 2),
            'total_recovered' => round($totalRecovered, 2),
        ];
    }
}
