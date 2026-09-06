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
        Schema::create('investment_sales', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('investment_id');
            $table->uuid('user_id');
            $table->uuid('credit_account_id');
            $table->decimal('quantity_sold', 20, 8);
            $table->decimal('sell_price', 20, 8);
            $table->decimal('gross_proceeds', 15, 2);
            $table->decimal('cost_basis', 15, 2);
            $table->decimal('realized_gain', 15, 2);
            $table->decimal('realized_gain_percentage', 7, 2)->nullable();
            $table->date('sell_date');
            $table->text('notes')->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->foreign('investment_id')->references('id')->on('investments')->onDelete('cascade');
            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('credit_account_id')->references('id')->on('accounts')->onDelete('cascade');

            $table->index(['user_id', 'investment_id']);
            $table->index('investment_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('investment_sales');
    }
};
