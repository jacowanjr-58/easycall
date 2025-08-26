<?php

namespace App\Data\Forms;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Attributes\Validation\Email;
use Spatie\LaravelData\Attributes\Validation\Min;
use Spatie\LaravelData\Attributes\Validation\Max;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class LoginFormData extends Data
{
    public function __construct(
        #[Required, Email, Max(255)]
        public string $email,
        
        #[Required, Min(6)]
        public string $password,
        
        public bool $remember = false,
    ) {}
}
