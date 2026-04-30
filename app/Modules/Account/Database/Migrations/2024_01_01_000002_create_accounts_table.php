<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('accounts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->enum('type', ['cash', 'bank', 'wallet', 'credit_card', 'investment', 'other'])->default('bank');
            $table->string('provider')->nullable(); // e.g., bKash, Nagad, DBBL
            $table->string('account_number')->nullable();
            $table->decimal('balance', 12, 2)->default(0.00);
            $table->decimal('initial_balance', 12, 2)->default(0.00);
            $table->string('currency', 3)->default('BDT');
            $table->string('color', 7)->nullable(); // hex color for UI
            $table->string('icon')->nullable();
            $table->boolean('is_active')->default(true);
            $table->boolean('include_in_net_worth')->default(true);
            $table->text('notes')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();

            // Indexes
            $table->index('user_id');
            $table->index('type');
            $table->index('is_active');
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('accounts');
    }
};
