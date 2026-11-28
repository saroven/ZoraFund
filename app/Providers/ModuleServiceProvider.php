<?php

namespace App\Providers;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class ModuleServiceProvider extends ServiceProvider
{
    /**
     * All application modules.
     */
    protected array $modules = [
        'User',
        'Account',
        'Transaction',
        'Goal',
        'Insight',
        'Report',
        'Snapshot',
        'Budget',
        'Debt',
        'Lending',
        'Contact',
        'Recurring',
        'Notification',
        'Admin',
        'Billing',
        'HealthScore',
    ];

    /**
     * Register module services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap module services.
     */
    public function boot(): void
    {
        foreach ($this->modules as $module) {
            $this->registerRoutes($module);
            $this->registerMigrations($module);
        }
    }

    /**
     * Register module routes.
     */
    protected function registerRoutes(string $module): void
    {
        $webRoutes = app_path("Modules/{$module}/Routes/web.php");
        $apiRoutes = app_path("Modules/{$module}/Routes/api.php");

        if (file_exists($webRoutes)) {
            Route::middleware('web')
                ->group($webRoutes);
        }

        if (file_exists($apiRoutes)) {
            Route::middleware('api')
                ->prefix('api')
                ->group($apiRoutes);
        }
    }

    /**
     * Register module migrations.
     */
    protected function registerMigrations(string $module): void
    {
        $migrationsPath = app_path("Modules/{$module}/Database/Migrations");

        if (is_dir($migrationsPath)) {
            $this->loadMigrationsFrom($migrationsPath);
        }
    }
}
