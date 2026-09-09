<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('subscription_plans', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->decimal('price', 10, 2)->default(0.00);
            $table->string('currency')->default('USD');
            $table->string('billing_period')->default('monthly'); // monthly, yearly, lifetime
            $table->json('entitlements')->nullable();
            $table->boolean('is_active')->default(true);
            $table->boolean('is_default')->default(false);
            $table->timestamps();

            $table->index('is_active');
            $table->index('is_default');
        });

        Schema::create('subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('plan_id')->constrained('subscription_plans');
            $table->string('status')->default('active'); // active, trialing, past_due, canceled
            $table->string('gateway')->default('manual_admin'); // manual_admin, promo_grant, stripe, paddle
            $table->string('gateway_subscription_id')->nullable();
            $table->string('grant_reason')->nullable();
            $table->timestamp('starts_at')->useCurrent();
            $table->timestamp('ends_at')->nullable();
            $table->timestamp('trial_ends_at')->nullable();
            $table->timestamp('canceled_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index('gateway_subscription_id');
        });

        // Driver-conditional partial unique index for drivers supporting WHERE clauses (SQLite & PostgreSQL).
        // On MySQL, application-level enforcement in SubscriptionService::grantUserPlan() is the sole constraint.
        if (in_array(DB::getDriverName(), ['sqlite', 'pgsql'])) {
            DB::statement("CREATE UNIQUE INDEX subscriptions_one_active_per_user ON subscriptions (user_id) WHERE status = 'active'");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (in_array(DB::getDriverName(), ['sqlite', 'pgsql'])) {
            DB::statement('DROP INDEX IF EXISTS subscriptions_one_active_per_user');
        }

        Schema::dropIfExists('subscriptions');
        Schema::dropIfExists('subscription_plans');
    }
};
