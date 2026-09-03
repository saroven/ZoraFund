<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recurring_rules', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('account_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('to_account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->foreignUuid('category_id')->nullable()->constrained()->nullOnDelete();
            $table->enum('type', ['credit', 'debit', 'transfer'])->default('debit');
            $table->decimal('amount', 12, 2);
            $table->string('title');
            $table->string('payee')->nullable();
            $table->enum('frequency', ['daily', 'weekly', 'monthly', 'yearly'])->default('monthly');
            $table->enum('status', ['active', 'paused'])->default('active');
            $table->date('start_date');
            $table->date('next_due_date');
            $table->timestamp('last_posted_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index('user_id');
            $table->index('account_id');
            $table->index('status');
            $table->index('next_due_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recurring_rules');
    }
};
