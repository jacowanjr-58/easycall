<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Assignment extends Model 
{
    protected $fillable = [
        'group_id',
        'role_id',
        'user_id',
        'date',
        'shift_start',
        'shift_length_hours',
        'status',
        'source',
        'uid',
        'notes'
    ];

    protected $casts = [
        'date' => 'date',
        'status' => 'string',
    ];

    public function group(): BelongsTo 
    { 
        return $this->belongsTo(Group::class); 
    } 
    
    public function user(): BelongsTo 
    { 
        return $this->belongsTo(User::class); 
    } 
    
    public function role(): BelongsTo 
    { 
        return $this->belongsTo(Role::class); 
    }

    // Alias for backward compatibility
    public function provider(): BelongsTo 
    { 
        return $this->user(); 
    } 
}
