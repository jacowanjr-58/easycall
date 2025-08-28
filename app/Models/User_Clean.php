<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'first_name',
        'last_name', 
        'email',
        'password',
        'user_type',
        'specialty',
        'years_experience',
        'license_number',
        'credentials',
        'is_active',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'credentials' => 'array',
        'is_active' => 'boolean',
    ];

    // Relationships
    public function groups()
    {
        return $this->belongsToMany(Group::class)
                    ->withPivot('role', 'is_primary_group')
                    ->withTimestamps();
    }

    public function assignments()
    {
        return $this->hasMany(Assignment::class);
    }

    public function timeOffRequests()
    {
        return $this->hasMany(TimeOffRequest::class);
    }

    public function preferences()
    {
        return $this->hasMany(UserPreference::class);
    }

    public function swapRequests()
    {
        return $this->hasMany(SwapRequest::class, 'requesting_user_id');
    }

    public function receivedSwapRequests()
    {
        return $this->hasMany(SwapRequest::class, 'target_user_id');
    }

    // Helper methods
    public function getFullNameAttribute(): string
    {
        return $this->first_name . ' ' . $this->last_name;
    }

    public function getLastNameAttribute(): string
    {
        return $this->attributes['last_name'];
    }

    public function isPrimaryGroup(Group $group): bool
    {
        $pivot = $this->groups()->where('group_id', $group->id)->first();
        return $pivot?->pivot->is_primary_group ?? false;
    }

    public function roleInGroup(Group $group): ?string
    {
        $pivot = $this->groups()->where('group_id', $group->id)->first();
        return $pivot?->pivot->role;
    }

    public function isGroupAdmin(Group $group): bool
    {
        return $this->roleInGroup($group) === 'admin';
    }

    public function canBeScheduled(Group $group): bool
    {
        $role = $this->roleInGroup($group);
        return in_array($role, ['admin', 'member']) && $this->is_active;
    }

    public function isSuperAdmin(): bool
    {
        return $this->user_type === 'super_admin';
    }

    public function isProvider(): bool
    {
        return in_array($this->user_type, ['provider_md', 'provider_do']);
    }

    public function isApp(): bool
    {
        return in_array($this->user_type, ['app_pa', 'app_np']);
    }

    public function getUserTypeDisplayAttribute(): string
    {
        return match($this->user_type) {
            'super_admin' => 'Super Admin',
            'group_admin' => 'Group Admin',
            'provider_md' => 'MD',
            'provider_do' => 'DO', 
            'app_pa' => 'PA',
            'app_np' => 'NP',
            default => 'Unknown'
        };
    }
}
