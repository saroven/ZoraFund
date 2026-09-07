<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_accrued_incomes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('investment_type', 30);
            $table->uuid('investment_id');
            $table->date('accrued_date');
            $table->decimal('daily_amount', 15, 4);
            $table->decimal('cumulative_amount', 15, 4);
            $table->timestamps();

            $table->unique(['user_id', 'investment_type', 'investment_id', 'accrued_date'], 'user_inv_accrual_date_unique');
            $table->index(['user_id', 'accrued_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_accrued_incomes');
    }
};
