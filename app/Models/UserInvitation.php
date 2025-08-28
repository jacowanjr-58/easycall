<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Carbon\Carbon;

class UserInvitation extends Model
{
    use HasFactory;

    protected $fillable = [
        'email',
        'name',
        'token',
        'invited_by_user_id',
        'group_id',
        'role_in_group',
        'can_be_scheduled',
        'professional_type',
        'license_number',
        'specialty',
        'certifications',
        'years_experience',
        'supervising_provider',
        'expires_at',
        'accepted_at',
        'accepted_by_user_id',
        'admin_notes',
    ];

    protected $casts = [
        'certifications' => 'array',
        'can_be_scheduled' => 'boolean',
        'supervising_provider' => 'boolean',
        'expires_at' => 'datetime',
        'accepted_at' => 'datetime',
    ];

    public function invitedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by_user_id');
    }

    public function acceptedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'accepted_by_user_id');
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function isExpired(): bool
    {
        return $this->expires_at->isPast();
    }

    public function isAccepted(): bool
    {
        return !is_null($this->accepted_at);
    }

    public function isPending(): bool
    {
        return !$this->isAccepted() && !$this->isExpired();
    }

    public function scopePending($query)
    {
        return $query->whereNull('accepted_at')
                    ->where('expires_at', '>', now());
    }

    public function scopeExpired($query)
    {
        return $query->whereNull('accepted_at')
                    ->where('expires_at', '<=', now());
    }

    public function scopeAccepted($query)
    {
        return $query->whereNotNull('accepted_at');
    }

    public function getExpiresInDaysAttribute(): int
    {
        if ($this->isExpired()) {
            return 0;
        }
        
        return (int) $this->expires_at->diffInDays(now());
    }

    public function generateToken(): string
    {
        return hash('sha256', $this->email . now()->timestamp . rand());
    }

    public static function createInvitation(array $data): self
    {
        $invitation = new self($data);
        $invitation->token = $invitation->generateToken();
        $invitation->expires_at = now()->addDays(7); // 7 day expiration
        $invitation->save();
        
        return $invitation;
    }
}
