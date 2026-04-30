<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('snapshots', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->decimal('total_net_worth', 12, 2)->default(0.00);
            $table->decimal('total_income', 12, 2)->default(0.00);
            $table->decimal('total_expense', 12, 2)->default(0.00);
            $table->decimal('total_balance', 12, 2)->default(0.00);
            $table->integer('total_accounts')->default(0);
            $table->integer('total_transactions')->default(0);
            $table->json('account_breakdown')->nullable(); // Per-account balances
            $table->json('category_breakdown')->nullable(); // Per-category spending
            $table->date('snapshot_date');
            $table->enum('period_type', ['daily', 'weekly', 'monthly'])->default('daily');
            $table->timestamps();

            // Indexes
            $table->index('user_id');
            $table->index('snapshot_date');
            $table->index('period_type');
            $table->index(['user_id', 'snapshot_date']);
            $table->index(['user_id', 'period_type', 'snapshot_date']);
            $table->unique(['user_id', 'snapshot_date', 'period_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('snapshots');
    }
};
