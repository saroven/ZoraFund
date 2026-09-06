<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('account_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('category_id')->nullable()->constrained()->nullOnDelete();
            // Debt link (nullable; FK added in debts migration once debts table exists).
            $table->uuid('debt_id')->nullable();
            $table->enum('type', ['credit', 'debit', 'transfer'])->default('debit');
            $table->decimal('amount', 12, 2);
            $table->string('description')->nullable();
            $table->text('notes')->nullable();
            $table->date('transaction_date');
            $table->string('reference')->nullable();
            $table->string('payee')->nullable();
            $table->boolean('is_recurring')->default(false);
            $table->json('tags')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();

            // Indexes for query optimization
            $table->index('user_id');
            $table->index('account_id');
            $table->index('category_id');
            $table->index('debt_id');
            $table->index('type');
            $table->index('transaction_date');
            $table->index('created_at');
            $table->index(['user_id', 'transaction_date']);
            $table->index(['user_id', 'type', 'transaction_date']);
            $table->index(['account_id', 'transaction_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};
