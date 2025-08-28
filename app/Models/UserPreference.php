<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserPreference extends Model
{
    protected $fillable = [
        'user_id',
        'group_id',
        'role_id',
        'preferences',
    ];

    protected $casts = [
        'preferences' => 'array',
    ];

    /**
     * Get the user that owns the preference
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the group this preference belongs to
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    /**
     * Get the role this preference is for (nullable for general preferences)
     */
    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    /**
     * Scope preferences for a specific user and group
     */
    public function scopeForUserAndGroup($query, $userId, $groupId)
    {
        return $query->where('user_id', $userId)->where('group_id', $groupId);
    }

    /**
     * Scope preferences for a specific role
     */
    public function scopeForRole($query, $roleId)
    {
        return $query->where('role_id', $roleId);
    }

    /**
     * Scope general preferences (no specific role)
     */
    public function scopeGeneral($query)
    {
        return $query->whereNull('role_id');
    }
}
