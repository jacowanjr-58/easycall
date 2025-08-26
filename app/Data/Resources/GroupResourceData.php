<?php

namespace App\Data\Resources;

use Spatie\LaravelData\Attributes\DataCollectionOf;
use Spatie\LaravelData\Data;
use Spatie\LaravelData\DataCollection;
use Spatie\LaravelData\Lazy;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class GroupResourceData extends Data
{
    public function __construct(
        public int $id,
        public string $name,
        public string $time_zone,
        public string $default_shift_start,
        public int $default_shift_length_hours,
        public string $weekend_policy,
        public string $dst_policy,
        public string $created_at,
        public string $updated_at,

        #[DataCollectionOf(ProviderResourceData::class)]
        public null|Lazy|DataCollection $providers,

        #[DataCollectionOf(AssignmentResourceData::class)]
        public null|Lazy|DataCollection $assignments,

        public null|Lazy|RuleResourceData $rules,
    ) {}
}
