<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, HasApiTokens;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'first_name',
        'last_name', 
        'email',
        'password',
        'professional_type',
        'specialty',
        'credentials',
        'years_experience',
        'is_active',
        'system_role',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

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
            'credentials' => 'array',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Get the user's full name
     */
    public function getFullNameAttribute(): string
    {
        return trim($this->first_name . ' ' . $this->last_name);
    }

    /**
     * Get the user's display name (last name for scheduling)
     */
    public function getDisplayNameAttribute(): string
    {
        return $this->last_name;
    }

    /**
     * Groups this user belongs to
     */
    public function groups()
    {
        return $this->belongsToMany(Group::class)
            ->withPivot(['role', 'can_be_scheduled', 'preferences'])
            ->withTimestamps();
    }

    /**
     * Check if user is admin of a specific group
     */
    public function isGroupAdmin(Group $group): bool
    {
        return $this->groups()
            ->where('group_id', $group->id)
            ->wherePivot('role', 'admin')
            ->exists();
    }

    /**
     * Check if user can be scheduled in a specific group
     */
    public function canBeScheduled(Group $group): bool
    {
        return $this->groups()
            ->where('group_id', $group->id)
            ->wherePivot('can_be_scheduled', true)
            ->exists();
    }

    /**
     * Get user's role in a specific group
     */
    public function roleInGroup(Group $group): ?string
    {
        $pivot = $this->groups()
            ->where('group_id', $group->id)
            ->first()?->pivot;
            
        return $pivot?->role;
    }

    /**
     * Check if user is a medical doctor (MD or DO)
     */
    public function isMD(): bool
    {
        return in_array($this->professional_type, ['MD', 'DO']);
    }

    /**
     * Check if user is an advanced practice provider (NP/PA)
     */
    public function isAPP(): bool
    {
        return in_array($this->professional_type, ['PA', 'NP']);
    }

    /**
     * Check if user can supervise APPs
     */
    public function canSuperviseAPPs(): bool
    {
        return $this->isMD() && $this->is_active;
    }

    /**
     * Get users this user prefers to be paired with in a specific role
     */
    public function pairingPreferences()
    {
        return $this->hasMany(UserPairingPreference::class);
    }

    /**
     * Get users who prefer to be paired with this user
     */
    public function preferredBy()
    {
        return $this->hasMany(UserPairingPreference::class, 'preferred_partner_id');
    }

    /**
     * Get professional type display name
     */
    public function getProfessionalTypeDisplayAttribute(): string
    {
        return match($this->professional_type) {
            'MD' => 'Medical Doctor',
            'DO' => 'Doctor of Osteopathic Medicine',
            'PA' => 'Physician Assistant',
            'NP' => 'Nurse Practitioner',
            'Admin' => 'Administrator',
            default => $this->professional_type,
        };
    }

    /**
     * Get available supervisors for this user in a group
     */
    public function getAvailableSupervisors(Group $group)
    {
        if (!$this->isAPP()) {
            return collect();
        }

        return $group->users()
            ->where('professional_type', 'md')
            ->where('supervising_provider', true)
            ->where('can_be_scheduled', true)
            ->get();
    }
}
