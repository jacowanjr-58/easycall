<?php

namespace App\Data\Resources;

use Spatie\LaravelData\Attributes\DataCollectionOf;
use Spatie\LaravelData\Data;
use Spatie\LaravelData\DataCollection;
use Spatie\LaravelData\Lazy;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class ProviderResourceData extends Data
{
    public function __construct(
        public int $id,
        public string $name,
        public ?string $email,
        public string $type,
        public bool $active,
        public ?array $home_calendar_connection,
        public string $created_at,
        public string $updated_at,

        #[DataCollectionOf(GroupResourceData::class)]
        public null|Lazy|DataCollection $groups,

        #[DataCollectionOf(AssignmentResourceData::class)]
        public null|Lazy|DataCollection $assignments,

        #[DataCollectionOf(VacationResourceData::class)]
        public null|Lazy|DataCollection $vacations,
    ) {}
}
