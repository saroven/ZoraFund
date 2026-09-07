<?php

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Budget\Models\Budget;
use App\Modules\Debt\Models\Debt;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Models\Category;
use App\Modules\Goal\Models\Goal;
use App\Modules\Snapshot\Models\Snapshot;
use App\Modules\Insight\Models\Insight;
use App\Modules\Investment\Models\BrokerageAccount;
use App\Modules\Investment\Models\CorporateAction;
use App\Modules\Investment\Models\FixedIncome;
use App\Modules\Investment\Models\HoldingLot;
use App\Modules\Investment\Models\IncomePayout;
use App\Modules\Investment\Models\Instrument;
use App\Modules\Investment\Models\IpoApplication;
use App\Modules\Investment\Models\MarketConfig;
use App\Modules\Investment\Models\PriceSnapshot;
use App\Modules\Investment\Models\TradeExecution;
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
                'plan' => 'pro',
                'features' => ['investments' => true],
                'email_verified_at' => now(),
            ],
            [
                'name' => 'Demo User',
                'email' => 'demo@pwms.test',
                'password' => bcrypt('password'),
                'currency' => 'BDT',
                'timezone' => 'Asia/Dhaka',
                'plan' => 'pro',
                'features' => ['investments' => true],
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
            $this->seedRecurringTransactions($user);
            $this->seedTransactions($user);
            $this->seedInvestments($user);
            $this->seedGoals($user);
            $this->seedSnapshots($user);
            $this->seedInsights($user);
        }
    }

    private function seedCategories(User $user): void
    {
        $categories = [
            // Income
            ['name' => 'Salary', 'type' => 'income', 'color' => '#10B981', 'is_system' => true],
            ['name' => 'Freelance', 'type' => 'income', 'color' => '#3B82F6', 'is_system' => true],
            ['name' => 'Investment Returns', 'type' => 'income', 'color' => '#8B5CF6', 'is_system' => true],
            ['name' => 'Gift', 'type' => 'income', 'color' => '#EC4899', 'is_system' => true],
            ['name' => 'Other Income', 'type' => 'income', 'color' => '#6B7280', 'is_system' => true],
            // Expense
            ['name' => 'Food & Dining', 'type' => 'expense', 'color' => '#EF4444', 'is_system' => true],
            ['name' => 'Transport', 'type' => 'expense', 'color' => '#F59E0B', 'is_system' => true],
            ['name' => 'Shopping', 'type' => 'expense', 'color' => '#EC4899', 'is_system' => true],
            ['name' => 'Bills & Utilities', 'type' => 'expense', 'color' => '#6366F1', 'is_system' => true],
            ['name' => 'Rent', 'type' => 'expense', 'color' => '#14B8A6', 'is_system' => true],
            ['name' => 'Healthcare', 'type' => 'expense', 'color' => '#F97316', 'is_system' => true],
            ['name' => 'Education', 'type' => 'expense', 'color' => '#0EA5E9', 'is_system' => true],
            ['name' => 'Entertainment', 'type' => 'expense', 'color' => '#A855F7', 'is_system' => true],
            ['name' => 'Personal Care', 'type' => 'expense', 'color' => '#D946EF', 'is_system' => true],
            ['name' => 'Subscriptions', 'type' => 'expense', 'color' => '#64748B', 'is_system' => true],
            ['name' => 'Other Expense', 'type' => 'expense', 'color' => '#9CA3AF', 'is_system' => true],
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

        // Custom user categories specific to this user
        $userCategories = [
            ['name' => 'Side Hustle', 'type' => 'income', 'color' => '#059669'],
            ['name' => 'Gym & Fitness', 'type' => 'expense', 'color' => '#0284C7'],
            ['name' => 'Hobbies & Tech', 'type' => 'expense', 'color' => '#7C3AED'],
        ];

        foreach ($userCategories as $catData) {
            $cat = Category::withoutGlobalScopes()
                ->where('user_id', $user->id)
                ->where('name', $catData['name'])
                ->first();

            if (! $cat) {
                $cat = new Category([
                    'name' => $catData['name'],
                    'type' => $catData['type'],
                    'color' => $catData['color'],
                    'is_system' => false,
                ]);
                $cat->id = Str::uuid()->toString();
                $cat->user_id = $user->id;
                $cat->save();
            }
        }
    }

    private function seedAccounts(User $user): void
    {
        $accounts = [
            [
                'name' => 'Dutch Bangla Bank',
                'type' => 'bank',
                'provider' => 'DBBL',
                'initial_balance' => 175000.00,
                'balance' => 175000.00,
            ],
            [
                'name' => 'BRAC Bank Savings',
                'type' => 'bank',
                'provider' => 'BRAC',
                'initial_balance' => 120000.00,
                'balance' => 120000.00,
            ],
            [
                'name' => 'Cash Wallet',
                'type' => 'cash',
                'provider' => null,
                'initial_balance' => 8000.00,
                'balance' => 8000.00,
            ],
            [
                'name' => 'bKash',
                'type' => 'wallet',
                'provider' => 'bKash',
                'initial_balance' => 14500.00,
                'balance' => 14500.00,
            ],
            [
                'name' => 'Nagad',
                'type' => 'wallet',
                'provider' => 'Nagad',
                'initial_balance' => 5200.00,
                'balance' => 5200.00,
            ],
        ];

        foreach ($accounts as $acc) {
            $existing = Account::withoutGlobalScopes()
                ->where('user_id', $user->id)
                ->where('name', $acc['name'])
                ->first();

            if ($existing) {
                $existing->update([
                    'initial_balance' => $acc['initial_balance'],
                    'balance' => $acc['balance'],
                ]);
            } else {
                Account::create(array_merge($acc, [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'currency' => 'BDT',
                ]));
            }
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
                'current_balance' => 32000,
                'interest_rate' => 18.50,
                'minimum_payment' => 2500,
                'status' => 'active',
            ],
            [
                'name' => 'Car Loan',
                'type' => 'car_loan',
                'lender_name' => 'Eastern Bank',
                'total_amount' => 800000,
                'current_balance' => 125000,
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
            $existing = Debt::withoutGlobalScopes()
                ->where('user_id', $user->id)
                ->where('name', $debt['name'])
                ->first();

            if ($existing) {
                $existing->update($debt);
            } else {
                Debt::create(array_merge($debt, [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'linked_account_id' => $bank?->id,
                ]));
            }
        }
    }

    private function seedBudgets(User $user): void
    {
        $month = now()->format('Y-m');
        $targets = [
            ['category' => 'Food & Dining', 'amount' => 15000],
            ['category' => 'Transport', 'amount' => 6000],
            ['category' => 'Shopping', 'amount' => 10000],
            ['category' => 'Bills & Utilities', 'amount' => 6000],
            ['category' => 'Healthcare', 'amount' => 4000],
            ['category' => 'Entertainment', 'amount' => 3500],
            ['category' => 'Personal Care', 'amount' => 2500],
            ['category' => 'Gym & Fitness', 'amount' => 2000],
            ['category' => 'Hobbies & Tech', 'amount' => 3000],
        ];

        foreach ($targets as $target) {
            $category = Category::userCategories($user->id)->where('name', $target['category'])->first();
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

    private function seedRecurringTransactions(User $user): void
    {
        $bank = Account::withoutGlobalScopes()->where('user_id', $user->id)->where('name', 'Dutch Bangla Bank')->first();
        $savings = Account::withoutGlobalScopes()->where('user_id', $user->id)->where('type', 'savings')->first()
            ?? Account::withoutGlobalScopes()->where('user_id', $user->id)->where('id', '!=', $bank?->id)->first();
        $categoryId = fn (string $name) => Category::where('is_system', true)->where('name', $name)->first()?->id;

        $items = [
            [
                'name' => 'Monthly Tech Salary',
                'type' => 'income',
                'amount' => 85000,
                'category' => 'Salary',
                'frequency' => 'monthly',
                'next_due_date' => now()->addDays(20)->toDateString(),
                'status' => 'active',
                'auto_record' => true,
                'account_id' => $bank?->id,
                'to_account_id' => null,
                'total_cycles' => null,
                'cycles_completed' => 0,
            ],
            [
                'name' => 'Monthly DPS / Savings Deposit',
                'type' => 'transfer',
                'amount' => 10000,
                'category' => null,
                'frequency' => 'monthly',
                'next_due_date' => now()->addDays(8)->toDateString(),
                'status' => 'active',
                'auto_record' => false,
                'account_id' => $bank?->id,
                'to_account_id' => $savings?->id,
                'total_cycles' => 24,
                'cycles_completed' => 5,
            ],
            [
                'name' => 'House Rent',
                'type' => 'expense',
                'amount' => 25000,
                'category' => 'Rent',
                'frequency' => 'monthly',
                'next_due_date' => now()->addDays(2)->toDateString(),
                'status' => 'active',
                'auto_record' => false,
                'account_id' => $bank?->id,
                'to_account_id' => null,
                'total_cycles' => null,
                'cycles_completed' => 0,
            ],
            [
                'name' => 'Fiber Internet',
                'type' => 'expense',
                'amount' => 2000,
                'category' => 'Bills & Utilities',
                'frequency' => 'monthly',
                'next_due_date' => now()->subDay()->toDateString(),
                'status' => 'active',
                'auto_record' => false,
                'account_id' => $bank?->id,
                'to_account_id' => null,
                'total_cycles' => null,
                'cycles_completed' => 0,
            ],
            [
                'name' => 'Netflix Premium',
                'type' => 'expense',
                'amount' => 1500,
                'category' => 'Entertainment',
                'frequency' => 'monthly',
                'next_due_date' => now()->addDays(5)->toDateString(),
                'status' => 'active',
                'auto_record' => true,
                'account_id' => $bank?->id,
                'to_account_id' => null,
                'total_cycles' => null,
                'cycles_completed' => 0,
            ],
            [
                'name' => 'Antivirus Yearly',
                'type' => 'expense',
                'amount' => 3600,
                'category' => 'Subscriptions',
                'frequency' => 'yearly',
                'next_due_date' => now()->addMonths(4)->toDateString(),
                'status' => 'paused',
                'auto_record' => false,
                'account_id' => $bank?->id,
                'to_account_id' => null,
                'total_cycles' => null,
                'cycles_completed' => 0,
            ],
        ];

        foreach ($items as $item) {
            RecurringTransaction::firstOrCreate(
                ['user_id' => $user->id, 'name' => $item['name']],
                [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'type' => $item['type'],
                    'account_id' => $item['account_id'],
                    'to_account_id' => $item['to_account_id'],
                    'category_id' => $item['category'] ? $categoryId($item['category']) : null,
                    'amount' => $item['amount'],
                    'frequency' => $item['frequency'],
                    'next_due_date' => $item['next_due_date'],
                    'status' => $item['status'],
                    'auto_record' => $item['auto_record'],
                    'total_cycles' => $item['total_cycles'],
                    'cycles_completed' => $item['cycles_completed'],
                    'reminder_days' => 3,
                ]
            );
        }
    }

    private function seedTransactions(User $user): void
    {
        $accounts = Account::withoutGlobalScopes()->where('user_id', $user->id)->get();
        $categories = Category::userCategories($user->id)->get();
        $incomeCategories = $categories->where('type', 'income');
        $expenseCategories = $categories->where('type', 'expense');

        $bankAccount = $accounts->firstWhere('name', 'Dutch Bangla Bank');
        $cashAccount = $accounts->firstWhere('name', 'Cash Wallet');
        $bkashAccount = $accounts->firstWhere('name', 'bKash');

        $catId = fn ($collection, string $name) => $collection->firstWhere('name', $name)?->id;

        // Reset transactions for this user so re-seeding is clean and idempotent
        Transaction::withoutGlobalScopes()->where('user_id', $user->id)->forceDelete();

        // Generate 6 months of transactions
        for ($month = 5; $month >= 0; $month--) {
            $date = now()->subMonths($month);

            // Monthly salary (credit)
            if ($catId($incomeCategories, 'Salary')) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bankAccount->id,
                    'category_id' => $catId($incomeCategories, 'Salary'),
                    'type' => 'credit',
                    'amount' => rand(45000, 55000),
                    'description' => 'Monthly Salary',
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 5)),
                ]);
            }

            // Freelance income (1-2 per month)
            if ($catId($incomeCategories, 'Freelance')) {
                for ($i = 0; $i < rand(1, 2); $i++) {
                    Transaction::create([
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => $bkashAccount->id,
                        'category_id' => $catId($incomeCategories, 'Freelance'),
                        'type' => 'credit',
                        'amount' => rand(5000, 15000),
                        'description' => 'Freelance project payment',
                        'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(5, 25)),
                    ]);
                }
            }

            // Investment Returns (quarterly / bi-monthly)
            if ($catId($incomeCategories, 'Investment Returns') && ($month % 2 === 0)) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bankAccount->id,
                    'category_id' => $catId($incomeCategories, 'Investment Returns'),
                    'type' => 'credit',
                    'amount' => rand(3000, 7500),
                    'description' => 'Stock Dividend / Portfolio Return',
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(10, 20)),
                ]);
            }

            // Gift income (occasional)
            if ($catId($incomeCategories, 'Gift') && in_array($month, [1, 4])) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => collect([$cashAccount, $bkashAccount])->random()->id,
                    'category_id' => $catId($incomeCategories, 'Gift'),
                    'type' => 'credit',
                    'amount' => rand(1500, 5000),
                    'description' => collect(['Birthday Gift', 'Eid Bonus / Gift', 'Family Gift'])->random(),
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(5, 25)),
                ]);
            }

            // Other income
            if ($catId($incomeCategories, 'Other Income') && rand(0, 1) === 1) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bkashAccount->id,
                    'category_id' => $catId($incomeCategories, 'Other Income'),
                    'type' => 'credit',
                    'amount' => rand(500, 2000),
                    'description' => collect(['Cashback Reward', 'Tax Refund', 'Sale of Old Items'])->random(),
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(8, 26)),
                ]);
            }

            // Side Hustle (user custom category)
            if ($catId($incomeCategories, 'Side Hustle') && rand(0, 1) === 1) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bkashAccount->id,
                    'category_id' => $catId($incomeCategories, 'Side Hustle'),
                    'type' => 'credit',
                    'amount' => rand(4000, 9000),
                    'description' => 'Weekend Consulting / Side Hustle',
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(12, 24)),
                ]);
            }

            // Rent (debit)
            if ($catId($expenseCategories, 'Rent')) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bankAccount->id,
                    'category_id' => $catId($expenseCategories, 'Rent'),
                    'type' => 'debit',
                    'amount' => 12000,
                    'description' => 'Monthly Rent',
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 3)),
                ]);
            }

            // Bills & Utilities
            if ($catId($expenseCategories, 'Bills & Utilities')) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bankAccount->id,
                    'category_id' => $catId($expenseCategories, 'Bills & Utilities'),
                    'type' => 'debit',
                    'amount' => rand(2500, 4500),
                    'description' => 'Electricity + Internet + Gas',
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(8, 15)),
                ]);
            }

            // Food expenses (8-12 per month)
            if ($catId($expenseCategories, 'Food & Dining')) {
                for ($i = 0; $i < rand(8, 12); $i++) {
                    Transaction::create([
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => collect([$cashAccount, $bkashAccount])->random()->id,
                        'category_id' => $catId($expenseCategories, 'Food & Dining'),
                        'type' => 'debit',
                        'amount' => rand(150, 1200),
                        'description' => collect(['Lunch', 'Dinner', 'Groceries', 'Coffee', 'Snacks', 'Restaurant'])->random(),
                        'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 27)),
                    ]);
                }
            }

            // Transport (5-8 per month)
            if ($catId($expenseCategories, 'Transport')) {
                for ($i = 0; $i < rand(5, 8); $i++) {
                    Transaction::create([
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => collect([$cashAccount, $bkashAccount])->random()->id,
                        'category_id' => $catId($expenseCategories, 'Transport'),
                        'type' => 'debit',
                        'amount' => rand(50, 500),
                        'description' => collect(['Uber', 'Pathao', 'CNG', 'Bus fare', 'Fuel'])->random(),
                        'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 27)),
                    ]);
                }
            }

            // Shopping (1-3 per month)
            if ($catId($expenseCategories, 'Shopping')) {
                for ($i = 0; $i < rand(1, 3); $i++) {
                    Transaction::create([
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => $bankAccount->id,
                        'category_id' => $catId($expenseCategories, 'Shopping'),
                        'type' => 'debit',
                        'amount' => rand(500, 5000),
                        'description' => collect(['Clothing', 'Electronics', 'Books', 'Home supplies'])->random(),
                        'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 27)),
                    ]);
                }
            }

            // Healthcare (1-2 per month)
            if ($catId($expenseCategories, 'Healthcare')) {
                for ($i = 0; $i < rand(1, 2); $i++) {
                    Transaction::create([
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => collect([$cashAccount, $bkashAccount, $bankAccount])->random()->id,
                        'category_id' => $catId($expenseCategories, 'Healthcare'),
                        'type' => 'debit',
                        'amount' => rand(350, 2500),
                        'description' => collect(['Pharmacy - Prescriptions', 'Doctor Consultation', 'Dental Checkup', 'Diagnostic Lab Test'])->random(),
                        'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(2, 26)),
                    ]);
                }
            }

            // Education (1 per month)
            if ($catId($expenseCategories, 'Education')) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => collect([$bkashAccount, $bankAccount])->random()->id,
                    'category_id' => $catId($expenseCategories, 'Education'),
                    'type' => 'debit',
                    'amount' => rand(800, 3500),
                    'description' => collect(['Udemy Course', 'Technical Books', 'Professional Certification', 'Online Workshop'])->random(),
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(3, 25)),
                ]);
            }

            // Entertainment (1-2 per month)
            if ($catId($expenseCategories, 'Entertainment')) {
                for ($i = 0; $i < rand(1, 2); $i++) {
                    Transaction::create([
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => collect([$cashAccount, $bkashAccount])->random()->id,
                        'category_id' => $catId($expenseCategories, 'Entertainment'),
                        'type' => 'debit',
                        'amount' => rand(200, 2000),
                        'description' => collect(['Movie ticket', 'Netflix', 'Spotify', 'Gaming'])->random(),
                        'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(0, 27)),
                    ]);
                }
            }

            // Personal Care (1-2 per month)
            if ($catId($expenseCategories, 'Personal Care')) {
                for ($i = 0; $i < rand(1, 2); $i++) {
                    Transaction::create([
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => collect([$cashAccount, $bkashAccount])->random()->id,
                        'category_id' => $catId($expenseCategories, 'Personal Care'),
                        'type' => 'debit',
                        'amount' => rand(300, 1200),
                        'description' => collect(['Haircut & Styling', 'Personal Grooming', 'Skincare Products'])->random(),
                        'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(4, 26)),
                    ]);
                }
            }

            // Subscriptions
            if ($catId($expenseCategories, 'Subscriptions')) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $bankAccount->id,
                    'category_id' => $catId($expenseCategories, 'Subscriptions'),
                    'type' => 'debit',
                    'amount' => rand(500, 1500),
                    'description' => 'Monthly subscriptions',
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(1, 5)),
                ]);
            }

            // Other Expense
            if ($catId($expenseCategories, 'Other Expense')) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => collect([$cashAccount, $bkashAccount])->random()->id,
                    'category_id' => $catId($expenseCategories, 'Other Expense'),
                    'type' => 'debit',
                    'amount' => rand(250, 1500),
                    'description' => collect(['Home Appliance Repair', 'Postal Courier Service', 'Donation / Charity', 'Hardware supplies'])->random(),
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(5, 27)),
                ]);
            }

            // Gym & Fitness (user custom category)
            if ($catId($expenseCategories, 'Gym & Fitness')) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => collect([$bkashAccount, $bankAccount])->random()->id,
                    'category_id' => $catId($expenseCategories, 'Gym & Fitness'),
                    'type' => 'debit',
                    'amount' => 2000,
                    'description' => 'Monthly Gym Membership',
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(1, 7)),
                ]);
            }

            // Hobbies & Tech (user custom category)
            if ($catId($expenseCategories, 'Hobbies & Tech')) {
                Transaction::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => collect([$bkashAccount, $bankAccount])->random()->id,
                    'category_id' => $catId($expenseCategories, 'Hobbies & Tech'),
                    'type' => 'debit',
                    'amount' => rand(1200, 3500),
                    'description' => collect(['Mechanical Keyboard Accessories', 'Cloud Server Hosting', 'Audio Headphones', 'Electronics Kit'])->random(),
                    'transaction_date' => $date->copy()->startOfMonth()->addDays(rand(10, 26)),
                ]);
            }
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
            $dateStr = $date->toDateString();

            // Simulate gradual growth with some variance
            $growth = (180 - $day) * 250 + rand(-5000, 5000);
            $netWorth = $baseNetWorth + $growth;
            $income = rand(40000, 65000);
            $expense = rand(25000, 45000);

            $existing = Snapshot::withoutGlobalScopes()
                ->where('user_id', $user->id)
                ->where('period_type', 'daily')
                ->whereDate('snapshot_date', $dateStr)
                ->first();

            if (! $existing) {
                Snapshot::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'snapshot_date' => $dateStr,
                    'period_type' => 'daily',
                    'total_net_worth' => $netWorth,
                    'total_income' => $income,
                    'total_expense' => $expense,
                    'total_balance' => $netWorth,
                    'total_accounts' => 4,
                    'total_transactions' => 180 - $day,
                ]);
            }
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
                'title' => 'Net worth increased this month!',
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

    private function seedInvestments(User $user): void
    {
        // 1. Statutory Market Config
        MarketConfig::forUser($user->id);

        // 2. Brokerage Identity
        $brokerage = BrokerageAccount::firstOrCreate(
            ['user_id' => $user->id, 'client_code' => 'CBC-84920'],
            [
                'id' => Str::uuid()->toString(),
                'user_id' => $user->id,
                'label' => 'City Bank Capital BO',
                'broker_name' => 'City Bank Capital Resources Ltd.',
                'client_code' => 'CBC-84920',
                'bo_id' => '1203000084920193',
                'fee_rate' => 0.004,
                'type' => 'regular',
                'is_active' => true,
            ]
        );

        $liquidAccount = Account::withoutGlobalScopes()
            ->where('user_id', $user->id)
            ->whereIn('type', ['bank', 'wallet', 'cash'])
            ->first();

        $incomeCategory = Category::where('is_system', true)->where('name', 'Investment Returns')->first();
        $expenseCategory = Category::where('is_system', true)->where('name', 'Other Expense')->first();

        // 3. Instruments & Price Snapshots
        $instrumentsData = [
            [
                'symbol' => 'GP', 'exchange' => 'DSE', 'category' => 'A', 'sector' => 'Telecommunication',
                'name' => 'Grameenphone Ltd.', 'close' => 265.50, 'qty' => 500, 'cost' => 250.00, 'days_ago' => 60,
            ],
            [
                'symbol' => 'SQURPHARMA', 'exchange' => 'DSE', 'category' => 'A', 'sector' => 'Pharmaceuticals',
                'name' => 'Square Pharmaceuticals PLC', 'close' => 224.80, 'qty' => 800, 'cost' => 210.00, 'days_ago' => 45,
            ],
            [
                'symbol' => 'BATBC', 'exchange' => 'DSE', 'category' => 'A', 'sector' => 'Food & Allied',
                'name' => 'British American Tobacco Bangladesh', 'close' => 385.20, 'qty' => 300, 'cost' => 410.00, 'days_ago' => 30,
            ],
            [
                'symbol' => 'LHBL', 'exchange' => 'DSE', 'category' => 'A', 'sector' => 'Cement',
                'name' => 'LafargeHolcim Bangladesh Ltd.', 'close' => 64.30, 'qty' => 1500, 'cost' => 58.00, 'days_ago' => 20,
            ],
            [
                'symbol' => 'BSRMSTEEL', 'exchange' => 'DSE', 'category' => 'B', 'sector' => 'Engineering',
                'name' => 'BSRM Steels Ltd.', 'close' => 58.90, 'qty' => 1000, 'cost' => 56.50, 'days_ago' => 10,
            ],
            [
                'symbol' => 'ZEALBANGLA', 'exchange' => 'DSE', 'category' => 'Z', 'sector' => 'Food & Allied',
                'name' => 'Zeal Bangla Sugar Mills Ltd.', 'close' => 12.40, 'qty' => 500, 'cost' => 15.00, 'days_ago' => 15,
            ],
        ];

        $gpInstrument = null;
        $lhblInstrument = null;

        foreach ($instrumentsData as $data) {
            $instrument = Instrument::firstOrCreate(
                ['user_id' => $user->id, 'symbol' => $data['symbol'], 'exchange' => $data['exchange']],
                [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'category' => $data['category'],
                    'sector' => $data['sector'],
                    'name' => $data['name'],
                ]
            );

            if ($data['symbol'] === 'GP') $gpInstrument = $instrument;
            if ($data['symbol'] === 'LHBL') $lhblInstrument = $instrument;

            if (! PriceSnapshot::withoutGlobalScopes()->where('user_id', $user->id)->where('instrument_id', $instrument->id)->whereDate('price_date', now()->toDateString())->exists()) {
                PriceSnapshot::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'instrument_id' => $instrument->id,
                    'price_date' => now()->format('Y-m-d'),
                    'close' => $data['close'],
                ]);
            }

            // Seed open holding lot
            $tradeDate = now()->subDays($data['days_ago'])->toDateString();

            $lot = HoldingLot::firstOrCreate(
                [
                    'user_id' => $user->id,
                    'brokerage_account_id' => $brokerage->id,
                    'instrument_id' => $instrument->id,
                    'trade_date' => $tradeDate,
                ],
                [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'brokerage_account_id' => $brokerage->id,
                    'instrument_id' => $instrument->id,
                    'qty' => $data['qty'],
                    'unit_cost' => $data['cost'],
                    'trade_date' => $tradeDate,
                    'status' => 'open',
                ]
            );

            // Seed Trade Execution
            $turnover = $data['qty'] * $data['cost'];
            $brokerageFee = $turnover * 0.004;
            $aitFee = $turnover * 0.0005;
            $lagaFee = $turnover * 0.00025;
            $netAmount = $turnover + $brokerageFee + $aitFee + $lagaFee;

            TradeExecution::firstOrCreate(
                [
                    'user_id' => $user->id,
                    'reference' => 'DEMO-BUY-' . $data['symbol'],
                ],
                [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'brokerage_account_id' => $brokerage->id,
                    'instrument_id' => $instrument->id,
                    'holding_lot_id' => $lot->id,
                    'account_id' => $liquidAccount?->id,
                    'side' => 'BUY',
                    'trade_kind' => 'regular',
                    'qty' => $data['qty'],
                    'price' => $data['cost'],
                    'brokerage' => $brokerageFee,
                    'ait' => $aitFee,
                    'laga' => $lagaFee,
                    'net_amount' => $netAmount,
                    'executed_at' => $tradeDate,
                    'reference' => 'DEMO-BUY-' . $data['symbol'],
                    'notes' => 'Demo portfolio initial allocation',
                ]
            );

            // Post General Ledger transaction for trade purchase
            if ($liquidAccount) {
                Transaction::firstOrCreate(
                    ['user_id' => $user->id, 'reference' => 'DEMO-BUY-' . $data['symbol']],
                    [
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => $liquidAccount->id,
                        'category_id' => $expenseCategory?->id,
                        'type' => 'debit',
                        'amount' => $netAmount,
                        'description' => "Buy {$data['symbol']} {$data['qty']}@{$data['cost']}",
                        'transaction_date' => $tradeDate,
                        'reference' => 'DEMO-BUY-' . $data['symbol'],
                    ]
                );
            }
        }

        // 4. Term Deposits / Fixed Income
        $fixedItems = [
            [
                'bank' => 'Eastern Bank', 'kind' => 'FDR', 'principal' => 200000.00, 'rate' => 9.50,
                'start_date' => now()->subDays(90)->toDateString(),
                'maturity_date' => now()->addDays(275)->toDateString(),
                'status' => 'open',
            ],
            [
                'bank' => 'BRAC Bank', 'kind' => 'DPS', 'principal' => 60000.00, 'rate' => 8.50,
                'start_date' => now()->subDays(180)->toDateString(),
                'maturity_date' => now()->addDays(185)->toDateString(),
                'status' => 'open',
            ],
            [
                'bank' => 'Standard Chartered', 'kind' => 'FDR', 'principal' => 100000.00, 'rate' => 7.50,
                'start_date' => now()->subDays(365)->toDateString(),
                'maturity_date' => now()->subDays(5)->toDateString(),
                'status' => 'matured',
            ],
        ];

        foreach ($fixedItems as $item) {
            FixedIncome::firstOrCreate(
                [
                    'user_id' => $user->id,
                    'bank' => $item['bank'],
                    'kind' => $item['kind'],
                    'start_date' => $item['start_date'],
                ],
                array_merge($item, [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'account_id' => $liquidAccount?->id,
                ])
            );

            // Post General Ledger transaction for open deposits
            if ($liquidAccount && $item['status'] === 'open') {
                $ref = 'DEMO-FDR-' . Str::slug($item['bank']);
                Transaction::firstOrCreate(
                    ['user_id' => $user->id, 'reference' => $ref],
                    [
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => $liquidAccount->id,
                        'category_id' => $expenseCategory?->id,
                        'type' => 'debit',
                        'amount' => $item['principal'],
                        'description' => "Deposit {$item['bank']} {$item['kind']}",
                        'transaction_date' => $item['start_date'],
                        'reference' => $ref,
                    ]
                );
            }
        }

        // 5. Corporate Action & Dividend Income
        if ($gpInstrument) {
            $action = CorporateAction::firstOrCreate(
                ['user_id' => $user->id, 'instrument_id' => $gpInstrument->id, 'type' => 'cash_dividend'],
                [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'instrument_id' => $gpInstrument->id,
                    'type' => 'cash_dividend',
                    'cash_per_share' => 12.50,
                    'record_date' => now()->subDays(15)->toDateString(),
                    'status' => 'applied',
                ]
            );

            IncomePayout::firstOrCreate(
                ['user_id' => $user->id, 'corporate_action_id' => $action->id],
                [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'corporate_action_id' => $action->id,
                    'account_id' => $liquidAccount?->id,
                    'gross' => 6250.00,
                    'tds' => 625.00,
                    'net' => 5625.00,
                ]
            );

            // Post General Ledger transaction for dividend income payout
            if ($liquidAccount) {
                Transaction::firstOrCreate(
                    ['user_id' => $user->id, 'reference' => 'DEMO-DIV-GP'],
                    [
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => $liquidAccount->id,
                        'category_id' => $incomeCategory?->id,
                        'type' => 'credit',
                        'amount' => 5625.00,
                        'description' => 'Cash Dividend GP (Gross ৳6,250 - TDS ৳625)',
                        'transaction_date' => now()->subDays(15)->toDateString(),
                        'reference' => 'DEMO-DIV-GP',
                    ]
                );
            }
        }

        // 6. IPO Application
        if ($lhblInstrument) {
            IpoApplication::firstOrCreate(
                ['user_id' => $user->id, 'instrument_id' => $lhblInstrument->id],
                [
                    'id' => Str::uuid()->toString(),
                    'user_id' => $user->id,
                    'instrument_id' => $lhblInstrument->id,
                    'brokerage_account_id' => $brokerage->id,
                    'amount_blocked' => 10000.00,
                    'status' => 'applied',
                ]
            );

            // Post General Ledger transaction for IPO blocked funds
            if ($liquidAccount) {
                Transaction::firstOrCreate(
                    ['user_id' => $user->id, 'reference' => 'DEMO-IPO-LHBL'],
                    [
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                        'account_id' => $liquidAccount->id,
                        'category_id' => $expenseCategory?->id,
                        'type' => 'debit',
                        'amount' => 10000.00,
                        'description' => 'IPO Application LHBL (Amount Blocked)',
                        'transaction_date' => now()->subDays(5)->toDateString(),
                        'reference' => 'DEMO-IPO-LHBL',
                    ]
                );
            }
        }

        // 7. Recalculate Liquid Account Balance to reflect General Ledger state
        if ($liquidAccount) {
            $credits = (float) Transaction::where('account_id', $liquidAccount->id)->where('type', 'credit')->sum('amount');
            $debits = (float) Transaction::where('account_id', $liquidAccount->id)->where('type', 'debit')->sum('amount');

            $liquidAccount->update([
                'balance' => $liquidAccount->initial_balance + $credits - $debits,
            ]);
        }
    }
}
