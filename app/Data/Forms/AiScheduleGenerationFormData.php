<?php

namespace App\Data\Forms;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Attributes\Validation\DateFormat;
use Spatie\LaravelData\Attributes\Validation\After;
use Spatie\LaravelData\Attributes\Validation\Max;
use Spatie\LaravelData\Attributes\Validation\In;

class AiScheduleGenerationFormData extends Data
{
    public function __construct(
        #[Required, DateFormat('Y-m-d')]
        public string $start_date,
        
        #[Required, DateFormat('Y-m-d'), After('start_date')]
        public string $end_date,
        
        #[Required, Max(255)]
        public string $name,
        
        public ?string $description,
        
        public ?array $strategies,
        
        #[Max(1000)]
        public ?string $natural_language_prompt,
        
        public ?array $optimization_parameters,
        
        public ?bool $include_weekends,
        
        public ?bool $respect_time_offs,
        
        public ?bool $honor_preferences,
        
        public ?bool $enforce_pairing_rules,
        
        #[In(['low', 'normal', 'high'])]
        public ?string $generation_priority,
        
        public ?int $max_consecutive_days,
        
        public ?float $target_coverage_percentage,
        
        public ?array $custom_constraints,
        
        public ?bool $preview_mode,
    ) {}

    public static function rules(): array
    {
        return [
            'start_date' => ['required', 'date_format:Y-m-d', 'after:today'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after:start_date'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'strategies' => ['nullable', 'array'],
            'strategies.*' => ['string', 'in:fairness,workload,preferences,blended'],
            'natural_language_prompt' => ['nullable', 'string', 'max:1000'],
            'optimization_parameters' => ['nullable', 'array'],
            'include_weekends' => ['nullable', 'boolean'],
            'respect_time_offs' => ['nullable', 'boolean'],
            'honor_preferences' => ['nullable', 'boolean'],
            'enforce_pairing_rules' => ['nullable', 'boolean'],
            'generation_priority' => ['nullable', 'string', 'in:low,normal,high'],
            'max_consecutive_days' => ['nullable', 'integer', 'min:1', 'max:14'],
            'target_coverage_percentage' => ['nullable', 'numeric', 'min:0.1', 'max:1.0'],
            'custom_constraints' => ['nullable', 'array'],
            'preview_mode' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'start_date.after' => 'Start date must be in the future.',
            'end_date.after' => 'End date must be after start date.',
            'strategies.*.in' => 'Invalid optimization strategy selected.',
            'target_coverage_percentage.min' => 'Coverage percentage must be at least 10%.',
            'target_coverage_percentage.max' => 'Coverage percentage cannot exceed 100%.',
        ];
    }

    /**
     * Get default optimization strategies if none provided
     */
    public function getStrategies(): array
    {
        return $this->strategies ?? ['fairness', 'workload', 'preferences', 'blended'];
    }

    /**
     * Get optimization parameters with defaults
     */
    public function getOptimizationParameters(): array
    {
        $defaults = [
            'include_weekends' => $this->include_weekends ?? true,
            'respect_time_offs' => $this->respect_time_offs ?? true,
            'honor_preferences' => $this->honor_preferences ?? true,
            'enforce_pairing_rules' => $this->enforce_pairing_rules ?? true,
            'generation_priority' => $this->generation_priority ?? 'normal',
            'max_consecutive_days' => $this->max_consecutive_days ?? 7,
            'target_coverage_percentage' => $this->target_coverage_percentage ?? 1.0,
        ];

        return array_merge($defaults, $this->optimization_parameters ?? []);
    }

    /**
     * Get custom constraints with validation
     */
    public function getCustomConstraints(): array
    {
        $constraints = $this->custom_constraints ?? [];
        
        // Validate and sanitize custom constraints
        $validConstraints = [];
        foreach ($constraints as $key => $value) {
            if (is_string($key) && !empty($key)) {
                $validConstraints[$key] = $value;
            }
        }
        
        return $validConstraints;
    }

    /**
     * Check if this is a preview generation
     */
    public function isPreviewMode(): bool
    {
        return $this->preview_mode ?? false;
    }

    /**
     * Get generation metadata
     */
    public function getGenerationMetadata(): array
    {
        return [
            'date_range' => [
                'start' => $this->start_date,
                'end' => $this->end_date,
                'duration_days' => \Carbon\Carbon::parse($this->start_date)->diffInDays(\Carbon\Carbon::parse($this->end_date)) + 1,
            ],
            'strategies' => $this->getStrategies(),
            'parameters' => $this->getOptimizationParameters(),
            'constraints' => $this->getCustomConstraints(),
            'has_natural_prompt' => !empty($this->natural_language_prompt),
            'prompt_length' => strlen($this->natural_language_prompt ?? ''),
            'preview_mode' => $this->isPreviewMode(),
        ];
    }

    /**
     * Validate the date range is reasonable
     */
    public function validateDateRange(): array
    {
        $startDate = \Carbon\Carbon::parse($this->start_date);
        $endDate = \Carbon\Carbon::parse($this->end_date);
        $durationDays = $startDate->diffInDays($endDate) + 1;
        
        $warnings = [];
        
        if ($durationDays > 90) {
            $warnings[] = 'Long schedule periods (>90 days) may take significant time to generate and optimize.';
        }
        
        if ($durationDays < 7) {
            $warnings[] = 'Short schedule periods (<7 days) may not provide enough data for meaningful optimization.';
        }
        
        if ($startDate->isWeekend() && !$this->include_weekends) {
            $warnings[] = 'Start date is a weekend but weekend inclusion is disabled.';
        }
        
        return $warnings;
    }

    /**
     * Get a summary of the generation request
     */
    public function getSummary(): string
    {
        $durationDays = \Carbon\Carbon::parse($this->start_date)->diffInDays(\Carbon\Carbon::parse($this->end_date)) + 1;
        $strategiesCount = count($this->getStrategies());
        
        $summary = "Generate {$strategiesCount} schedule" . ($strategiesCount > 1 ? 's' : '') . 
                   " for {$durationDays} day" . ($durationDays > 1 ? 's' : '') .
                   " ({$this->start_date} to {$this->end_date})";
        
        if ($this->natural_language_prompt) {
            $summary .= " with custom requirements: \"" . substr($this->natural_language_prompt, 0, 50) . 
                       (strlen($this->natural_language_prompt) > 50 ? '...' : '') . "\"";
        }
        
        return $summary;
    }
}
