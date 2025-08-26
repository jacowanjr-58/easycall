<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Vacation extends Model 
{
    protected $fillable = [
        'provider_id',
        'start_at',
        'end_at',
        'reason'
    ];

    protected $casts = [
        'start_at' => 'datetime',
        'end_at' => 'datetime'
    ];

    public function provider(): BelongsTo 
    { 
        return $this->belongsTo(Provider::class); 
    }
}
