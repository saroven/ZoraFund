<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recurring_transactions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['expense', 'income', 'transfer'])->default('expense');
            $table->foreignUuid('account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->foreignUuid('to_account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->foreignUuid('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->decimal('amount', 12, 2);
            $table->enum('frequency', [
                'daily',
                'weekly',
                'fortnightly',
                'monthly',
                'quarterly',
                'yearly',
            ])->default('monthly');
            $table->unsignedTinyInteger('billing_day')->nullable(); // 1-31 for monthly
            $table->date('next_due_date');
            $table->date('last_paid_date')->nullable();
            $table->date('end_date')->nullable();
            $table->unsignedSmallInteger('total_cycles')->nullable();
            $table->unsignedSmallInteger('cycles_completed')->default(0);
            $table->enum('status', ['active', 'paused', 'completed', 'cancelled'])->default('active');
            $table->boolean('auto_record')->default(false);
            $table->unsignedTinyInteger('reminder_days')->default(3);
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'status', 'next_due_date']);
            $table->index(['user_id', 'type']);
            $table->index('category_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recurring_transactions');
    }
};
