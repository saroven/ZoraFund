<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('health_score_snapshots', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('score')->default(0);
            $table->string('grade', 20)->default('critical');
            $table->unsignedTinyInteger('savings_rate_score')->default(0);
            $table->unsignedTinyInteger('emergency_fund_score')->default(0);
            $table->unsignedTinyInteger('debt_to_income_score')->default(0);
            $table->unsignedTinyInteger('goal_progress_score')->default(0);
            $table->date('snapshot_date');
            $table->enum('period_type', ['daily', 'monthly'])->default('daily');
            $table->timestamps();

            $table->index('user_id');
            $table->index('snapshot_date');
            $table->index(['user_id', 'snapshot_date']);
            $table->unique(['user_id', 'snapshot_date', 'period_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('health_score_snapshots');
    }
};
