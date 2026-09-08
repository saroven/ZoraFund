<?php

namespace App\Http\Controllers;

use App\Modules\Account\Models\Account;
use App\Modules\Budget\Models\Budget;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuickSearchController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $query = trim((string) $request->get('q', ''));

        // Cap length: silently truncate (GET JSON endpoint must never 422 on typing).
        if (mb_strlen($query) > 100) {
            $query = mb_substr($query, 0, 100);
        }

        if (mb_strlen($query) < 1) {
            return response()->json([
                'accounts' => [],
                'debts' => [],
                'goals' => [],
                'transactions' => [],
                'recurring' => [],
                'budgets' => [],
            ]);
        }

        $driver = DB::connection()->getDriverName();
        $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';
        // Escape LIKE wildcards (% _ \) so user input is literal.
        $escapedQuery = addcslashes($query, '%_\\');
        $wildcard = "%{$escapedQuery}%";
        $userId = auth()->id();

        // Check if query is a numeric amount (supports commas, spaces, currency symbols like BDT/৳/$)
        $cleanNumeric = str_replace([',', ' ', 'BDT', 'bdt', '৳', '$'], '', $query);
        $numericValue = is_numeric($cleanNumeric) ? (float) $cleanNumeric : null;

        // 1. Debts / Liabilities
        $debts = Debt::where('user_id', $userId)
            ->where(function ($q) use ($wildcard, $likeOp, $numericValue) {
                $q->where('name', $likeOp, $wildcard)
                    ->orWhere('lender_name', $likeOp, $wildcard)
                    ->orWhere('type', $likeOp, $wildcard);

                if ($numericValue !== null) {
                    $q->orWhere('current_balance', $numericValue)
                        ->orWhere('total_amount', $numericValue);
                }
            })
            ->take(5)
            ->get(['id', 'name', 'lender_name', 'type', 'current_balance', 'status']);

        // 2. Accounts
        $accounts = Account::where('user_id', $userId)
            ->where(function ($q) use ($wildcard, $likeOp, $numericValue) {
                $q->where('name', $likeOp, $wildcard)
                    ->orWhere('provider', $likeOp, $wildcard)
                    ->orWhere('account_number', $likeOp, $wildcard)
                    ->orWhere('type', $likeOp, $wildcard);

                if ($numericValue !== null) {
                    $q->orWhere('balance', $numericValue);
                }
            })
            ->take(5)
            ->get(['id', 'name', 'provider', 'type', 'balance']);

        // 3. Goals
        $goals = Goal::where('user_id', $userId)
            ->where(function ($q) use ($wildcard, $likeOp, $numericValue) {
                $q->where('name', $likeOp, $wildcard)
                    ->orWhere('description', $likeOp, $wildcard);

                if ($numericValue !== null) {
                    $q->orWhere('target_amount', $numericValue)
                        ->orWhere('current_amount', $numericValue);
                }
            })
            ->take(5)
            ->get(['id', 'name', 'current_amount', 'target_amount', 'status']);

        // 4. Transactions
        $transactions = Transaction::where('user_id', $userId)
            ->where(function ($q) use ($wildcard, $likeOp, $numericValue) {
                $q->where('description', $likeOp, $wildcard)
                    ->orWhere('payee', $likeOp, $wildcard)
                    ->orWhere('reference', $likeOp, $wildcard)
                    ->orWhereHas('category', function ($catQ) use ($wildcard, $likeOp) {
                        $catQ->where('name', $likeOp, $wildcard);
                    })
                    ->orWhereHas('account', function ($accQ) use ($wildcard, $likeOp) {
                        $accQ->where('name', $likeOp, $wildcard);
                    });

                if ($numericValue !== null) {
                    $q->orWhere('amount', $numericValue);
                }
            })
            ->with(['account:id,name', 'category:id,name'])
            ->orderBy('transaction_date', 'desc')
            ->take(6)
            ->get(['id', 'account_id', 'category_id', 'description', 'payee', 'amount', 'type', 'transaction_date']);

        // 5. Recurring Schedules
        $recurring = RecurringTransaction::where('user_id', $userId)
            ->where(function ($q) use ($wildcard, $likeOp, $numericValue) {
                $q->where('name', $likeOp, $wildcard)
                    ->orWhere('description', $likeOp, $wildcard)
                    ->orWhere('frequency', $likeOp, $wildcard)
                    ->orWhereHas('category', function ($catQ) use ($wildcard, $likeOp) {
                        $catQ->where('name', $likeOp, $wildcard);
                    })
                    ->orWhereHas('account', function ($accQ) use ($wildcard, $likeOp) {
                        $accQ->where('name', $likeOp, $wildcard);
                    });

                if ($numericValue !== null) {
                    $q->orWhere('amount', $numericValue);
                }
            })
            ->with(['account:id,name', 'category:id,name'])
            ->take(5)
            ->get(['id', 'account_id', 'category_id', 'name', 'amount', 'type', 'frequency', 'next_due_date', 'status']);

        // 6. Budgets
        $budgets = Budget::where('user_id', $userId)
            ->where(function ($q) use ($wildcard, $likeOp, $numericValue) {
                $q->where('notes', $likeOp, $wildcard)
                    ->orWhere('month', $likeOp, $wildcard)
                    ->orWhereHas('category', function ($catQ) use ($wildcard, $likeOp) {
                        $catQ->where('name', $likeOp, $wildcard);
                    });

                if ($numericValue !== null) {
                    $q->orWhere('amount', $numericValue);
                }
            })
            ->with('category:id,name')
            ->take(5)
            ->get(['id', 'category_id', 'amount', 'month', 'notes']);

        return response()->json([
            'accounts' => $accounts,
            'debts' => $debts,
            'goals' => $goals,
            'transactions' => $transactions,
            'recurring' => $recurring,
            'budgets' => $budgets,
        ]);
    }
}
