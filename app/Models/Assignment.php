<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Assignment extends Model 
{
    protected $fillable = [
        'group_id',
        'role_id',
        'provider_id',
        'start_at',
        'end_at',
        'source',
        'uid',
        'notes'
    ];

    protected $casts = [
        'start_at' => 'datetime',
        'end_at' => 'datetime'
    ];

    public function group(): BelongsTo 
    { 
        return $this->belongsTo(Group::class); 
    } 
    
    public function provider(): BelongsTo 
    { 
        return $this->belongsTo(Provider::class); 
    } 
    
    public function role(): BelongsTo 
    { 
        return $this->belongsTo(Role::class); 
    } 
}
