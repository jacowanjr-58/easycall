<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Group extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'description',
        'timezone',
        'settings',
        'is_active',
    ];

    protected $casts = [
        'settings' => 'array',
        'is_active' => 'boolean',
    ];

    // Relationships
    public function users()
    {
        return $this->belongsToMany(User::class)
                    ->withPivot('role', 'is_primary_group')
                    ->withTimestamps();
    }

    public function shiftTypes()
    {
        return $this->hasMany(ShiftType::class);
    }

    public function assignments()
    {
        return $this->hasMany(Assignment::class);
    }

    public function timeOffRequests()
    {
        return $this->hasMany(TimeOffRequest::class);
    }

    public function schedulingRules()
    {
        return $this->hasMany(SchedulingRule::class);
    }

    public function holidays()
    {
        return $this->hasMany(Holiday::class);
    }

    // Helper methods
    public function admins()
    {
        return $this->users()->wherePivot('role', 'admin');
    }

    public function members()
    {
        return $this->users()->wherePivot('role', 'member');
    }

    public function schedulableUsers()
    {
        return $this->users()
                    ->wherePivotIn('role', ['admin', 'member'])
                    ->where('is_active', true);
    }
}
