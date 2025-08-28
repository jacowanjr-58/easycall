<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RolePairingRule extends Model
{
    protected $fillable = [
        'group_id',
        'role_id',
        'requires_pairing_with',
        'pairing_method',
        'max_pairs_per_supervisor',
        'strict_pairing',
        'pairing_preferences',
    ];

    protected $casts = [
        'strict_pairing' => 'boolean',
        'pairing_preferences' => 'array',
    ];

    /**
     * Get the group this pairing rule belongs to
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    /**
     * Get the role this pairing rule applies to
     */
    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    /**
     * Check if this rule requires pairing with MDs
     */
    public function requiresMD(): bool
    {
        return $this->requires_pairing_with === 'md';
    }

    /**
     * Check if this rule requires pairing with APPs
     */
    public function requiresAPP(): bool
    {
        return $this->requires_pairing_with === 'app';
    }

    /**
     * Get the display name for the required pairing type
     */
    public function getRequiredPairingDisplayAttribute(): string
    {
        return match($this->requires_pairing_with) {
            'md' => 'Medical Doctor',
            'app' => 'Advanced Practice Provider',
            'rn' => 'Registered Nurse',
            default => ucwords(str_replace('_', ' ', $this->requires_pairing_with)),
        };
    }
}
