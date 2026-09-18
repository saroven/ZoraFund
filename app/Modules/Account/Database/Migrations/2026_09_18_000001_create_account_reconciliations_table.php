<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('account_reconciliations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('account_id')->constrained('accounts')->cascadeOnDelete();
            $table->uuid('transaction_id')->nullable();
            $table->decimal('previous_balance', 12, 2);
            $table->decimal('actual_balance', 12, 2);
            $table->decimal('delta', 12, 2);
            $table->string('reason')->nullable();
            $table->date('reconciled_at');
            $table->timestamps();

            $table->index(['user_id', 'account_id']);
            $table->index('reconciled_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('account_reconciliations');
    }
};

