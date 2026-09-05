<?php

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Budget\Models\Budget;
use App\Modules\Debt\Models\Debt;
use App\Modules\Subscriptions\Models\Subscription;
use App\Modules\Transaction\Models\RecurringRule;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Models\Category;
use App\Modules\Goal\Models\Goal;
use App\Modules\Snapshot\Models\Snapshot;
use App\Modules\Insight\Models\Insight;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;
use Carbon\Carbon;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $users = [
            [
                'name' => 'Test User',
                'email' => 'test@example.com',
                'password' => bcrypt('password'),
                'currency' => 'BDT',
                'timezone' => 'Asia/Dhaka',
                'email_verified_at' => now(),
            ],
            [
                'name' => 'Demo User',
                'email' => 'demo@pwms.test',
                'password' => bcrypt('password'),
                'currency' => 'BDT',
                'timezone' => 'Asia/Dhaka',
                'email_verified_at' => now(),
            ]
        ];

        foreach ($users as $userData) {
            $user = User::firstOrCreate(
                ['email' => $userData['email']],
                array_merge($userData, [
                    'id' => Str::uuid()->toString(),
                ])
            );

            $this->seedCategories($user);
            $this->seedAccounts($user);
            $this->seedDebts($user);
            $this->seedBudgets($user);
            $this->seedSubscriptions($user);
            $this->seedRecurringRules($user);
            $this->seedTransactions($user);
            $this->seedGoals($user);
            $this->seedSnapshots($user);
            $this->seedInsights($user);
        }
    }

    private function seedCategories(User $user): void
    {
        $categories = [
            // Income
            ['name' => 'Salary', 'type' => 'income', 'icon' => '💰', 'color' => '#10B981', 'is_system' => true],
            ['name' => 'Freelance', 'type' => 'income', 'icon' => '💻', 'color' => '#3B82F6', 'is_system' => true],
            ['name' => 'Investment Returns', 'type' => 'income', 'icon' => '📈', 'color' => '#8B5CF6', 'is_system' => true],
            ['name' => 'Gift', 'type' => 'income', 'icon' => '🎁', 'color' => '#EC4899', 'is_system' => true],
            ['name' => 'Other Income', 'type' => 'income', 'icon' => '💵', 'color' => '#6B7280', 'is_system' => true],
            // Expense
            ['name' => 'Food & Dining', 'type' => 'expense', 'icon' => '🍕', 'color' => '#EF4444', 'is_system' => true],
            ['name' => 'Transport', 'type' => 'expense', 'icon' => '🚗', 'color' => '#F59E0B', 'is_system' => true],
            ['name' => 'Shopping', 'type' => 'expense', 'icon' => '🛍️', 'color' => '#EC4899', 'is_system' => true],
            ['name' => 'Bills & Utilities', 'type' => 'expense', 'icon' => '🔌', 'color' => '#6366F1', 'is_system' => true],
            ['name' => 'Rent', 'type' => 'expense', 'icon' => '🏠', 'color' => '#14B8A6', 'is_system' => true],
            ['name' => 'Healthcare', 'type' => 'expense', 'icon' => '🏥', 'color' => '#F97316', 'is_system' => true],
            ['name' => 'Education', 'type' => 'expense', 'icon' => '📚', 'color' => '#0EA5E9', 'is_system' => true],
            ['name' => 'Entertainment', 'type' => 'expense', 'icon' => '🎬', 'color' => '#A855F7', 'is_system' => true],
            ['name' => 'Personal Care', 'type' => 'expense', 'icon' => '✨', 'color' => '#D946EF', 'is_system' => true],
            ['name' => 'Subscriptions', 'type' => 'expense', 'icon' => '📱', 'color' => '#64748B', 'is_system' => true],
            ['name' => 'Other Expense', 'type' => 'expense', 'icon' => '📝', 'color' => '#9CA3AF', 'is_system' => true],
        ];

        foreach ($categories as $cat) {
            Category::firstOrCreate(
                ['name' => $cat['name'], 'is_system' => true],
                array_merge($cat, [
                    'id' => Str::uuid()->toString(),
                    'user_id' => null, // System categories are global
                ])
            );
        }
    }

    private function seedAccounts(User $user): void
    {
        $accounts = [
            [
                'name' => 'Dutch Bangla Bank',
                'type' => 'bank',
                'provider' => 'DBBL',
                'initial_balance' => 125000.00,
                'balance' => 125000.00,
            ],
            [
                'name' => 'Cash Wallet',
                'type' => 'cash',
                'provider' => null,
                'initial_balance' => 5000.00,
                'balance' => 5000.00,
            ],
            [
                'name' => 'bKash',
                'type' => 'wallet',
                'provider' => 'bKash',
                'initial_balance' => 8500.00,
                'balance' => 8500.00,
            ],
            [
                'name' => 'Nagad',
                'type' => 'wallet',
                'provider' => 'Nagad',
                'initial_balance' => 3200.00,
                'balance' => 3200.00,
            ],
        ];

        foreach ($accounts as $acc) {
            Account::firstOrCreate(
                ['user_id' => $user->id, 'name' => $acc['name']],
                array_merge($acc, [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'currency' => 'BDT',
                ])
            );
        }
    }

    private function seedDebts(User $user): void
    {
        $bank = Account::withoutGlobalScopes()->where('user_id', $user->id)->where('name', 'Dutch Bangla Bank')->first();

        $debts = [
            [
                'name' => 'City Bank Visa',
                'type' => 'credit_card',
                'lender_name' => 'City Bank',
                'total_amount' => 100000,
                'current_balance' => 45000,
                'interest_rate' => 18.50,
                'minimum_payment' => 2500,
                'status' => 'active',
            ],
            [
                'name' => 'Car Loan',
                'type' => 'car_loan',
                'lender_name' => 'Eastern Bank',
                'total_amount' => 800000,
                'current_balance' => 620000,
                'interest_rate' => 9.50,
                'minimum_payment' => 18000,
                'due_day' => 10,
                'status' => 'active',
            ],
            [
                'name' => 'Old Phone EMI',
                'type' => 'other',
                'lender_name' => 'Gadget Store',
                'total_amount' => 30000,
                'current_balance' => 0,
                'status' => 'paid_off',
            ],
        ];

        foreach ($debts as $debt) {
            Debt::firstOrCreate(
                ['user_id' => $user->id, 'name' => $debt['name']],
                array_merge($debt, [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'linked_account_id' => $bank?->id,
                ])
            );
        }
    }

    private function seedBudgets(User $user): void
    {
        $month = now()->format('Y-m');
        $targets = [
            ['category' => 'Food & Dining', 'amount' => 15000],
            ['category' => 'Transport', 'amount' => 6000],
            ['category' => 'Shopping', 'amount' => 10000],
        ];

        foreach ($targets as $target) {
            $category = Category::where('is_system', true)->where('name', $target['category'])->first();
            if (! $category) continue;

            Budget::firstOrCreate(
                ['user_id' => $user->id, 'category_id' => $category->id, 'month' => $month],
                [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'amount' => $target['amount'],
                    'notes' => 'Demo monthly target',
                ]
            );
        }
    }

    private function seedSubscriptions(User $user): void
    {
        $bank = Account::withoutGlobalScopes()->where('user_id', $user->id)->where('name', 'Dutch Bangla Bank')->first();
        $categoryId = fn (string $name) => Category::where('is_system', true)->where('name', $name)->first()?->id;

        $subs = [
            [
                'name' => 'Netflix Premium',
                'amount' => 1500,
                'category' => 'Entertainment',
                'frequency' => 'monthly',
                'next_due_date' => now()->addDays(5)->toDateString(),
                'status' => 'active',
                'auto_record' => true,
            ],
            [
                'name' => 'Fiber Internet',
                'amount' => 2000,
                'category' => 'Bills & Utilities',
                'frequency' => 'monthly',
                'next_due_date' => now()->subDay()->toDateString(),
                'status' => 'active',
                'auto_record' => false,
            ],
            [
                'name' => 'House Rent',
                'amount' => 25000,
                'category' => 'Rent',
                'frequency' => 'monthly',
                'next_due_date' => now()->addDays(2)->toDateString(),
                'status' => 'active',
                'auto_record' => false,
            ],
            [
                'name' => 'Antivirus Yearly',
                'amount' => 3600,
                'category' => 'Subscriptions',
                'frequency' => 'yearly',
                'next_due_date' => now()->addMonths(4)->toDateString(),
                'status' => 'paused',
                'auto_record' => false,
            ],
        ];

        foreach ($subs as $sub) {
            Subscription::firstOrCreate(
                ['user_id' => $user->id, 'name' => $sub['name']],
                [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bank?->id,
                    'category_id' => $categoryId($sub['category']),
                    'amount' => $sub['amount'],
                    'frequency' => $sub['frequency'],
                    'next_due_date' => $sub['next_due_date'],
                    'status' => $sub['status'],
                    'auto_record' => $sub['auto_record'],
                    'reminder_days' => 3,
                ]
            );
        }
    }

    private function seedRecurringRules(User $user): void
    {
        $bank = Account::withoutGlobalScopes()->where('user_id', $user->id)->where('name', 'Dutch Bangla Bank')->first();
        if (! $bank) return;

        $rules = [
            [
                'title' => 'Monthly Salary',
                'type' => 'credit',
                'amount' => 85000,
                'frequency' => 'monthly',
                'status' => 'active',
            ],
            [
                'title' => 'House Rent Auto',
                'type' => 'debit',
                'amount' => 25000,
                'frequency' => 'monthly',
                'status' => 'active',
            ],
        ];

        foreach ($rules as $rule) {
            RecurringRule::firstOrCreate(
                ['user_id' => $user->id, 'title' => $rule['title']],
                array_merge($rule, [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bank->id,
                    'start_date' => now()->subMonth()->toDateString(),
                    'next_due_date' => now()->toDateString(),
                ])
            );
        }
    }

    private function seedTransactions(User $user): void
    {
        $accounts = Account::withoutGlobalScopes()->where('user_id', $user->id)->get();
        $categories = Category::where('is_system', true)->get();
        $incomeCategories = $categories->where('type', 'income');
        $expenseCategories = $categories->where('type', 'expense');

        $bankAccount = $accounts->firstWhere('name', 'Dutch Bangla Bank');
        $cashAccount = $accounts->firstWhere('name', 'Cash Wallet');
        $bkashAccount = $accounts->firstWhere('name', 'bKash');

        // Generate 6 months of transactions
        for ($month = 5; $month >= 0; $month--) {
            $date = now()->subMonths($month);

            // Monthly salary (credit)
            Transaction::create([
                'id' => Str::uuid()->toString(),
                'user_id' => $user->id,
                'account_id' => $bankAccount->id,
                'category_id' => $incomeCategories->firstWhere('name', 'Salary')->id,
                'type' => 'credit',
                'amount' => rand(45000, 55000),
                'description' => 'Monthly Salary',
                'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 5)),
            ]);

            // Freelance income (1-2 per month)
            for ($i = 0; $i < rand(1, 2); $i++) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bkashAccount->id,
                    'category_id' => $incomeCategories->firstWhere('name', 'Freelance')->id,
                    'type' => 'credit',
                    'amount' => rand(5000, 15000),
                    'description' => 'Freelance project payment',
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(5, 25)),
                ]);
            }

            // Rent (debit)
            Transaction::create([
                'id' => Str::uuid()->toString(),
                'user_id' => $user->id,
                'account_id' => $bankAccount->id,
                'category_id' => $expenseCategories->firstWhere('name', 'Rent')->id,
                'type' => 'debit',
                'amount' => 12000,
                'description' => 'Monthly Rent',
                'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 3)),
            ]);

            // Bills
            Transaction::create([
                'id' => Str::uuid()->toString(),
                'user_id' => $user->id,
                'account_id' => $bankAccount->id,
                'category_id' => $expenseCategories->firstWhere('name', 'Bills & Utilities')->id,
                'type' => 'debit',
                'amount' => rand(2500, 4500),
                'description' => 'Electricity + Internet + Gas',
                'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(8, 15)),
            ]);

            // Food expenses (8-12 per month)
            for ($i = 0; $i < rand(8, 12); $i++) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => collect([$cashAccount, $bkashAccount])->random()->id,
                    'category_id' => $expenseCategories->firstWhere('name', 'Food & Dining')->id,
                    'type' => 'debit',
                    'amount' => rand(150, 1200),
                    'description' => collect(['Lunch', 'Dinner', 'Groceries', 'Coffee', 'Snacks', 'Restaurant'])->random(),
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 27)),
                ]);
            }

            // Transport (5-8 per month)
            for ($i = 0; $i < rand(5, 8); $i++) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => collect([$cashAccount, $bkashAccount])->random()->id,
                    'category_id' => $expenseCategories->firstWhere('name', 'Transport')->id,
                    'type' => 'debit',
                    'amount' => rand(50, 500),
                    'description' => collect(['Uber', 'Pathao', 'CNG', 'Bus fare', 'Fuel'])->random(),
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 27)),
                ]);
            }

            // Shopping (1-3 per month)
            for ($i = 0; $i < rand(1, 3); $i++) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bankAccount->id,
                    'category_id' => $expenseCategories->firstWhere('name', 'Shopping')->id,
                    'type' => 'debit',
                    'amount' => rand(500, 5000),
                    'description' => collect(['Clothing', 'Electronics', 'Books', 'Home supplies'])->random(),
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 27)),
                ]);
            }

            // Entertainment (1-2 per month)
            for ($i = 0; $i < rand(1, 2); $i++) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => collect([$cashAccount, $bkashAccount])->random()->id,
                    'category_id' => $expenseCategories->firstWhere('name', 'Entertainment')->id,
                    'type' => 'debit',
                    'amount' => rand(200, 2000),
                    'description' => collect(['Movie ticket', 'Netflix', 'Spotify', 'Gaming'])->random(),
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 27)),
                ]);
            }

            // Subscriptions
            Transaction::create([
                'id' => Str::uuid()->toString(),
                'user_id' => $user->id,
                'account_id' => $bankAccount->id,
                'category_id' => $expenseCategories->firstWhere('name', 'Subscriptions')->id,
                'type' => 'debit',
                'amount' => rand(500, 1500),
                'description' => 'Monthly subscriptions',
                'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(1, 5)),
            ]);
        }

        // Recalculate account balances
        foreach ($accounts as $account) {
            $credits = Transaction::withoutGlobalScopes()
                ->where('account_id', $account->id)
                ->where('type', 'credit')
                ->sum('amount');
            $debits = Transaction::withoutGlobalScopes()
                ->where('account_id', $account->id)
                ->where('type', 'debit')
                ->sum('amount');

            $account->update([
                'balance' => $account->initial_balance + $credits - $debits,
            ]);
        }
    }

    private function seedGoals(User $user): void
    {
        $goals = [
            [
                'name' => 'Emergency Fund',
                'description' => 'Build 6 months of expenses as emergency fund',
                'target_amount' => 200000,
                'current_amount' => 85000,
                'target_date' => now()->addMonths(8),
                'priority' => 'high',
            ],
            [
                'name' => 'New Laptop',
                'description' => 'Save for a MacBook Pro',
                'target_amount' => 180000,
                'current_amount' => 45000,
                'target_date' => now()->addMonths(6),
                'priority' => 'medium',
            ],
            [
                'name' => 'Vacation Fund',
                'description' => 'Trip to Cox\'s Bazar with family',
                'target_amount' => 50000,
                'current_amount' => 32000,
                'target_date' => now()->addMonths(3),
                'priority' => 'low',
            ],
            [
                'name' => 'Investment Portfolio',
                'description' => 'Start a diversified investment portfolio',
                'target_amount' => 500000,
                'current_amount' => 125000,
                'target_date' => now()->addYears(2),
                'priority' => 'high',
            ],
            [
                'name' => 'Wedding Fund',
                'description' => 'Save for wedding expenses',
                'target_amount' => 300000,
                'current_amount' => 75000,
                'target_date' => now()->addYear(),
                'priority' => 'medium',
            ],
        ];

        foreach ($goals as $goal) {
            Goal::firstOrCreate(
                ['user_id' => $user->id, 'name' => $goal['name']],
                array_merge($goal, [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'status' => 'active',
                ])
            );
        }
    }

    private function seedSnapshots(User $user): void
    {
        $baseNetWorth = 100000;

        for ($day = 180; $day >= 0; $day--) {
            $date = now()->subDays($day);

            // Simulate gradual growth with some variance
            $growth = (180 - $day) * 250 + rand(-5000, 5000);
            $netWorth = $baseNetWorth + $growth;
            $income = rand(40000, 65000);
            $expense = rand(25000, 45000);

            Snapshot::firstOrCreate(
                [
                    'user_id' => $user->id,
                    'snapshot_date' => $date->toDateString(),
                    'period_type' => 'daily',
                ],
                [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'total_net_worth' => $netWorth,
                    'total_income' => $income,
                    'total_expense' => $expense,
                    'total_balance' => $netWorth,
                    'total_accounts' => 4,
                    'total_transactions' => 180 - $day,
                ]
            );
        }
    }

    private function seedInsights(User $user): void
    {
        $insights = [
            [
                'type' => 'high_spending',
                'title' => 'High spending on Food & Dining',
                'description' => 'You\'ve spent 35.2% of your monthly expenses on Food & Dining (৳12,450). Consider setting a budget.',
                'severity' => 'warning',
                'data' => ['category' => 'Food & Dining', 'percentage' => 35.2, 'amount' => 12450],
            ],
            [
                'type' => 'goal_at_risk',
                'title' => 'Goal "New Laptop" is behind schedule',
                'description' => 'You\'re at 25% progress with 6 months remaining. Consider increasing monthly savings by ৳5,000.',
                'severity' => 'warning',
                'data' => ['goal' => 'New Laptop', 'progress' => 25],
                'is_actionable' => true,
                'action_url' => '/goals',
            ],
            [
                'type' => 'info',
                'title' => 'Net worth increased this month! 🎉',
                'description' => 'Your net worth grew by ৳8,500 this month. Keep up the great work!',
                'severity' => 'info',
                'data' => ['growth' => 8500],
            ],
        ];

        foreach ($insights as $insight) {
            Insight::firstOrCreate(
                ['user_id' => $user->id, 'type' => $insight['type'], 'title' => $insight['title']],
                array_merge($insight, [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'expires_at' => now()->addDays(7),
                ])
            );
        }
    }
}
