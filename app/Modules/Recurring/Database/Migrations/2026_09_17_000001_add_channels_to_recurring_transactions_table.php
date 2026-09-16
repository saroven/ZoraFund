<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('recurring_transactions', function (Blueprint $table) {
            // Per-bill delivery override (subset of database/mail/fcm/push).
            // NULL = inherit the bill_due ReminderRule channels.
            $table->json('channels')->nullable()->after('reminder_days');
        });
    }

    public function down(): void
    {
        Schema::table('recurring_transactions', function (Blueprint $table) {
            $table->dropColumn('channels');
        });
    }
};
