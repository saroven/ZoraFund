<?php

namespace App\Models;

use App\Modules\Account\Models\Account;
use App\Modules\Billing\Traits\HasSubscription;
use App\Modules\Goal\Models\Goal;
use App\Modules\Insight\Models\Insight;
use App\Modules\Snapshot\Models\Snapshot;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\User\Models\UserDevice;
use App\Notifications\VerifyEmailNotification;
use App\Traits\HasUuid;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

#[Fillable(['name', 'email', 'password', 'google_id', 'auth_provider', 'avatar_path', 'currency', 'timezone', 'locale', 'user_change_sequence', 'email_verified_at'])]

#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasRoles, HasSubscription, HasUuid, Notifiable, SoftDeletes;

    protected $appends = ['avatar_url'];

    public function getAvatarUrlAttribute(): ?string
    {
        try {
            if (empty($this->avatar_path)) {
                return null;
            }
            if (str_starts_with($this->avatar_path, 'http')) {
                return $this->avatar_path;
            }

            return Storage::disk('public')->url($this->avatar_path);
        } catch (\Throwable) {
            return null;
        }
    }

    public function hasPassword(): bool
    {
        return ! empty($this->password);
    }

    /**
     * Determine if the user has verified their email address.
     */
    public function hasVerifiedEmail(): bool
    {
        if (! config('auth.otp_verification_required', true)) {
            return true;
        }

        return ! is_null($this->email_verified_at);
    }

    /**
     * Send the email verification notification containing 6-digit OTP code.
     */
    public function sendEmailVerificationNotification(): void
    {
        if (! config('auth.otp_verification_required', true)) {
            return;
        }

        $code = (string) random_int(100000, 999999);

        if (Schema::hasTable('email_verification_tokens')) {
            DB::table('email_verification_tokens')->updateOrInsert(
                ['email' => $this->email],
                [
                    'token' => Hash::make($code),
                    'created_at' => now(),
                ]
            );
        }

        $this->notify(new VerifyEmailNotification($code));
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_suspended' => 'boolean',
            'user_change_sequence' => 'integer',
        ];
    }

    /**
     * Retrieve the model for a bound value, including soft-deleted instances for admin routing.
     */
    public function resolveRouteBinding($value, $field = null)
    {
        return $this->withTrashed()->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    // ─── Relationships ─────────────────────────────────────

    public function accounts(): HasMany
    {
        return $this->hasMany(Account::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function goals(): HasMany
    {
        return $this->hasMany(Goal::class);
    }

    public function snapshots(): HasMany
    {
        return $this->hasMany(Snapshot::class);
    }

    public function insights(): HasMany
    {
        return $this->hasMany(Insight::class);
    }

    public function devices(): HasMany
    {
        return $this->hasMany(UserDevice::class);
    }
}
