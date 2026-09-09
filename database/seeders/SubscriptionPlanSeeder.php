<?php

namespace Database\Seeders;

use App\Modules\Billing\Models\SubscriptionPlan;
use Illuminate\Database\Seeder;

class SubscriptionPlanSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $plans = [
            [
                'name' => 'Free Baseline',
                'slug' => 'free',
                'price' => 0.00,
                'currency' => 'USD',
                'billing_period' => 'monthly',
                'entitlements' => [
                    'max_accounts' => 3,
                    'max_goals' => 3,
                    'max_budgets' => 2,
                    'max_recurring' => 5,
                    'max_debts' => 3,
                    'ai_insights_enabled' => false,
                    'report_exports_enabled' => false,
                    'health_diagnostics_enabled' => false,
                    'receipt_uploads_enabled' => false,
                ],
                'is_active' => true,
                'is_default' => true,
            ],
            [
                'name' => 'Pro Wealth',
                'slug' => 'pro',
                'price' => 9.99,
                'currency' => 'USD',
                'billing_period' => 'monthly',
                'entitlements' => [
                    'max_accounts' => -1,
                    'max_goals' => -1,
                    'max_budgets' => -1,
                    'max_recurring' => -1,
                    'max_debts' => -1,
                    'ai_insights_enabled' => true,
                    'report_exports_enabled' => true,
                    'health_diagnostics_enabled' => true,
                    'receipt_uploads_enabled' => true,
                ],
                'is_active' => true,
                'is_default' => false,
            ],
            [
                'name' => 'Premium Wealth',
                'slug' => 'premium',
                'price' => 19.99,
                'currency' => 'USD',
                'billing_period' => 'monthly',
                'entitlements' => [
                    'max_accounts' => -1,
                    'max_goals' => -1,
                    'max_budgets' => -1,
                    'max_recurring' => -1,
                    'max_debts' => -1,
                    'ai_insights_enabled' => true,
                    'report_exports_enabled' => true,
                    'health_diagnostics_enabled' => true,
                    'receipt_uploads_enabled' => true,
                ],
                'is_active' => true,
                'is_default' => false,
            ],
        ];

        foreach ($plans as $planData) {
            SubscriptionPlan::updateOrCreate(
                ['slug' => $planData['slug']],
                $planData
            );
        }
    }
}
