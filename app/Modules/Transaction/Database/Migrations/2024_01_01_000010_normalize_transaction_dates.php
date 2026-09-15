<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Strip any time component from stored transaction dates.
     *
     * The column type is `date`, but SQLite stored datetime strings such as
     * "2026-09-27 00:00:00" (accepted by the `date` validation rule and written
     * raw by Eloquent). Those rows broke plain `<= date_to` comparisons for
     * same-day ranges. New writes are normalized by the Transaction model
     * mutator; this migration repairs rows written before that fix.
     */
    public function up(): void
    {
        DB::table('transactions')
            ->where('transaction_date', 'like', '% %')
            ->orderBy('id')
            ->chunkById(500, function ($rows) {
                foreach ($rows as $row) {
                    try {
                        $clean = Carbon::parse($row->transaction_date)->toDateString();
                    } catch (\Throwable) {
                        continue;
                    }

                    if ($clean !== $row->transaction_date) {
                        DB::table('transactions')
                            ->where('id', $row->id)
                            ->update(['transaction_date' => $clean]);
                    }
                }
            });
    }

    public function down(): void
    {
        // No-op: stripping the time component is not reversible.
    }
};
