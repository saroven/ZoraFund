<?php

namespace App\Modules\Transaction\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CsvImportService
{
    public function __construct(
        private TransactionService $transactionService
    ) {}

    /**
     * Validate and import transactions from a CSV file.
     */
    public function validateAndImport(UploadedFile $file, int|string $accountId): array
    {
        $ext = strtolower($file->getClientOriginalExtension());
        if (! in_array($ext, ['csv', 'txt'])) {
            return [
                'success' => false,
                'message' => 'The uploaded file must be a valid CSV file (.csv format).',
            ];
        }

        if (! $file->isValid()) {
            return [
                'success' => false,
                'message' => 'Uploaded file is invalid or corrupted.',
            ];
        }

        $handle = @fopen($file->getPathname(), 'r');
        if (! $handle) {
            return [
                'success' => false,
                'message' => 'Unable to read the CSV file.',
            ];
        }

        $header = fgetcsv($handle);
        if ($header === false) {
            fclose($handle);

            return [
                'success' => false,
                'message' => 'The uploaded CSV file is empty.',
            ];
        }

        // Resolve column indices dynamically from the header row
        $cleanHeader = array_map(fn ($col) => strtolower(trim((string) $col)), $header);

        $dateIdx = null;
        $descIdx = null;
        $amountIdx = null;
        $typeIdx = null;

        foreach ($cleanHeader as $idx => $col) {
            if ($dateIdx === null && str_contains($col, 'date')) {
                $dateIdx = $idx;
            } elseif ($descIdx === null && (str_contains($col, 'desc') || str_contains($col, 'payee') || str_contains($col, 'particular') || str_contains($col, 'narrat') || str_contains($col, 'title'))) {
                $descIdx = $idx;
            } elseif ($amountIdx === null && (str_contains($col, 'amount') || str_contains($col, 'total'))) {
                $amountIdx = $idx;
            } elseif ($typeIdx === null && str_contains($col, 'type')) {
                $typeIdx = $idx;
            }
        }

        if ($dateIdx === null || $descIdx === null || $amountIdx === null) {
            fclose($handle);

            return [
                'success' => false,
                'message' => 'Invalid CSV header format. Required columns: Date, Description, and Amount.',
            ];
        }

        // Validate account ownership
        $account = Account::where('user_id', auth()->id())->find($accountId);
        if (! $account) {
            fclose($handle);

            return [
                'success' => false,
                'message' => 'Unauthorized or invalid account specified for import.',
            ];
        }

        $importedCount = 0;

        DB::transaction(function () use ($handle, $accountId, $dateIdx, $descIdx, $amountIdx, $typeIdx, &$importedCount) {
            while (($row = fgetcsv($handle)) !== false) {
                if (empty($row) || count($row) < 3) {
                    continue;
                }

                $dateRaw = trim($row[$dateIdx] ?? '');
                $description = trim($row[$descIdx] ?? 'Imported Transaction');
                $amountRaw = trim($row[$amountIdx] ?? '0');
                $typeRaw = $typeIdx !== null ? trim(strtolower($row[$typeIdx] ?? 'debit')) : 'debit';

                $timestamp = strtotime($dateRaw);
                // Reject invalid or unparseable dates instead of defaulting to today
                if (! $timestamp) {
                    continue;
                }
                $date = date('Y-m-d', $timestamp);
                $amount = abs(floatval(preg_replace('/[^0-9.]/', '', $amountRaw)));
                $type = in_array($typeRaw, ['credit', 'income', 'topup']) ? 'credit' : 'debit';

                if ($amount > 0) {
                    $refHash = 'CSV-'.md5($accountId.'|'.$date.'|'.$description.'|'.$amount.'|'.$type);

                    // Skip exact duplicate imports to prevent double-counting ledger balances
                    if (Transaction::where('account_id', $accountId)->where('reference', $refHash)->exists()) {
                        continue;
                    }

                    $this->transactionService->create([
                        'account_id' => $accountId,
                        'transaction_date' => $date,
                        'description' => $description,
                        'amount' => $amount,
                        'type' => $type,
                        'reference' => $refHash,
                        'tags' => ['csv-import'],
                    ]);
                    $importedCount++;
                }
            }
        });

        fclose($handle);

        if ($importedCount === 0) {
            return [
                'success' => false,
                'message' => 'No valid transaction rows found in CSV file.',
            ];
        }

        return [
            'success' => true,
            'message' => "Successfully imported {$importedCount} transactions.",
            'imported_count' => $importedCount,
        ];
    }

    /**
     * Download sample template CSV file.
     */
    public function generateSampleCsv(): StreamedResponse
    {
        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="zorafund_sample_import.csv"',
        ];

        $callback = function () {
            $file = fopen('php://output', 'w');
            fputcsv($file, ['Date', 'Description', 'Amount', 'Type']);
            fputcsv($file, ['2026-09-01', 'Monthly Office Salary', '125000.00', 'credit']);
            fputcsv($file, ['2026-09-02', 'Supermarket Grocery Purchase', '4250.00', 'debit']);
            fputcsv($file, ['2026-09-03', 'Internet Service Bill', '1500.00', 'debit']);
            fputcsv($file, ['2026-09-03', 'Freelance Design Retainer', '35000.00', 'credit']);
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
