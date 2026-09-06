<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('market_configs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->decimal('ait_rate', 8, 6)->default(0.000500);
            $table->decimal('laga_rate', 8, 6)->default(0.000250);
            $table->decimal('laga_block_rate', 8, 6)->default(0.000125);
            $table->decimal('bond_fee_flat', 12, 2)->default(50.00);
            $table->timestamps();
            $table->unique('user_id');
        });

        Schema::create('brokerage_accounts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('label');
            $table->string('broker_name')->nullable();
            $table->string('client_code', 50)->nullable();
            $table->string('bo_id', 16)->nullable();
            $table->string('type')->default('cash');
            $table->decimal('fee_rate', 8, 6)->default(0.004000);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
            $table->unique('user_id');
            $table->index(['user_id', 'is_active']);
        });

        Schema::create('instruments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('symbol', 50);
            $table->string('exchange', 20)->default('DSE');
            $table->string('category', 5)->default('B');
            $table->string('sector')->nullable();
            $table->string('name')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'exchange', 'symbol']);
            $table->index(['user_id', 'category']);
        });

        Schema::create('holding_lots', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('brokerage_account_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('instrument_id')->constrained()->cascadeOnDelete();
            $table->decimal('qty', 20, 8);
            $table->decimal('unit_cost', 20, 8);
            $table->date('trade_date');
            $table->string('status')->default('settled');
            $table->timestamps();
            $table->softDeletes();
            $table->index(['user_id', 'instrument_id']);
        });

        Schema::create('trade_executions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('brokerage_account_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('instrument_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('holding_lot_id')->nullable()->constrained('holding_lots')->nullOnDelete();
            $table->foreignUuid('account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->string('side', 4);
            $table->string('trade_kind', 20)->default('regular');
            $table->decimal('qty', 20, 8);
            $table->decimal('price', 20, 8);
            $table->decimal('brokerage', 15, 2)->default(0);
            $table->decimal('ait', 15, 2)->default(0);
            $table->decimal('laga', 15, 2)->default(0);
            $table->decimal('net_amount', 15, 2);
            $table->date('executed_at');
            $table->string('reference', 64);
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['user_id', 'reference']);
            $table->index(['user_id', 'instrument_id']);
        });

        Schema::create('execution_allocations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('trade_execution_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('holding_lot_id')->constrained()->cascadeOnDelete();
            $table->decimal('qty', 20, 8);
            $table->decimal('cost_sold', 15, 2);
            $table->timestamps();
        });

        Schema::create('corporate_actions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('instrument_id')->constrained()->cascadeOnDelete();
            $table->string('type', 30);
            $table->decimal('ratio', 12, 6)->nullable();
            $table->decimal('cash_per_share', 15, 4)->nullable();
            $table->date('record_date');
            $table->string('status')->default('declared');
            $table->timestamps();
        });

        Schema::create('income_payouts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('corporate_action_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->decimal('gross', 15, 2);
            $table->decimal('tds', 15, 2)->default(0);
            $table->decimal('net', 15, 2);
            $table->timestamps();
        });

        Schema::create('ipo_applications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('instrument_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('brokerage_account_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount_blocked', 15, 2);
            $table->string('status')->default('applied');
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('fixed_incomes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->string('bank');
            $table->string('kind', 20)->default('FDR');
            $table->decimal('principal', 15, 2);
            $table->decimal('rate', 5, 2);
            $table->date('start_date');
            $table->date('maturity_date');
            $table->string('status')->default('open');
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('price_snapshots', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('instrument_id')->constrained()->cascadeOnDelete();
            $table->date('price_date');
            $table->decimal('close', 20, 8);
            $table->string('source', 20)->default('manual');
            $table->timestamps();
            $table->unique(['user_id', 'instrument_id', 'price_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('price_snapshots');
        Schema::dropIfExists('fixed_incomes');
        Schema::dropIfExists('ipo_applications');
        Schema::dropIfExists('income_payouts');
        Schema::dropIfExists('corporate_actions');
        Schema::dropIfExists('execution_allocations');
        Schema::dropIfExists('trade_executions');
        Schema::dropIfExists('holding_lots');
        Schema::dropIfExists('instruments');
        Schema::dropIfExists('brokerage_accounts');
        Schema::dropIfExists('market_configs');
    }
};
