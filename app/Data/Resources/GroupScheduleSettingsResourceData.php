<?php

namespace App\Data\Resources;

use Spatie\LaravelData\Data;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;
use App\Models\Group;

#[TypeScript]
class GroupScheduleSettingsResourceData extends Data
{
    public function __construct(
        public int $id,
        public string $name,
        public ?string $description,
        
        // Schedule Configuration
        public string $time_zone,
        public string $dst_policy,
        public string $default_shift_start,
        public int $default_shift_length_hours,
        public string $weekend_policy,
        
        // Rules
        public int $max_consecutive_days,
        public int $min_gap_hours,
        public int $holiday_rotation_years,
        public bool $allow_back_to_back,
        public bool $auto_assign_backup,
        public bool $require_role_coverage,
        
        // Notifications
        public bool $notify_assignments,
        public bool $notify_changes,
        public int $notification_lead_hours,
        
        // AI Settings
        public bool $ai_optimization_enabled,
        public bool $auto_fill_gaps,
        public string $fairness_algorithm,
        
        // Complex Data
        public array $role_requirements,
        public array $shift_templates,
        public array $custom_rules,
        
        // Statistics
        public int $active_roles_count,
        public int $total_users_count,
        public int $schedulable_users_count,
        
        // Timestamps
        public string $created_at,
        public string $updated_at,
    ) {}
    
    public static function fromGroup(Group $group): self
    {
        $rules = $group->rules?->data ?? [];
        
        return new self(
            id: $group->id,
            name: $group->name,
            description: $group->description,
            
            // Schedule Configuration
            time_zone: $group->time_zone ?? 'America/New_York',
            dst_policy: $group->dst_policy ?? 'follow_dst',
            default_shift_start: $group->default_shift_start ?? '07:00',
            default_shift_length_hours: $group->default_shift_length_hours ?? 24,
            weekend_policy: $group->weekend_policy ?? 'fri_sat_sun',
            
            // Rules from rules table
            max_consecutive_days: $rules['max_consecutive_days'] ?? 3,
            min_gap_hours: $rules['min_gap_hours'] ?? 12,
            holiday_rotation_years: $rules['holiday_rotation_years'] ?? 2,
            allow_back_to_back: $rules['allow_back_to_back'] ?? false,
            auto_assign_backup: $rules['auto_assign_backup'] ?? true,
            require_role_coverage: $rules['require_role_coverage'] ?? true,
            
            // Notifications
            notify_assignments: $rules['notifications']['assignments'] ?? true,
            notify_changes: $rules['notifications']['changes'] ?? true,
            notification_lead_hours: $rules['notifications']['lead_hours'] ?? 24,
            
            // AI Settings
            ai_optimization_enabled: $rules['ai_settings']['optimization_enabled'] ?? true,
            auto_fill_gaps: $rules['ai_settings']['auto_fill_gaps'] ?? false,
            fairness_algorithm: $rules['ai_settings']['fairness_algorithm'] ?? 'balanced',
            
            // Complex Data
            role_requirements: $rules['roles'] ?? [],
            shift_templates: $rules['shift_templates'] ?? [],
            custom_rules: $rules['custom_rules'] ?? [],
            
            // Statistics
            active_roles_count: $group->roles()->count(),
            total_users_count: $group->users()->count(),
            schedulable_users_count: $group->schedulableUsers()->count(),
            
            // Timestamps
            created_at: $group->created_at->toISOString(),
            updated_at: $group->updated_at->toISOString(),
        );
    }
}
