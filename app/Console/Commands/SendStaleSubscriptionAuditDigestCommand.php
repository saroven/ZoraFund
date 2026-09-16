<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Modules\Recurring\Services\RecurringTransactionService;
use Illuminate\Console\Command;

class SendStaleSubscriptionAuditDigestCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'recurring:stale-audit-digest {--user= : Specific user ID to process} {--force : Bypass 30-day throttle}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Audit active recurring subscriptions and dispatch digest notifications for dormant/stale rules';

    /**
     * Execute the console command.
     */
    public function handle(RecurringTransactionService $recurringService): int
    {
        $userId = $this->option('user');
        $force = (bool) $this->option('force');

        if ($userId) {
            $user = User::find($userId);
            if (! $user) {
                $this->error("User not found: {$userId}");

                return self::FAILURE;
            }

            $users = collect([$user]);
        } else {
            $users = User::whereHas('recurringTransactions', function ($q) {
                $q->where('status', 'active')
                    ->where('type', 'expense');
            })->get();
        }

        $sentCount = 0;
        $this->info(sprintf('Evaluating %d user(s) for stale subscriptions...', $users->count()));

        foreach ($users as $user) {
            try {
                if ($recurringService->sendStaleSubscriptionDigest($user, $force)) {
                    $sentCount++;
                    $this->line(sprintf('  • Sent stale subscription digest to %s (%s)', $user->name, $user->email));
                }
            } catch (\Throwable $e) {
                $this->warn(sprintf('  • Failed for %s: %s', $user->email, $e->getMessage()));
            }
        }

        $this->info(sprintf('Completed. Dispatched %d stale subscription digest notification(s).', $sentCount));

        return self::SUCCESS;
    }
}
