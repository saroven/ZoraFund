<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('debts', function (Blueprint $table) {
            $table->foreignUuid('contact_id')
                ->nullable()
                ->after('lender_name')
                ->constrained('contacts')
                ->nullOnDelete();
            $table->index('contact_id');
        });
    }

    public function down(): void
    {
        Schema::table('debts', function (Blueprint $table) {
            try {
                $table->dropForeign(['contact_id']);
            } catch (Throwable) {
            }
            if (Schema::hasColumn('debts', 'contact_id')) {
                $table->dropColumn('contact_id');
            }
        });
    }
};
