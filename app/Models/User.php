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
        'name',
        'email',
        'password',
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
        ];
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
}
