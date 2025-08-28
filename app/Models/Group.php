<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Group extends Model 
{
    protected $fillable = [
        'name',
        'description',
        'timezone',
        'default_shift_start',
        'default_shift_length_hours',
        'weekend_policy',
        'dst_policy',
        'settings',
        'is_active'
    ];

    public function roles(): HasMany 
    { 
        return $this->hasMany(Role::class);
    }

    /**
     * Assignments in this group
     */
    public function assignments(): HasMany 
    { 
        return $this->hasMany(Assignment::class); 
    }
    
    public function rules(): HasOne 
    { 
        return $this->hasOne(Rule::class); 
    }

    /**
     * User preferences for this group
     */
    public function userPreferences()
    {
        return $this->hasMany(UserPreference::class);
    }

    /**
     * Users who belong to this group
     */
    public function users()
    {
        return $this->belongsToMany(User::class)
            ->withPivot(['role_in_group', 'is_primary_group', 'is_active'])
            ->withTimestamps();
    }

    /**
     * Get all admins for this group
     */
    public function admins()
    {
        return $this->users()->wherePivot('role_in_group', 'admin');
    }

    /**
     * Get all schedulable users for this group
     */
    public function schedulableUsers()
    {
        return $this->users()->wherePivot('is_active', true);
    }

    /**
     * Role pairing rules for this group
     */
    public function rolePairingRules()
    {
        return $this->hasMany(RolePairingRule::class);
    }

    /**
     * User pairing preferences in this group
     */
    public function userPairingPreferences()
    {
        return $this->hasMany(UserPairingPreference::class);
    }

    /**
     * Get all MDs who can supervise in this group
     */
    public function supervisingMDs()
    {
        return $this->users()
            ->where('professional_type', 'MD')
            ->where('system_role', 'provider')
            ->wherePivot('is_active', true);
    }

    /**
     * Get all APPs in this group
     */
    public function APPs()
    {
        return $this->users()
            ->whereIn('professional_type', ['PA', 'NP'])
            ->wherePivot('is_active', true);
    }

    /**
     * Check if a role requires pairing in this group
     */
    public function roleRequiresPairing(Role $role): bool
    {
        return $this->rolePairingRules()
            ->where('role_id', $role->id)
            ->exists();
    }
}
