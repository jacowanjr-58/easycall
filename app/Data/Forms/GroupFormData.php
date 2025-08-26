<?php

namespace App\Data\Forms;

use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Attributes\Validation\StringType;
use Spatie\LaravelData\Attributes\Validation\Min;
use Spatie\LaravelData\Attributes\Validation\Max;
use Spatie\LaravelData\Attributes\Validation\In;
use Spatie\LaravelData\Data;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;
use App\Models\Group;

#[TypeScript]
class GroupFormData extends Data
{
    public function __construct(
        #[Required, StringType, Min(1), Max(255)]
        public string $name,

        #[Required, StringType]
        public string $time_zone,

        #[Required, StringType]
        public string $default_shift_start,

        #[Required, Min(1), Max(24)]
        public int $default_shift_length_hours,

        #[Required, In(['include', 'exclude', 'optional'])]
        public string $weekend_policy,

        #[Required, In(['auto', 'manual'])]
        public string $dst_policy,
    ) {}

    public function toModel(): Group
    {
        return new Group([
            'name' => $this->name,
            'time_zone' => $this->time_zone,
            'default_shift_start' => $this->default_shift_start,
            'default_shift_length_hours' => $this->default_shift_length_hours,
            'weekend_policy' => $this->weekend_policy,
            'dst_policy' => $this->dst_policy,
        ]);
    }

    public function updateModel(Group $group): Group
    {
        $group->fill([
            'name' => $this->name,
            'time_zone' => $this->time_zone,
            'default_shift_start' => $this->default_shift_start,
            'default_shift_length_hours' => $this->default_shift_length_hours,
            'weekend_policy' => $this->weekend_policy,
            'dst_policy' => $this->dst_policy,
        ]);

        return $group;
    }
}
