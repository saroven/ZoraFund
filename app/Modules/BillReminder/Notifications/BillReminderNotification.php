<?php

namespace App\Modules\BillReminder\Notifications;

use App\Modules\BillReminder\Models\BillReminder;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class BillReminderNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public BillReminder $reminder
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $daysUntil = now()->startOfDay()->diffInDays($this->reminder->due_date, false);
        $subject = $daysUntil < 0
            ? "Overdue: {$this->reminder->title}"
            : ($daysUntil === 0
                ? "Due today: {$this->reminder->title}"
                : "Due in {$daysUntil} day(s): {$this->reminder->title}");

        $mail = (new MailMessage)
            ->subject($subject)
            ->line("Your bill **{$this->reminder->title}** is " .
                ($daysUntil < 0
                    ? "overdue by " . abs($daysUntil) . " day(s)"
                    : ($daysUntil === 0 ? "due today" : "due in {$daysUntil} day(s)")))
            ->line("Due Date: **{$this->reminder->due_date->format('M d, Y')}**");

        if ($this->reminder->amount) {
            $mail->line("Amount: **" . number_format($this->reminder->amount, 2) . " BDT**");
        }

        $mail->line("Frequency: **" . ucfirst($this->reminder->frequency) . "**")
            ->action('View Reminder', url('/reminders'))
            ->line('Log in to ZoraFund to view and manage your bill reminders.');

        return $mail;
    }
}
