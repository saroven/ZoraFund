<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('account_id')->nullable()->constrained()->nullOnDelete();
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
            $table->enum('status', ['active', 'paused', 'cancelled'])->default('active');
            $table->boolean('auto_record')->default(false);
            $table->unsignedTinyInteger('reminder_days')->default(3);
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();

            // Indexes: composite serves the hot queries
            // (getAll order + getSummary active-scope); category stays single.
            $table->index(['user_id', 'status', 'next_due_date']);
            $table->index('category_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subscriptions');
    }
};
