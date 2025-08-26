<?php

namespace App\Data\Forms;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Attributes\Validation\Min;
use Spatie\LaravelData\Attributes\Validation\Date;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class AutofillScheduleFormData extends Data
{
    public function __construct(
        #[Required, Date]
        public string $from,
        
        #[Required, Date]
        public string $to,
        
        #[Required, Min(1)]
        public int $role_id,
        
        public ?string $algorithm = 'hybrid', // round_robin, load_balancing, preference_based, ai_optimized, hybrid
        
        public ?bool $respect_vacations = true,
        
        public ?bool $allow_conflicts = false,
        
        public ?array $ai_instructions = null, // Natural language instructions for AI
    ) {}
}
