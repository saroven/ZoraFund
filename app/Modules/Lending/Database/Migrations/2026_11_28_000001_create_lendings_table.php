<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lendings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();

            // Borrower identity
            $table->string('borrower_name');
            $table->foreignUuid('contact_id')->nullable()->constrained('contacts')->nullOnDelete();
            $table->string('borrower_contact')->nullable();
            $table->string('purpose')->nullable();

            // Financials (principal only, updated on top-ups and repayments)
            $table->decimal('principal_amount', 12, 2);
            $table->decimal('outstanding_balance', 12, 2);

            // Schedule
            $table->date('lent_on');
            $table->date('due_date')->nullable();
            $table->date('last_repaid_at')->nullable();
            $table->date('last_disbursed_at')->nullable();

            // Status: overdue is computed from due_date, not stored
            $table->enum('status', ['active', 'settled', 'written_off'])->default('active');

            // Net worth & account linking
            $table->boolean('include_in_net_worth')->default(false);
            $table->foreignUuid('linked_account_id')->nullable()->constrained('accounts')->nullOnDelete();

            // UI
            $table->string('color', 7)->nullable();
            $table->text('notes')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index('user_id');
            $table->index('status');
            $table->index('contact_id');
            $table->index(['user_id', 'status', 'due_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lendings');
    }
};
