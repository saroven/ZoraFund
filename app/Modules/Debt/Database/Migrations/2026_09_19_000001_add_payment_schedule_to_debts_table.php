<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The original create_debts_table migration was edited after it had
     * already run on existing databases (due_day -> next_payment_date,
     * start_date, tenure_months, last_paid_at). Existing installs therefore
     * miss these columns while the migrations table claims they exist.
     * This migration backfills them idempotently.
     */
    public function up(): void
    {
        Schema::table('debts', function (Blueprint $table) {
            if (! Schema::hasColumn('debts', 'next_payment_date')) {
                $table->date('next_payment_date')->nullable()->comment('Next EMI due date');
            }
            if (! Schema::hasColumn('debts', 'start_date')) {
                $table->date('start_date')->nullable();
            }
            if (! Schema::hasColumn('debts', 'tenure_months')) {
                $table->unsignedSmallInteger('tenure_months')->nullable();
            }
            if (! Schema::hasColumn('debts', 'last_paid_at')) {
                $table->timestamp('last_paid_at')->nullable();
            }
        });

        // Recreate the composite index from the create migration if missing.
        // Guarded so fresh installs (which already have it) don't fail.
        try {
            $driver = Schema::getConnection()->getDriverName();
            $missing = false;

            if ($driver === 'sqlite') {
                $exists = DB::selectOne(
                    "SELECT name FROM sqlite_master WHERE type = 'index' AND name = ?",
                    ['debts_user_id_status_next_payment_date_index']
                );
                $missing = $exists === null;
            } else {
                $missing = true;
            }

            if ($missing) {
                Schema::table('debts', function (Blueprint $table) {
                    $table->index(['user_id', 'status', 'next_payment_date'], 'debts_user_id_status_next_payment_date_index');
                });
            }
        } catch (Throwable) {
            // Index is a performance optimisation only; ordering works without it.
        }
    }

    public function down(): void
    {
        // NOTE: keeps legacy `due_day` untouched; only drops what this migration added.
        // SQLite rebuilds the table on dropColumn; guarded for fresh/partial installs.
        try {
            Schema::table('debts', function (Blueprint $table) {
                $columns = [];
                foreach (['next_payment_date', 'start_date', 'tenure_months', 'last_paid_at'] as $col) {
                    if (Schema::hasColumn('debts', $col)) {
                        $columns[] = $col;
                    }
                }
                if ($columns !== []) {
                    $table->dropColumn($columns);
                }
            });
        } catch (Throwable) {
            // Best-effort rollback only.
        }
    }
};
