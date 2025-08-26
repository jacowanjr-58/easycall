<?php

namespace App\Data\Forms;

use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Attributes\Validation\StringType;
use Spatie\LaravelData\Attributes\Validation\Email;
use Spatie\LaravelData\Attributes\Validation\Min;
use Spatie\LaravelData\Attributes\Validation\Max;
use Spatie\LaravelData\Attributes\Validation\Exists;
use Spatie\LaravelData\Data;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;
use App\Models\Provider;

#[TypeScript]
class ProviderFormData extends Data
{
    public function __construct(
        #[Required, StringType, Min(1), Max(255)]
        public string $name,

        #[Required, Email, Max(255)]
        public string $email,

        #[StringType, Max(20)]
        public ?string $phone = null,

        #[StringType, Max(500)]
        public ?string $specialty = null,

        #[Required, Exists('groups', 'id')]
        public int $group_id,

        public bool $is_active = true,
    ) {}

    public function toModel(): Provider
    {
        return new Provider([
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'specialty' => $this->specialty,
            'group_id' => $this->group_id,
            'is_active' => $this->is_active,
        ]);
    }

    public function updateModel(Provider $provider): Provider
    {
        $provider->fill([
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'specialty' => $this->specialty,
            'group_id' => $this->group_id,
            'is_active' => $this->is_active,
        ]);

        return $provider;
    }
}
