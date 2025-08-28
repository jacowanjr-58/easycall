<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserPairingPreference extends Model
{
    protected $fillable = [
        'user_id',
        'group_id',
        'role_id',
        'preferred_partner_id',
        'preference_rank',
        'relationship_type',
        'notes',
    ];

    /**
     * Get the user who has this preference
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the group this preference applies to
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    /**
     * Get the role this preference applies to
     */
    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    /**
     * Get the preferred partner user
     */
    public function preferredPartner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'preferred_partner_id');
    }

    /**
     * Scope to get preferences ordered by rank
     */
    public function scopeOrderedByPreference($query)
    {
        return $query->orderBy('preference_rank');
    }

    /**
     * Scope to get preferences for a specific role
     */
    public function scopeForRole($query, $roleId)
    {
        return $query->where('role_id', $roleId);
    }
}
