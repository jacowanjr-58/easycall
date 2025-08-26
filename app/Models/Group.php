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
    
    public function roles(): HasMany 
    { 
        return $this->hasMany(Role::class); 
    }
    
    public function assignments(): HasMany 
    { 
        return $this->hasMany(Assignment::class); 
    }
    
    public function rules(): HasOne 
    { 
        return $this->hasOne(Rule::class); 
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
     * Get all admins for this group
     */
    public function admins()
    {
        return $this->users()->wherePivot('role', 'admin');
    }

    /**
     * Get all schedulable users for this group
     */
    public function schedulableUsers()
    {
        return $this->users()->wherePivot('can_be_scheduled', true);
    }
}
