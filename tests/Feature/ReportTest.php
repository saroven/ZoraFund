<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReportTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    public function test_user_can_view_reports_index_page(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Reports/Index')
            ->has('categoryBreakdown')
            ->has('monthlyTrend')
            ->has('growthTrend')
        );
    }

    public function test_user_can_export_transactions_csv(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.export.transactions'));

        $response->assertStatus(200);
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_user_can_export_debts_statement_csv(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.export.debts'));

        $response->assertStatus(200);
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_user_can_export_financial_statement_csv(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.print.statement', ['export' => 'csv']));

        $response->assertStatus(200);
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_user_can_export_tax_certificate_csv(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.print.tax-certificate', ['export' => 'csv']));

        $response->assertStatus(200);
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_user_can_export_budget_performance_csv(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.export.budget-performance'));

        $response->assertStatus(200);
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_user_can_export_goals_progress_csv(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.export.goals-progress'));

        $response->assertStatus(200);
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_user_can_view_printable_financial_statement(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.print.statement'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Reports/PrintStatement')
            ->has('netWorth')
            ->has('accounts')
            ->has('debtSummary')
        );
    }

    public function test_user_can_view_printable_tax_certificate(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.print.tax-certificate'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Reports/PrintTaxCertificate')
            ->has('taxYear')
            ->has('totalIncome')
            ->has('totalExpense')
            ->has('netWorth')
        );
    }

    public function test_user_can_view_printable_transactions(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.export.transactions', ['export' => 'print']));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Reports/PrintTransactions')
            ->has('transactions')
            ->has('exportDate')
        );
    }

    public function test_user_can_view_printable_debts(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.export.debts', ['export' => 'print']));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Reports/PrintDebts')
            ->has('debts')
            ->has('exportDate')
        );
    }

    public function test_user_can_view_printable_budget_performance(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.export.budget-performance', ['export' => 'print']));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Reports/PrintBudgetPerformance')
            ->has('budgetOverview')
            ->has('exportDate')
        );
    }

    public function test_user_can_view_printable_goals_progress(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.export.goals-progress', ['export' => 'print']));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Reports/PrintGoalsProgress')
            ->has('goals')
            ->has('summary')
            ->has('exportDate')
        );
    }
}
