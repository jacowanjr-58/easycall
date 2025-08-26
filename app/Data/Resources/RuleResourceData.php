<?php

namespace App\Data\Resources;

use Spatie\LaravelData\Data;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class RuleResourceData extends Data
{
    public function __construct(
        public int $id,
        public int $group_id,
        public array $data,
        public string $created_at,
        public string $updated_at,
    ) {}
}
