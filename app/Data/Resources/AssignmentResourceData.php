<?php

namespace App\Data\Resources;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\Lazy;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class AssignmentResourceData extends Data
{
    public function __construct(
        public int $id,
        public int $group_id,
        public int $role_id,
        public int $provider_id,
        public string $date,
        public string $shift_start,
        public int $shift_length_hours,
        public ?string $uid,
        public ?string $notes,
        public string $created_at,
        public string $updated_at,

        public null|Lazy|GroupResourceData $group,
        public null|Lazy|RoleResourceData $role,
        public null|Lazy|ProviderResourceData $provider,
    ) {}
}
