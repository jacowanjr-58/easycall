<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Carbon\Carbon;

class TimeOff extends Model
{
    protected $fillable = [
        'user_id',
        'group_id',
        'type',
        'start_date',
        'end_date',
        'start_time',
        'end_time',
        'is_partial_day',
        'reason',
        'notes',
        'status',
        'priority',
        'coverage_provider_id',
        'coverage_notes',
        'approved_by',
        'approved_at',
        'denied_reason',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'start_time' => 'datetime:H:i',
        'end_time' => 'datetime:H:i',
        'is_partial_day' => 'boolean',
        'approved_at' => 'datetime',
    ];

    protected $appends = [
        'status_label',
        'priority_label',
        'type_label',
        'duration_display',
    ];

    // Constants
    const STATUS_PENDING = 'pending';
    const STATUS_APPROVED = 'approved';
    const STATUS_DENIED = 'denied';
    const STATUS_CANCELLED = 'cancelled';

    const PRIORITY_LOW = 'low';
    const PRIORITY_NORMAL = 'normal';
    const PRIORITY_HIGH = 'high';
    const PRIORITY_URGENT = 'urgent';

    const TYPE_VACATION = 'vacation';
    const TYPE_SICK = 'sick';
    const TYPE_PERSONAL = 'personal';
    const TYPE_BEREAVEMENT = 'bereavement';
    const TYPE_MATERNITY = 'maternity';
    const TYPE_PATERNITY = 'paternity';
    const TYPE_JURY_DUTY = 'jury_duty';
    const TYPE_MILITARY = 'military';
    const TYPE_EDUCATION = 'education';
    const TYPE_OTHER = 'other';

    // Relationships
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function coverageProvider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'coverage_provider_id');
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    // Scopes
    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_PENDING);
    }

    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_APPROVED);
    }

    public function scopeDenied(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_DENIED);
    }

    public function scopeCancelled(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_CANCELLED);
    }

    public function scopeOverlapping(Builder $query, $startDate, $endDate): Builder
    {
        return $query->where(function ($q) use ($startDate, $endDate) {
            $q->whereBetween('start_date', [$startDate, $endDate])
              ->orWhereBetween('end_date', [$startDate, $endDate])
              ->orWhere(function ($q2) use ($startDate, $endDate) {
                  $q2->where('start_date', '<=', $startDate)
                     ->where('end_date', '>=', $endDate);
              });
        });
    }

    // Accessors
    public function getStatusLabelAttribute(): string
    {
        return match($this->status) {
            self::STATUS_PENDING => 'Pending',
            self::STATUS_APPROVED => 'Approved',
            self::STATUS_DENIED => 'Denied',
            self::STATUS_CANCELLED => 'Cancelled',
            default => 'Unknown'
        };
    }

    public function getPriorityLabelAttribute(): string
    {
        return match($this->priority) {
            self::PRIORITY_LOW => 'Low',
            self::PRIORITY_NORMAL => 'Normal',
            self::PRIORITY_HIGH => 'High',
            self::PRIORITY_URGENT => 'Urgent',
            default => 'Normal'
        };
    }

    public function getTypeLabelAttribute(): string
    {
        return match($this->type) {
            self::TYPE_VACATION => 'Vacation',
            self::TYPE_SICK => 'Sick Leave',
            self::TYPE_PERSONAL => 'Personal Leave',
            self::TYPE_BEREAVEMENT => 'Bereavement',
            self::TYPE_MATERNITY => 'Maternity Leave',
            self::TYPE_PATERNITY => 'Paternity Leave',
            self::TYPE_JURY_DUTY => 'Jury Duty',
            self::TYPE_MILITARY => 'Military Leave',
            self::TYPE_EDUCATION => 'Education Leave',
            self::TYPE_OTHER => 'Other',
            default => 'Unknown'
        };
    }

    public function getDurationDisplayAttribute(): string
    {
        if ($this->is_partial_day) {
            return "Partial day ({$this->start_time->format('H:i')} - {$this->end_time->format('H:i')})";
        }

        $start = Carbon::parse($this->start_date);
        $end = Carbon::parse($this->end_date);
        $days = $start->diffInDays($end) + 1;

        return $days === 1 ? '1 day' : "{$days} days";
    }

    // Methods
    public function approve(User $approver): bool
    {
        $this->status = self::STATUS_APPROVED;
        $this->approved_by = $approver->id;
        $this->approved_at = now();
        
        return $this->save();
    }

    public function deny(User $approver, string $reason): bool
    {
        $this->status = self::STATUS_DENIED;
        $this->approved_by = $approver->id;
        $this->approved_at = now();
        $this->denied_reason = $reason;
        
        return $this->save();
    }

    public function cancel(): bool
    {
        $this->status = self::STATUS_CANCELLED;
        
        return $this->save();
    }

    public function canBeModified(): bool
    {
        return in_array($this->status, [self::STATUS_PENDING, self::STATUS_APPROVED]);
    }

    public function canBeCancelled(): bool
    {
        return in_array($this->status, [self::STATUS_PENDING, self::STATUS_APPROVED]);
    }

    public function isPending(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }

    public function isApproved(): bool
    {
        return $this->status === self::STATUS_APPROVED;
    }

    public function isDenied(): bool
    {
        return $this->status === self::STATUS_DENIED;
    }

    public function isCancelled(): bool
    {
        return $this->status === self::STATUS_CANCELLED;
    }
}
