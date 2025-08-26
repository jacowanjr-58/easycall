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
    ) {}
}
