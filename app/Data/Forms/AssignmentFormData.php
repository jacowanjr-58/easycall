<?php

namespace App\Data\Forms;

use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Attributes\Validation\Date;
use Spatie\LaravelData\Attributes\Validation\Exists;
use Spatie\LaravelData\Attributes\Validation\Min;
use Spatie\LaravelData\Data;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;
use App\Models\Assignment;

#[TypeScript]
class AssignmentFormData extends Data
{
    public function __construct(
        #[Required, Exists('groups', 'id')]
        public int $group_id,

        #[Required, Exists('providers', 'id')]
        public int $provider_id,

        #[Required, Exists('roles', 'id')]
        public int $role_id,

        #[Required, Date]
        public string $date,

        #[Required]
        public string $shift_start,

        #[Required, Min(1)]
        public int $shift_length_hours,

        public ?string $notes = null,
    ) {}

    public function toModel(): Assignment
    {
        return new Assignment([
            'group_id' => $this->group_id,
            'provider_id' => $this->provider_id,
            'role_id' => $this->role_id,
            'date' => $this->date,
            'shift_start' => $this->shift_start,
            'shift_length_hours' => $this->shift_length_hours,
            'notes' => $this->notes,
        ]);
    }

    public function updateModel(Assignment $assignment): Assignment
    {
        $assignment->fill([
            'group_id' => $this->group_id,
            'provider_id' => $this->provider_id,
            'role_id' => $this->role_id,
            'date' => $this->date,
            'shift_start' => $this->shift_start,
            'shift_length_hours' => $this->shift_length_hours,
            'notes' => $this->notes,
        ]);

        return $assignment;
    }
}
