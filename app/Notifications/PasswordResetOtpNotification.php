<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PasswordResetOtpNotification extends Notification
{
    use Queueable;

    public function __construct(
        private string $code
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('ZoraFund Password Reset Code')
            ->greeting('Hello '.$notifiable->name.',')
            ->line('You requested a password reset for your ZoraFund account.')
            ->line("Your 6-digit password reset code is: **{$this->code}**")
            ->line('This code expires in 60 minutes. If you did not request a password reset, you can safely ignore this email.');
    }
}
