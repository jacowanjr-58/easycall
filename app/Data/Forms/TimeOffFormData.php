<?php

namespace App\Data\Forms;

use Spatie\LaravelData\Data;
use App\Models\TimeOff;

class TimeOffFormData extends Data
{
    public function __construct(
        public int $user_id,
        public int $group_id,
        public string $type,
        public string $start_date,
        public string $end_date,
        public ?string $start_time = null,
        public ?string $end_time = null,
        public bool $is_partial_day = false,
        public ?string $reason = null,
        public ?string $notes = null,
        public bool $requires_coverage = true,
        public string $priority = 'normal',
        public bool $notify_emergency_contact = false,
        public ?array $coverage_arrangements = null,
    ) {}

    public function toModel(): TimeOff
    {
        return new TimeOff([
            'user_id' => $this->user_id,
            'group_id' => $this->group_id,
            'type' => $this->type,
            'start_date' => $this->start_date,
            'end_date' => $this->end_date,
            'start_time' => $this->start_time,
            'end_time' => $this->end_time,
            'is_partial_day' => $this->is_partial_day,
            'reason' => $this->reason,
            'notes' => $this->notes,
            'requires_coverage' => $this->requires_coverage,
            'priority' => $this->priority,
            'notify_emergency_contact' => $this->notify_emergency_contact,
            'coverage_arrangements' => $this->coverage_arrangements,
            'status' => 'pending',
        ]);
    }
}
