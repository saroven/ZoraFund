<?php

namespace App\Modules\Notification\Notifications;

use App\Modules\Notification\Support\DueItem;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Collection;

class ReminderDigestNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /** @param  array<int, DueItem>  $items */
    public function __construct(public array $items) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $currency = $notifiable->currency ?? 'BDT';
        $items = Collection::make($this->items)->sortBy(fn (DueItem $d) => $d->dueDate->timestamp);

        $mail = (new MailMessage)
            ->subject(sprintf('You have %d upcoming due item(s)', $items->count()))
            ->line('Summary of your upcoming commitments:');

        foreach ($items->take(10) as $item) {
            $when = $item->isOverdue()
                ? sprintf('overdue by %dd', abs($item->daysUntilDue()))
                : ($item->daysUntilDue() === 0 ? 'due today' : sprintf('due in %dd', $item->daysUntilDue()));

            $mail->line(sprintf(
                '• %s — %s %s (%s, %s)',
                $item->title,
                $currency,
                number_format((float) ($item->amount ?? 0), 2),
                $item->dueDate->format('d M Y'),
                $when
            ));
        }

        return $mail->action('View schedules', route('recurring.index'));
    }
}
