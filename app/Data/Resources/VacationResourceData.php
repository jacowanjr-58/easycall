<?php

namespace App\Data\Resources;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\Lazy;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class VacationResourceData extends Data
{
    public function __construct(
        public int $id,
        public int $provider_id,
        public string $start_at,
        public string $end_at,
        public ?string $reason,
        public string $created_at,
        public string $updated_at,

        public null|Lazy|ProviderResourceData $provider,
    ) {}
}
