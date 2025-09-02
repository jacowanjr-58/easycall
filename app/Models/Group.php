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
        'time_zone',
        'default_shift_start',
        'default_shift_length_hours',
        'weekend_policy',
        'dst_policy'
    ];

    public function providers(): BelongsToMany 
    { 
        return $this->belongsToMany(Provider::class)->withTimestamps(); 
    }
    
    public function roles(): BelongsToMany 
    { 
        return $this->belongsToMany(Role::class, 'group_role')->withTimestamps();
    }

    /**
     * Assignments in this group
     */
    public function assignments(): HasMany 
    { 
        return $this->hasMany(Assignment::class); 
    }
    
    /**
     * Schedules in this group
     */
    public function schedules(): HasMany 
    { 
        return $this->hasMany(Schedule::class); 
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
            ->withPivot(['role', 'can_be_scheduled', 'preferences'])
            ->withTimestamps();
    }

    /**
     * Alias for users() - more semantic for checking membership
     */
    public function members()
    {
        return $this->users();
    }

    /**
     * Get all admins for this group
     */
    public function admins()
    {
        return $this->users()->wherePivot('role', 'admin');
    }

    /**
     * Check if a user is an admin of this group
     */
    public function isAdmin(User $user): bool
    {
        return $this->users()->wherePivot('role', 'admin')->where('user_id', $user->id)->exists();
    }

    /**
     * Get all schedulable users for this group
     */
    public function schedulableUsers()
    {
        return $this->users()->wherePivot('can_be_scheduled', true);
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
            ->where('professional_type', 'md')
            ->where('supervising_provider', true)
            ->wherePivot('can_be_scheduled', true);
    }

    /**
     * Get all APPs in this group
     */
    public function APPs()
    {
        return $this->users()
            ->where('professional_type', 'app')
            ->wherePivot('can_be_scheduled', true);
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
