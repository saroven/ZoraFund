<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\URL;

class VerifyEmailNotification extends Notification
{
    use Queueable;

    public function __construct(public ?string $otp = null) {}

    /**
     * Get the notification's delivery channels.
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Build the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $verificationUrl = $this->verificationUrl($notifiable);

        $mailMessage = (new MailMessage)
            ->subject('Verify Your Email Address - '.config('app.name', 'ZoraFund'))
            ->greeting('Hello '.($notifiable->name ?? 'User').'!')
            ->line('Thank you for joining '.config('app.name', 'ZoraFund').'.');

        if ($this->otp) {
            $mailMessage
                ->line('Your 6-digit email verification code is:')
                ->line('# '.$this->otp)
                ->line('Enter this 6-digit code in the mobile application to complete verification.');
        }

        return $mailMessage
            ->action('Verify Email Address', $verificationUrl)
            ->line('Alternatively, click the button above to verify directly in your web browser.')
            ->line('If you did not create an account, no further action is required.');
    }

    /**
     * Get the verification URL for the given notifiable.
     */
    protected function verificationUrl(object $notifiable): string
    {
        return URL::temporarySignedRoute(
            'verification.verify',
            Carbon::now()->addMinutes(Config::get('auth.verification.expire', 60)),
            [
                'id' => $notifiable->getKey(),
                'hash' => sha1($notifiable->getEmailForVerification()),
            ]
        );
    }
}
