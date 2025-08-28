<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Role extends Model 
{
    protected $fillable = ['name', 'description'];

    public function assignments(): HasMany 
    { 
        return $this->hasMany(Assignment::class); 
    }

    /**
     * Groups that use this role
     */
    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(Group::class, 'group_role')->withTimestamps();
    }

    /**
     * User preferences for this role
     */
    public function userPreferences(): HasMany
    {
        return $this->hasMany(UserPreference::class);
    }

    /**
     * Pairing rules for this role
     */
    public function pairingRules(): HasMany
    {
        return $this->hasMany(RolePairingRule::class);
    }

    /**
     * User pairing preferences for this role
     */
    public function userPairingPreferences(): HasMany
    {
        return $this->hasMany(UserPairingPreference::class);
    }

    /**
     * Check if this role requires pairing in a specific group
     */
    public function requiresPairing(Group $group): bool
    {
        return $this->pairingRules()
            ->where('group_id', $group->id)
            ->exists();
    }

    /**
     * Get pairing rule for a specific group
     */
    public function getPairingRule(Group $group): ?RolePairingRule
    {
        return $this->pairingRules()
            ->where('group_id', $group->id)
            ->first();
    }
}
