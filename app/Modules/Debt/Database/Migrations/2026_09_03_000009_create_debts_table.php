<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('debts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->enum('type', ['credit_card', 'personal_loan', 'mortgage', 'car_loan', 'student_loan', 'other'])->default('credit_card');
            $table->string('lender_name')->nullable();
            $table->decimal('total_amount', 12, 2);
            $table->decimal('current_balance', 12, 2);
            $table->decimal('interest_rate', 5, 2)->nullable()->comment('Annual Percentage Rate (APR)');
            $table->decimal('minimum_payment', 12, 2)->nullable();
            $table->date('next_payment_date')->nullable()->comment('Next EMI due date');
            $table->date('start_date')->nullable();
            $table->unsignedSmallInteger('tenure_months')->nullable();
            $table->timestamp('last_paid_at')->nullable();
            $table->enum('status', ['active', 'paid_off', 'paused'])->default('active');
            $table->string('color', 7)->nullable();
            $table->text('notes')->nullable();
            $table->foreignUuid('linked_account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            // Indexes
            $table->index('user_id');
            $table->index('status');
            $table->index('type');
            $table->index('created_at');
            $table->index(['user_id', 'status', 'next_payment_date']);
        });

        // transactions.debt_id column lives in the base transactions migration;
        // attach the FK here once both tables exist (fresh DB ordering safe).
        Schema::table('transactions', function (Blueprint $table) {
            $table->foreign('debt_id')->references('id')->on('debts')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            try {
                $table->dropForeign(['debt_id']);
            } catch (Throwable) {
            }
        });
        Schema::dropIfExists('debts');
    }
};
