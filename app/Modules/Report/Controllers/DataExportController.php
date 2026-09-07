<?php

namespace App\Modules\Report\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Budget\Models\Budget;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use App\Modules\Insight\Models\Insight;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Snapshot\Models\Snapshot;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Http\Request;
use ZipArchive;

class DataExportController extends Controller
{
    public function export()
    {
        $userId = auth()->id();
        $timestamp = now()->format('Y_m_d_His');
        $filename = "zorafund_export_{$timestamp}.zip";

        $tempFile = tempnam(sys_get_temp_dir(), 'zorafund_export_');
        $zip = new ZipArchive();

        if ($zip->open($tempFile, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            abort(500, 'Could not create export archive.');
        }

        $zip->addFromString('manifest.json', $this->jsonEncode([
            'app' => 'ZoraFund',
            'version' => '1.0',
            'exported_at' => now()->toIso8601String(),
            'user_id' => $userId,
        ]));

        $zip->addFromString('profile.json', $this->jsonEncode(
            $this->getUserProfile($userId)
        ));

        $zip->addFromString('accounts.json', $this->jsonEncode(
            $this->getAccounts($userId)
        ));

        $zip->addFromString('categories.json', $this->jsonEncode(
            $this->getCategories($userId)
        ));

        $zip->addFromString('transactions.json', $this->jsonEncode(
            $this->getTransactions($userId)
        ));

        $zip->addFromString('debts.json', $this->jsonEncode(
            $this->getDebts($userId)
        ));

        $zip->addFromString('goals.json', $this->jsonEncode(
            $this->getGoals($userId)
        ));

        $zip->addFromString('budgets.json', $this->jsonEncode(
            $this->getBudgets($userId)
        ));

        $zip->addFromString('recurring_transactions.json', $this->jsonEncode(
            $this->getRecurringTransactions($userId)
        ));

        $zip->addFromString('snapshots.json', $this->jsonEncode(
            $this->getSnapshots($userId)
        ));

        $zip->addFromString('insights.json', $this->jsonEncode(
            $this->getInsights($userId)
        ));

        $zip->close();

        return response()->download($tempFile, $filename, [
            'Content-Type' => 'application/zip',
        ])->deleteFileAfterSend(true);
    }

    private function jsonEncode(mixed $data): string
    {
        return json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    private function getUserProfile(string $userId): array
    {
        $user = \App\Models\User::where('id', $userId)->first(['id', 'name', 'email', 'currency', 'timezone', 'locale', 'created_at', 'updated_at']);

        return $user ? $user->toArray() : [];
    }

    private function getAccounts(string $userId): array
    {
        return Account::where('user_id', $userId)
            ->withoutGlobalScopes()
            ->orderBy('created_at')
            ->get()
            ->map(fn (Account $a) => $a->toArray())
            ->toArray();
    }

    private function getCategories(string $userId): array
    {
        return Category::where('user_id', $userId)
            ->orWhere('user_id', null)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Category $c) => $c->toArray())
            ->toArray();
    }

    private function getTransactions(string $userId): array
    {
        $transactions = [];
        Transaction::where('user_id', $userId)
            ->orderBy('transaction_date', 'desc')
            ->chunk(1000, function ($chunk) use (&$transactions) {
                foreach ($chunk as $tx) {
                    $transactions[] = $tx->toArray();
                }
            });

        return $transactions;
    }

    private function getDebts(string $userId): array
    {
        return Debt::where('user_id', $userId)
            ->withoutGlobalScopes()
            ->orderBy('created_at')
            ->get()
            ->map(fn (Debt $d) => $d->toArray())
            ->toArray();
    }

    private function getGoals(string $userId): array
    {
        return Goal::where('user_id', $userId)
            ->withoutGlobalScopes()
            ->orderBy('created_at')
            ->get()
            ->map(fn (Goal $g) => $g->toArray())
            ->toArray();
    }

    private function getBudgets(string $userId): array
    {
        return Budget::where('user_id', $userId)
            ->withoutGlobalScopes()
            ->orderBy('month', 'desc')
            ->get()
            ->map(fn (Budget $b) => $b->toArray())
            ->toArray();
    }

    private function getRecurringTransactions(string $userId): array
    {
        return RecurringTransaction::where('user_id', $userId)
            ->withoutGlobalScopes()
            ->orderBy('created_at')
            ->get()
            ->map(fn (RecurringTransaction $r) => $r->toArray())
            ->toArray();
    }

    private function getSnapshots(string $userId): array
    {
        return Snapshot::where('user_id', $userId)
            ->orderBy('snapshot_date', 'desc')
            ->limit(365)
            ->get()
            ->map(fn (Snapshot $s) => $s->toArray())
            ->toArray();
    }

    private function getInsights(string $userId): array
    {
        return Insight::where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->limit(200)
            ->get()
            ->map(fn (Insight $i) => $i->toArray())
            ->toArray();
    }
}
