<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('investments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->string('name');
            $table->string('type');
            $table->string('symbol')->nullable();
            $table->decimal('quantity', 20, 8)->default(1.00000000);
            $table->decimal('buy_price', 20, 8);
            $table->decimal('current_price', 20, 8);
            $table->decimal('total_invested', 15, 2);
            $table->decimal('current_value', 15, 2);
            $table->string('currency')->default(config('app.currency', 'BDT'));
            $table->date('purchase_date')->nullable();
            $table->date('maturity_date')->nullable();
            $table->decimal('expected_return_rate', 5, 2)->nullable();
            $table->text('notes')->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['user_id', 'symbol']);
            $table->index(['user_id', 'type']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('investments');
    }
};
