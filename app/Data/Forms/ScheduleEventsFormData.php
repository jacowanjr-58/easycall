<?php

namespace App\Data\Forms;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class ScheduleEventsFormData extends Data
{
    public function __construct(
        #[Required]
        public array $events,
    ) {}
    
    public static function rules(): array
    {
        return [
            'events' => ['required', 'array'],
            'events.*.id' => ['nullable', 'integer'],
            'events.*.role_id' => ['required', 'integer', 'min:1'],
            'events.*.provider_id' => ['required', 'integer', 'min:1'],
            'events.*.start_at' => ['required', 'date'],
            'events.*.end_at' => ['required', 'date'],
            'events.*.source' => ['nullable', 'string'],
            'events.*.notes' => ['nullable', 'string'],
        ];
    }
}
