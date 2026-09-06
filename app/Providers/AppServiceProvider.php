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
