<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('insights', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('type'); // e.g., high_spending, goal_at_risk, income_drop
            $table->string('title');
            $table->text('description');
            $table->enum('severity', ['info', 'warning', 'critical'])->default('info');
            $table->json('data')->nullable(); // Context data for the insight
            $table->boolean('is_read')->default(false);
            $table->boolean('is_actionable')->default(false);
            $table->string('action_url')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();

            // Indexes
            $table->index('user_id');
            $table->index('type');
            $table->index('severity');
            $table->index('is_read');
            $table->index('expires_at');
            $table->index('created_at');
            $table->index(['user_id', 'is_read']);
            $table->index(['user_id', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('insights');
    }
};
