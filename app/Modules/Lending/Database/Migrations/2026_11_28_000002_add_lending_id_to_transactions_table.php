<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->foreignUuid('lending_id')
                ->nullable()
                ->after('debt_id')
                ->constrained('lendings')
                ->nullOnDelete();
            $table->index('lending_id');
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            try {
                $table->dropForeign(['lending_id']);
            } catch (Throwable) {
            }
            if (Schema::hasColumn('transactions', 'lending_id')) {
                $table->dropColumn('lending_id');
            }
        });
    }
};
