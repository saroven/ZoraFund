<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Partial unique index (WHERE deleted_at IS NULL) so a soft-deleted budget
 * does not block re-creating one for the same (user, category, month).
 * PostgreSQL/SQLite only; MySQL has no partial indexes.
 */
return new class extends Migration
{
    public function up(): void
    {
        // Drop the existing non-partial unique constraint
        Schema::table('budgets', function ($table) {
            $table->dropUnique(['user_id', 'category_id', 'month']);
        });

        $driver = DB::connection()->getDriverName();

        if ($driver === 'pgsql') {
            DB::statement(
                'CREATE UNIQUE INDEX budgets_user_category_month_active_unique
                 ON budgets (user_id, category_id, month)
                 WHERE deleted_at IS NULL'
            );
        } elseif ($driver === 'sqlite') {
            DB::statement(
                'CREATE UNIQUE INDEX budgets_user_category_month_active_unique
                 ON budgets (user_id, category_id, month)
                 WHERE deleted_at IS NULL'
            );
        }
        // MySQL: skip partial index — backend service layer enforces uniqueness
        // by checking for existing active budgets before inserting.
    }

    public function down(): void
    {
        $driver = DB::connection()->getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'])) {
            DB::statement('DROP INDEX IF EXISTS budgets_user_category_month_active_unique');
        }

        Schema::table('budgets', function ($table) {
            $table->unique(['user_id', 'category_id', 'month']);
        });
    }
};
