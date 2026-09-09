<?php

namespace App\Modules\Notification\Notifications;

use App\Modules\Notification\Support\DueItem;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class DueDateNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /** @param  array<int,string>  $via */
    public function __construct(
        public DueItem $item,
        public array $via = ['database'],
    ) {}

    public function via(object $notifiable): array
    {
        return $this->via;
    }

    public function toArray(object $notifiable): array
    {
        return array_merge($this->item->toArray(), [
            'title' => $this->subjectLine(),
        ]);
    }

    public function toMail(object $notifiable): MailMessage
    {
        $currency = $notifiable->currency ?? 'BDT';

        $mail = (new MailMessage)
            ->subject($this->subjectLine())
            ->line($this->bodyLine());

        if ($this->item->amount !== null) {
            $mail->line(sprintf('Amount: %s %s', $currency, number_format($this->item->amount, 2)));
        }

        return $mail
            ->line(sprintf('Due date: %s', $this->item->dueDate->format('d M Y')))
            ->action('View schedules', url($this->item->actionUrl));
    }

    /**
     * Payload for Firebase Cloud Messaging (FCM) push notifications.
     *
     * @return array{title: string, body: string, data: array<string, mixed>}
     */
    public function toFcm(object $notifiable): array
    {
        return [
            'title' => $this->subjectLine(),
            'body' => $this->bodyLine(),
            'data' => [
                'type' => $this->item->type,
                'due_date' => $this->item->dueDate->toDateString(),
                'action_url' => $this->item->actionUrl,
                'amount' => (string) ($this->item->amount ?? ''),
            ],
        ];
    }

    private function subjectLine(): string
    {
        $days = $this->item->daysUntilDue();

        return match (true) {
            $days < 0 => sprintf('Overdue: %s (%dd)', $this->item->title, abs($days)),
            $days === 0 => sprintf('Due today: %s', $this->item->title),
            default => sprintf('Due in %dd: %s', $days, $this->item->title),
        };
    }

    private function bodyLine(): string
    {
        $days = $this->item->daysUntilDue();

        return match (true) {
            $days < 0 => sprintf('"%s" is overdue by %d day(s). Settle it to stay on track.', $this->item->title, abs($days)),
            $days === 0 => sprintf('"%s" is due today.', $this->item->title),
            default => sprintf('"%s" is due in %d day(s).', $this->item->title, $days),
        };
    }
}
