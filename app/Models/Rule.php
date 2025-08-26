<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Rule extends Model 
{
    protected $fillable = ['group_id', 'data'];

    protected $casts = [
        'data' => 'array'
    ];

    public function group(): BelongsTo 
    { 
        return $this->belongsTo(Group::class); 
    }
}
