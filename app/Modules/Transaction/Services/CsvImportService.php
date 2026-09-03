<?php

namespace App\Modules\Transaction\Services;

use App\Modules\Transaction\Services\TransactionService;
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
        if (!in_array($ext, ['csv', 'txt'])) {
            return [
                'success' => false,
                'message' => 'The uploaded file must be a valid CSV file (.csv format).',
            ];
        }

        if (!$file->isValid()) {
            return [
                'success' => false,
                'message' => 'Uploaded file is invalid or corrupted.',
            ];
        }

        $handle = @fopen($file->getPathname(), 'r');
        if (!$handle) {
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

        $importedCount = 0;

        DB::transaction(function () use ($handle, $accountId, &$importedCount) {
            while (($row = fgetcsv($handle)) !== false) {
                if (empty($row) || count($row) < 3) continue;

                $dateRaw = trim($row[0] ?? '');
                $description = trim($row[1] ?? 'Imported Transaction');
                $amountRaw = trim($row[2] ?? '0');
                $typeRaw = trim(strtolower($row[3] ?? 'debit'));

                $timestamp = strtotime($dateRaw);
                $date = $timestamp ? date('Y-m-d', $timestamp) : date('Y-m-d');
                $amount = abs(floatval(preg_replace('/[^0-9.]/', '', $amountRaw)));
                $type = in_array($typeRaw, ['credit', 'income', 'topup']) ? 'credit' : 'debit';

                if ($amount > 0) {
                    $this->transactionService->create([
                        'account_id' => $accountId,
                        'transaction_date' => $date,
                        'description' => $description,
                        'amount' => $amount,
                        'type' => $type,
                        'reference' => 'CSV Import',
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
