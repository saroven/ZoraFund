<?php

namespace App\Modules\Investment\Services;

use App\Models\User;
use App\Modules\Investment\Models\BrokerageAccount;
use App\Modules\Investment\Models\ExecutionAllocation;
use App\Modules\Investment\Models\IncomePayout;
use App\Modules\Investment\Models\TradeExecution;
use Carbon\Carbon;

class PdfReportService
{
    public function __construct(private PortfolioService $portfolio) {}

    /**
     * Generate HTML for Certified Capital Gains Tax (CGT) Statement.
     */
    public function generateTaxStatementHtml(string $userId, ?int $year = null): string
    {
        $user = User::findOrFail($userId);
        $taxYear = $year ?? (int) date('Y');
        $startDate = Carbon::create($taxYear, 1, 1)->startOfDay();
        $endDate = Carbon::create($taxYear, 12, 31)->endOfDay();

        $broker = BrokerageAccount::where('user_id', $userId)->first();
        $trades = TradeExecution::where('user_id', $userId)
            ->whereBetween('executed_at', [$startDate, $endDate])
            ->orderBy('executed_at')
            ->get();

        $payouts = IncomePayout::where('user_id', $userId)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->get();

        $summary = $this->portfolio->summary($userId);
        $realizedYtd = $summary['realized'] ?? 0.0;
        $exemptLimit = 5000000.0; // BDT 5,000,000 Tax-free threshold
        $taxableGain = max(0.0, $realizedYtd - $exemptLimit);

        $totalAit = $trades->sum('ait');
        $totalTds = $payouts->sum('tds');

        ob_start();
        ?>
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Capital Gains Tax Statement - <?= htmlspecialchars($user->name) ?></title>
            <style>
                body { font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 12px; color: #1e293b; line-height: 1.5; margin: 0; padding: 20px; }
                .header { border-bottom: 2px solid #0f172a; padding-bottom: 15px; margin-bottom: 20px; }
                .title { font-size: 20px; font-weight: bold; color: #0f172a; text-transform: uppercase; margin: 0; }
                .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; }
                .grid { display: flex; justify-content: space-between; margin-bottom: 20px; }
                .box { background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 4px; width: 48%; }
                .box-title { font-size: 10px; font-weight: bold; text-transform: uppercase; color: #64748b; margin-bottom: 6px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
                th { background-color: #0f172a; color: #ffffff; font-size: 10px; font-weight: bold; text-transform: uppercase; }
                tr:nth-child(even) { background-color: #f8fafc; }
                .text-right { text-align: right; }
                .badge { font-weight: bold; padding: 2px 6px; border-radius: 2px; font-size: 10px; }
                .badge-green { background: #dcfce7; color: #166534; }
                .badge-amber { background: #fef3c7; color: #92400e; }
                .footer { margin-top: 40px; border-top: 1px solid #cbd5e1; padding-top: 15px; text-align: center; font-size: 10px; color: #94a3b8; }
                @media print { body { padding: 0; } }
            </style>
        </head>
        <body onload="window.print()">
            <div class="header">
                <p class="title">Capital Gains & Tax Return Statement</p>
                <p class="subtitle">Tax Assessment Year <?= $taxYear ?>–<?= $taxYear + 1 ?> | Personal Wealth Management SaaS</p>
            </div>

            <div class="grid">
                <div class="box">
                    <div class="box-title">Taxpayer Identification</div>
                    <strong>Name:</strong> <?= htmlspecialchars($user->name) ?><br>
                    <strong>Email:</strong> <?= htmlspecialchars($user->email) ?><br>
                    <strong>BO ID / Client Code:</strong> <?= htmlspecialchars($broker->bo_id ?? $broker->client_code ?? 'N/A') ?><br>
                    <strong>Currency:</strong> <?= htmlspecialchars($user->currency ?? 'BDT') ?>
                </div>

                <div class="box">
                    <div class="box-title">Tax Liability Summary</div>
                    <strong>Realized Capital Gain:</strong> <?= number_format($realizedYtd, 2) ?> BDT<br>
                    <strong>Tax-Exempt Threshold:</strong> <?= number_format($exemptLimit, 2) ?> BDT<br>
                    <strong>Taxable Capital Gain:</strong> <span class="badge <?= $taxableGain > 0 ? 'badge-amber' : 'badge-green' ?>"><?= number_format($taxableGain, 2) ?> BDT</span><br>
                    <strong>Advance Tax (AIT/TDS Paid):</strong> <?= number_format($totalAit + $totalTds, 2) ?> BDT
                </div>
            </div>

            <h3 style="font-size: 14px; text-transform: uppercase; border-bottom: 1px solid #0f172a; padding-bottom: 4px;">1. Realized Capital Gains & Trade Executions</h3>
            <table>
                <thead>
                    <tr>
                        <th>Executed Date</th>
                        <th>Symbol</th>
                        <th>Side</th>
                        <th class="text-right">Qty</th>
                        <th class="text-right">Price</th>
                        <th class="text-right">AIT Paid</th>
                        <th class="text-right">Net Amount</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if ($trades->isEmpty()): ?>
                        <tr><td colspan="7" style="text-align: center; color: #94a3b8;">No trade executions recorded for this assessment year.</td></tr>
                    <?php else: ?>
                        <?php foreach ($trades as $t): ?>
                            <tr>
                                <td><?= $t->executed_at->format('Y-m-d') ?></td>
                                <td><strong><?= htmlspecialchars($t->instrument->symbol ?? 'UNKNOWN') ?></strong></td>
                                <td><?= htmlspecialchars($t->side) ?></td>
                                <td class="text-right"><?= number_format((float) $t->qty, 2) ?></td>
                                <td class="text-right"><?= number_format((float) $t->price, 2) ?></td>
                                <td class="text-right"><?= number_format((float) $t->ait, 2) ?></td>
                                <td class="text-right"><?= number_format((float) $t->net_amount, 2) ?></td>
                            </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>

            <h3 style="font-size: 14px; text-transform: uppercase; border-bottom: 1px solid #0f172a; padding-bottom: 4px;">2. Dividend & Fixed Income Withholding Tax (TDS)</h3>
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Type / Description</th>
                        <th class="text-right">Gross Income</th>
                        <th class="text-right">TDS Withheld</th>
                        <th class="text-right">Net Received</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if ($payouts->isEmpty()): ?>
                        <tr><td colspan="5" style="text-align: center; color: #94a3b8;">No income payouts recorded for this assessment year.</td></tr>
                    <?php else: ?>
                        <?php foreach ($payouts as $p): ?>
                            <tr>
                                <td><?= $p->created_at->format('Y-m-d') ?></td>
                                <td>Corporate Action Income Payout</td>
                                <td class="text-right"><?= number_format((float) $p->gross, 2) ?></td>
                                <td class="text-right"><?= number_format((float) $p->tds, 2) ?></td>
                                <td class="text-right"><?= number_format((float) $p->net, 2) ?></td>
                            </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>

            <div class="footer">
                <p>This is a computer-generated statement certified by Personal Wealth Management SaaS system.<br>Generated on <?= date('Y-m-d H:i:s') ?> UTC.</p>
            </div>
        </body>
        </html>
        <?php
        return ob_get_clean();
    }
}
