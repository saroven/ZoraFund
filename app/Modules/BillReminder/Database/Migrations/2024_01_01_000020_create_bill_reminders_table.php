<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bill_reminders', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('recurring_transaction_id')->nullable()->constrained('recurring_transactions')->nullOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->decimal('amount', 12, 2)->nullable();
            $table->date('due_date');
            $table->enum('frequency', ['one-time', 'daily', 'weekly', 'fortnightly', 'monthly', 'quarterly', 'yearly'])->default('monthly');
            $table->unsignedTinyInteger('reminder_days')->default(3);
            $table->boolean('is_active')->default(true);
            $table->boolean('is_read')->default(false);
            $table->timestamp('last_notified_at')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'is_active', 'due_date']);
            $table->index(['user_id', 'recurring_transaction_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bill_reminders');
    }
};
