<?php

namespace App\Data\Resources;

use App\Models\AiGeneratedSchedule;
use Spatie\LaravelData\Data;
use Carbon\Carbon;

class AiScheduleResourceData extends Data
{
    public function __construct(
        public int $id,
        public int $group_id,
        public string $group_name,
        public int $created_by,
        public string $creator_name,
        public string $name,
        public ?string $description,
        public string $start_date,
        public string $end_date,
        public int $duration_days,
        public string $status,
        public string $status_label,
        public string $optimization_strategy,
        public string $optimization_summary,
        public array $optimization_parameters,
        public ?string $ai_prompt,
        public array $generation_context,
        public array $schedule_data,
        public array $shift_assignments,
        public float $overall_score,
        public float $fairness_score,
        public float $preference_score,
        public float $workload_score,
        public float $coverage_score,
        public float $constraint_score,
        public array $score_breakdown,
        public array $detailed_metrics,
        public ?array $conflicts,
        public ?array $warnings,
        public bool $has_conflicts,
        public bool $overwrites_existing,
        public ?int $generation_time_ms,
        public ?string $ai_model_used,
        public ?array $ai_usage_stats,
        public array $performance_metrics,
        public bool $can_be_published,
        public bool $needs_review,
        public bool $has_high_quality,
        public string $created_at,
        public string $updated_at,
    ) {}

    public static function fromModel(AiGeneratedSchedule $schedule): self
    {
        return new self(
            id: $schedule->id,
            group_id: $schedule->group_id,
            group_name: $schedule->group?->name ?? 'Unknown Group',
            created_by: $schedule->created_by,
            creator_name: $schedule->creator?->name ?? 'Unknown User',
            name: $schedule->name,
            description: $schedule->description,
            start_date: $schedule->start_date->format('Y-m-d'),
            end_date: $schedule->end_date->format('Y-m-d'),
            duration_days: $schedule->duration_days,
            status: $schedule->status,
            status_label: ucfirst($schedule->status),
            optimization_strategy: $schedule->optimization_strategy,
            optimization_summary: $schedule->optimization_summary,
            optimization_parameters: $schedule->optimization_parameters ?? [],
            ai_prompt: $schedule->ai_prompt,
            generation_context: $schedule->generation_context ?? [],
            schedule_data: $schedule->schedule_data ?? [],
            shift_assignments: $schedule->shift_assignments ?? [],
            overall_score: (float) $schedule->overall_score,
            fairness_score: (float) $schedule->fairness_score,
            preference_score: (float) $schedule->preference_score,
            workload_score: (float) $schedule->workload_score,
            coverage_score: (float) $schedule->coverage_score,
            constraint_score: (float) $schedule->constraint_score,
            score_breakdown: $schedule->score_breakdown,
            detailed_metrics: $schedule->detailed_metrics ?? [],
            conflicts: $schedule->conflicts,
            warnings: $schedule->warnings,
            has_conflicts: $schedule->has_conflicts,
            overwrites_existing: $schedule->overwrites_existing,
            generation_time_ms: $schedule->generation_time_ms,
            ai_model_used: $schedule->ai_model_used,
            ai_usage_stats: $schedule->ai_usage_stats,
            performance_metrics: $schedule->getPerformanceMetrics(),
            can_be_published: $schedule->canBePublished(),
            needs_review: $schedule->needsReview(),
            has_high_quality: $schedule->hasHighQuality(),
            created_at: $schedule->created_at->toISOString(),
            updated_at: $schedule->updated_at->toISOString(),
        );
    }

    /**
     * Get a simplified version for lists
     */
    public function simplified(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'optimization_strategy' => $this->optimization_strategy,
            'overall_score' => $this->overall_score,
            'status' => $this->status,
            'duration_days' => $this->duration_days,
            'has_conflicts' => $this->has_conflicts,
            'can_be_published' => $this->can_be_published,
            'created_at' => $this->created_at,
        ];
    }

    /**
     * Get score summary for quick overview
     */
    public function scoresSummary(): array
    {
        return [
            'overall' => $this->overall_score,
            'breakdown' => $this->score_breakdown,
            'quality_indicators' => [
                'high_quality' => $this->has_high_quality,
                'needs_review' => $this->needs_review,
                'has_conflicts' => $this->has_conflicts,
            ]
        ];
    }

    /**
     * Get metadata about the AI generation process
     */
    public function generationMetadata(): array
    {
        return [
            'strategy' => $this->optimization_strategy,
            'parameters' => $this->optimization_parameters,
            'ai_prompt' => $this->ai_prompt,
            'performance' => $this->performance_metrics,
            'model_used' => $this->ai_model_used,
            'generation_time' => $this->generation_time_ms ? $this->generation_time_ms . 'ms' : null,
        ];
    }
}
