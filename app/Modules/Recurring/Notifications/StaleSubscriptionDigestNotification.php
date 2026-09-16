<?php

namespace App\Modules\Recurring\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class StaleSubscriptionDigestNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * @param  array<int, array<string, mixed>>  $staleSubscriptions
     * @param  float  $totalAnnualBurn
     */
    public function __construct(
        public array $staleSubscriptions,
        public float $totalAnnualBurn,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $currency = $notifiable->currency ?? 'BDT';
        $count = count($this->staleSubscriptions);

        $mail = (new MailMessage)
            ->subject(sprintf('Subscription Audit: %d dormant subscription(s) detected', $count))
            ->greeting(sprintf('Hello %s,', $notifiable->name ?? 'there'))
            ->line(sprintf('Our automated subscription audit detected %d active recurring expense(s) with no payment recorded in the last 90 days.', $count))
            ->line(sprintf('These dormant commitments represent a combined annual burn of %s %s per year.', $currency, number_format($this->totalAnnualBurn, 2)))
            ->line('Dormant subscriptions found:');

        foreach (array_slice($this->staleSubscriptions, 0, 10) as $sub) {
            $lastPaid = ! empty($sub['last_paid_date'])
                ? sprintf('last settled %s', $sub['last_paid_date'])
                : 'never settled';

            $mail->line(sprintf(
                '• %s — %s %s / %s (%s %s/yr, %s)',
                $sub['name'],
                $currency,
                number_format((float) ($sub['amount'] ?? 0), 2),
                $sub['frequency'] ?? 'monthly',
                $currency,
                number_format((float) ($sub['yearly_amount'] ?? 0), 2),
                $lastPaid
            ));
        }

        return $mail
            ->action('Review & Pause Subscriptions', url('/recurring?tab=stale'))
            ->line('You can pause all dormant subscriptions in one click to stop unwanted commitments.');
    }

    /**
     * Get the array representation of the notification for database inbox.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $currency = $notifiable->currency ?? 'BDT';
        $count = count($this->staleSubscriptions);

        return [
            'type' => 'stale_subscription_audit',
            'title' => sprintf('Subscription Audit: %d dormant rule(s)', $count),
            'body' => sprintf('%d active subscription(s) have had no payments in over 90 days (annual burn: %s %s). Review them to pause unused services.', $count, $currency, number_format($this->totalAnnualBurn, 2)),
            'stale_count' => $count,
            'annual_burn' => $this->totalAnnualBurn,
            'action_url' => '/recurring?tab=stale',
        ];
    }
}
