<?php

namespace App\Console\Commands;

use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * One-time data migration: canonicalize historically stored transaction tags
 * (trim, lowercase, dedupe, cap 20) so tag discovery and JSON-containment
 * filters built on TransactionService::normalizeTags() match legacy rows.
 *
 * Defaults to a dry-run report; pass --force to write changes.
 */
class NormalizeTransactionTagsCommand extends Command
{
    protected $signature = 'transactions:normalize-tags
        {--user= : Only process transactions belonging to this user ID}
        {--chunk=500 : Number of rows processed per chunk}
        {--force : Apply changes (default: dry-run report only)}';

    protected $description = 'Normalize legacy transaction tags (case/whitespace/duplicates/20-cap) to match the canonical tag contract';

    public function handle(): int
    {
        $userId = $this->option('user');
        $chunkSize = max(1, min(5000, (int) $this->option('chunk')));
        $apply = (bool) $this->option('force');

        if ($userId && ! User::query()->getKeyExists($userId)) {
            $this->error("User not found: {$userId}");

            return self::FAILURE;
        }

        $query = Transaction::query()
            ->when($userId !== null, fn ($q) => $q->where('user_id', $userId))
            ->whereNotNull('tags')
            ->select(['id', 'tags']);

        $scanned = 0;
        $updated = 0;
        $droppedTags = 0;

        $query->chunkById($chunkSize, function ($rows) use (&$scanned, &$updated, &$droppedTags, $apply) {
            foreach ($rows as $row) {
                $scanned++;
                $tags = (array) $row->tags;
                $normalized = TransactionService::normalizeTags($tags);

                // A row counts as lossy when distinct valid tags exceed the cap.
                $distinct = collect($tags)
                    ->map(fn ($t) => mb_strtolower(trim((string) $t)))
                    ->filter(fn ($t) => $t !== '')
                    ->unique()
                    ->count();
                $droppedTags += max(0, $distinct - 20);

                if ($tags === $normalized) {
                    continue;
                }

                if ($apply) {
                    // Query-builder update touches only tags (+updated_at so
                    // device sync deltas pick the change up); balances, dates,
                    // ownership, and all other columns stay untouched.
                    DB::table('transactions')
                        ->where('id', $row->id)
                        ->update([
                            'tags' => json_encode($normalized),
                            'updated_at' => now(),
                        ]);
                }
                $updated++;
            }
        });

        $mode = $apply ? 'APPLIED' : 'DRY RUN';
        $this->info("Scanned {$scanned} transaction(s); " . ($apply ? 'updated' : 'would update') . " {$updated}.");
        if ($droppedTags > 0) {
            $this->warn("{$droppedTags} excess tag(s) beyond the 20-per-transaction cap will be dropped.");
        }
        if (! $apply) {
            $this->info('Dry run — no changes written. Re-run with --force to apply.');
        }

        return self::SUCCESS;
    }
}
