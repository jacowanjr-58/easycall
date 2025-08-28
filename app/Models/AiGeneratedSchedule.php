<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Carbon\Carbon;

class AiGeneratedSchedule extends Model
{
    protected $fillable = [
        'group_id',
        'created_by',
        'name',
        'description',
        'start_date',
        'end_date',
        'status',
        'optimization_strategy',
        'optimization_parameters',
        'ai_prompt',
        'generation_context',
        'schedule_data',
        'shift_assignments',
        'overall_score',
        'fairness_score',
        'preference_score',
        'workload_score',
        'coverage_score',
        'constraint_score',
        'detailed_metrics',
        'conflicts',
        'warnings',
        'has_conflicts',
        'overwrites_existing',
        'generation_time_ms',
        'ai_model_used',
        'ai_usage_stats',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'optimization_parameters' => 'array',
        'generation_context' => 'array',
        'schedule_data' => 'array',
        'shift_assignments' => 'array',
        'overall_score' => 'decimal:2',
        'fairness_score' => 'decimal:2',
        'preference_score' => 'decimal:2',
        'workload_score' => 'decimal:2',
        'coverage_score' => 'decimal:2',
        'constraint_score' => 'decimal:2',
        'detailed_metrics' => 'array',
        'conflicts' => 'array',
        'warnings' => 'array',
        'has_conflicts' => 'boolean',
        'overwrites_existing' => 'boolean',
        'ai_usage_stats' => 'array',
    ];

    protected $appends = [
        'duration_days',
        'score_breakdown',
        'optimization_summary',
    ];

    // Constants
    const STATUS_DRAFT = 'draft';
    const STATUS_PUBLISHED = 'published';
    const STATUS_ARCHIVED = 'archived';

    const STRATEGY_FAIRNESS = 'fairness';
    const STRATEGY_WORKLOAD = 'workload';
    const STRATEGY_PREFERENCES = 'preferences';
    const STRATEGY_BLENDED = 'blended';

    // Relationships
    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    // Scopes
    public function scopeDraft(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_DRAFT);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_PUBLISHED);
    }

    public function scopeByStrategy(Builder $query, string $strategy): Builder
    {
        return $query->where('optimization_strategy', $strategy);
    }

    public function scopeForDateRange(Builder $query, $startDate, $endDate): Builder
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

    public function scopeHighScore(Builder $query, float $minScore = 80.0): Builder
    {
        return $query->where('overall_score', '>=', $minScore);
    }

    // Accessors
    public function getDurationDaysAttribute(): int
    {
        return Carbon::parse($this->start_date)->diffInDays(Carbon::parse($this->end_date)) + 1;
    }

    public function getScoreBreakdownAttribute(): array
    {
        return [
            'overall' => $this->overall_score,
            'fairness' => $this->fairness_score,
            'preferences' => $this->preference_score,
            'workload' => $this->workload_score,
            'coverage' => $this->coverage_score,
            'constraints' => $this->constraint_score,
        ];
    }

    public function getOptimizationSummaryAttribute(): string
    {
        $strategy = ucfirst($this->optimization_strategy);
        $score = number_format($this->overall_score, 1);
        return "{$strategy} optimization (Score: {$score}/100)";
    }

    // Methods
    public function publish(): bool
    {
        if ($this->has_conflicts) {
            return false; // Cannot publish schedules with conflicts
        }

        $this->status = self::STATUS_PUBLISHED;
        return $this->save();
    }

    public function archive(): bool
    {
        $this->status = self::STATUS_ARCHIVED;
        return $this->save();
    }

    public function duplicate(string $newName = null): self
    {
        $attributes = $this->toArray();
        unset($attributes['id'], $attributes['created_at'], $attributes['updated_at']);
        
        $attributes['name'] = $newName ?? $this->name . ' (Copy)';
        $attributes['status'] = self::STATUS_DRAFT;
        
        return self::create($attributes);
    }

    public function getConflictSummary(): array
    {
        if (!$this->has_conflicts || !$this->conflicts) {
            return [];
        }

        $summary = [];
        foreach ($this->conflicts as $conflict) {
            $type = $conflict['type'] ?? 'unknown';
            $summary[$type] = ($summary[$type] ?? 0) + 1;
        }

        return $summary;
    }

    public function getPerformanceMetrics(): array
    {
        return [
            'generation_time' => $this->generation_time_ms ? $this->generation_time_ms . 'ms' : 'N/A',
            'ai_model' => $this->ai_model_used ?? 'N/A',
            'token_usage' => $this->ai_usage_stats['total_tokens'] ?? 'N/A',
            'estimated_cost' => $this->ai_usage_stats['estimated_cost'] ?? 'N/A',
        ];
    }

    public function hasHighQuality(): bool
    {
        return $this->overall_score >= 85.0;
    }

    public function needsReview(): bool
    {
        return $this->has_conflicts || $this->overall_score < 70.0;
    }

    public function canBePublished(): bool
    {
        return !$this->has_conflicts && $this->status === self::STATUS_DRAFT;
    }
}
