<?php

namespace App\Data\Forms;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class UserPreferenceFormData extends Data
{
    public function __construct(
        #[Required]
        public int $group_id,
        
        public array $scheduling_preferences = [
            'preferred_days' => [], // [0,1,2,3,4,5,6] - days of week
            'avoided_days' => [],
            'preferred_times' => [], // ['morning', 'evening', 'night']
            'max_consecutive_days' => 7,
            'min_days_between_shifts' => 1,
            'weekend_preference' => 'neutral', // 'prefer', 'avoid', 'neutral'
            'holiday_preference' => 'neutral',
        ],
        
        public ?array $availability_constraints = [
            'unavailable_dates' => [], // ['2025-12-25', '2025-01-01']
            'recurring_unavailable' => [], // [{'day': 'Sunday', 'time': 'morning'}]
        ],
        
        public int $workload_preference = 100, // 0-200, 100 = normal
        
        public ?array $ai_settings = [
            'allow_ai_suggestions' => true,
            'ai_optimization_level' => 'medium', // 'low', 'medium', 'high'
            'natural_language_instructions' => null,
        ],
    ) {}
}
