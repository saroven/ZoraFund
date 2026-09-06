<?php

namespace App\Providers;

use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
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

        Gate::policy(\App\Modules\Account\Models\Account::class, \App\Modules\Account\Policies\AccountPolicy::class);
        Gate::policy(\App\Modules\Transaction\Models\Transaction::class, \App\Modules\Transaction\Policies\TransactionPolicy::class);
        Gate::policy(\App\Modules\Goal\Models\Goal::class, \App\Modules\Goal\Policies\GoalPolicy::class);
        Gate::policy(\App\Modules\Budget\Models\Budget::class, \App\Modules\Budget\Policies\BudgetPolicy::class);
        Gate::policy(\App\Modules\Debt\Models\Debt::class, \App\Modules\Debt\Policies\DebtPolicy::class);
        Gate::policy(\App\Modules\Recurring\Models\RecurringTransaction::class, \App\Modules\Recurring\Policies\RecurringTransactionPolicy::class);
        Gate::policy(\App\Modules\Insight\Models\Insight::class, \App\Modules\Insight\Policies\InsightPolicy::class);
        Gate::policy(\App\Modules\Transaction\Models\Category::class, \App\Modules\Transaction\Policies\CategoryPolicy::class);
        Gate::policy(\App\Modules\Investment\Models\BrokerageAccount::class, \App\Modules\Investment\Policies\BrokerageAccountPolicy::class);
        Gate::policy(\App\Modules\Investment\Models\HoldingLot::class, \App\Modules\Investment\Policies\HoldingLotPolicy::class);
        Gate::policy(\App\Modules\Investment\Models\TradeExecution::class, \App\Modules\Investment\Policies\TradeExecutionPolicy::class);
        Gate::policy(\App\Modules\Investment\Models\Instrument::class, \App\Modules\Investment\Policies\InstrumentPolicy::class);
        Gate::policy(\App\Modules\Investment\Models\CorporateAction::class, \App\Modules\Investment\Policies\CorporateActionPolicy::class);
        Gate::policy(\App\Modules\Investment\Models\IpoApplication::class, \App\Modules\Investment\Policies\IpoApplicationPolicy::class);
        Gate::policy(\App\Modules\Investment\Models\FixedIncome::class, \App\Modules\Investment\Policies\FixedIncomePolicy::class);

        Event::listen(
            [
                \App\Modules\Transaction\Events\TransactionCreated::class,
                \App\Modules\Transaction\Events\TransactionUpdated::class,
                \App\Modules\Transaction\Events\TransactionDeleted::class,
            ],
            \App\Modules\Transaction\Listeners\TriggerInsightCheck::class
        );
    }
}
