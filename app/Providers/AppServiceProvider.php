<?php

namespace App\Providers;

use App\Modules\Account\Models\Account;
use App\Modules\Account\Policies\AccountPolicy;
use App\Modules\Budget\Models\Budget;
use App\Modules\Budget\Policies\BudgetPolicy;
use App\Modules\Contact\Models\Contact;
use App\Modules\Contact\Policies\ContactPolicy;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Policies\DebtPolicy;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Policies\GoalPolicy;
use App\Modules\Insight\Models\Insight;
use App\Modules\Insight\Policies\InsightPolicy;
use App\Modules\Lending\Models\Lending;
use App\Modules\Lending\Policies\LendingPolicy;
use App\Modules\Notification\Listeners\SeedReminderRules;
use App\Modules\Notification\Models\ReminderRule;
use App\Modules\Notification\Policies\ReminderRulePolicy;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Policies\RecurringTransactionPolicy;
use App\Modules\Transaction\Events\TransactionCreated;
use App\Modules\Transaction\Events\TransactionDeleted;
use App\Modules\Transaction\Events\TransactionUpdated;
use App\Modules\Transaction\Listeners\TriggerInsightCheck;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Policies\CategoryPolicy;
use App\Modules\Transaction\Policies\TransactionPolicy;
use Illuminate\Auth\Events\Registered;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        Gate::policy(Account::class, AccountPolicy::class);
        Gate::policy(Transaction::class, TransactionPolicy::class);
        Gate::policy(Goal::class, GoalPolicy::class);
        Gate::policy(Budget::class, BudgetPolicy::class);
        Gate::policy(Debt::class, DebtPolicy::class);
        Gate::policy(Lending::class, LendingPolicy::class);
        Gate::policy(Contact::class, ContactPolicy::class);
        Gate::policy(RecurringTransaction::class, RecurringTransactionPolicy::class);
        Gate::policy(Insight::class, InsightPolicy::class);
        Gate::policy(Category::class, CategoryPolicy::class);
        Gate::policy(ReminderRule::class, ReminderRulePolicy::class);

        Event::listen(
            [
                TransactionCreated::class,
                TransactionUpdated::class,
                TransactionDeleted::class,
            ],
            TriggerInsightCheck::class
        );

        Event::listen(Registered::class, SeedReminderRules::class);

        RateLimiter::for('api', function (Request $request) {
            return $request->user()
                ? Limit::perMinute(60)->by($request->user()->id)
                : Limit::perMinute(30)->by($request->ip());
        });

        RateLimiter::for('api.auth', function (Request $request) {
            $email = (string) $request->input('email', '');

            return Limit::perMinute(5)->by($email.$request->ip());
        });

        RateLimiter::for('api.mutations', function (Request $request) {
            return Limit::perMinute(30)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('api.heavy', function (Request $request) {
            return Limit::perMinute(15)->by($request->user()?->id ?: $request->ip());
        });
    }
}
