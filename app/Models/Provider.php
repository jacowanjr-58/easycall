<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Provider extends Model 
{
    protected $fillable = [
        'name',
        'email',
        'type',
        'active',
        'home_calendar_connection'
    ];

    protected $casts = [
        'active' => 'boolean',
        'home_calendar_connection' => 'encrypted:array'
    ];

    public function groups(): BelongsToMany 
    { 
        return $this->belongsToMany(Group::class)->withTimestamps(); 
    }
    
    public function assignments(): HasMany 
    { 
        return $this->hasMany(Assignment::class); 
    }
    
    public function vacations(): HasMany 
    { 
        return $this->hasMany(Vacation::class); 
    }
}
