<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Delta-sync composite indexes plus missing FK indexes. */
    public function up(): void
    {
        $softDeletableUserTables = [
            'accounts',
            'transactions',
            'goals',
            'debts',
            'contacts',
            'lendings',
            'budgets',
            'recurring_transactions',
        ];

        foreach ($softDeletableUserTables as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->index(['user_id', 'updated_at']);
                $table->index(['user_id', 'deleted_at']);
            });
        }

        foreach (['categories', 'insights'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->index(['user_id', 'updated_at']);
            });
        }

        Schema::table('notifications', function (Blueprint $table) {
            $table->index(['notifiable_type', 'notifiable_id', 'updated_at'], 'notifications_notifiable_updated_idx');
        });

        // P3-2: Unindexed hot-query FK columns
        Schema::table('transactions', function (Blueprint $table) {
            $table->index('to_account_id');
        });

        Schema::table('account_reconciliations', function (Blueprint $table) {
            $table->index('transaction_id');
        });

        Schema::table('debts', function (Blueprint $table) {
            $table->index('linked_account_id');
        });

        Schema::table('lendings', function (Blueprint $table) {
            $table->index('linked_account_id');
        });

        Schema::table('recurring_transactions', function (Blueprint $table) {
            $table->index('account_id');
            $table->index('to_account_id');
        });

        Schema::table('subscriptions', function (Blueprint $table) {
            $table->index('plan_id');
        });
    }

    public function down(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->dropIndex(['plan_id']);
        });

        Schema::table('recurring_transactions', function (Blueprint $table) {
            $table->dropIndex(['account_id']);
            $table->dropIndex(['to_account_id']);
        });

        Schema::table('lendings', function (Blueprint $table) {
            $table->dropIndex(['linked_account_id']);
        });

        Schema::table('debts', function (Blueprint $table) {
            $table->dropIndex(['linked_account_id']);
        });

        Schema::table('account_reconciliations', function (Blueprint $table) {
            $table->dropIndex(['transaction_id']);
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->dropIndex(['to_account_id']);
        });

        Schema::table('notifications', function (Blueprint $table) {
            $table->dropIndex('notifications_notifiable_updated_idx');
        });

        foreach (['categories', 'insights'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->dropIndex(['user_id', 'updated_at']);
            });
        }

        $softDeletableUserTables = [
            'accounts',
            'transactions',
            'goals',
            'debts',
            'contacts',
            'lendings',
            'budgets',
            'recurring_transactions',
        ];

        foreach ($softDeletableUserTables as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->dropIndex(['user_id', 'updated_at']);
                $table->dropIndex(['user_id', 'deleted_at']);
            });
        }
    }
};
