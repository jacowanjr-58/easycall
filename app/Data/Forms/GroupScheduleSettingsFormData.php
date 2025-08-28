<?php

namespace App\Data\Forms;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Attributes\Validation\Min;
use Spatie\LaravelData\Attributes\Validation\Max;
use Spatie\LaravelData\Attributes\Validation\In;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class GroupScheduleSettingsFormData extends Data
{
    public function __construct(
        // Basic Group Schedule Settings
        #[Required]
        public string $name,
        
        public ?string $description = null,
        
        // Time Zone and DST Policy
        #[Required]
        public string $time_zone = 'America/New_York',
        
        #[In(['standard', 'follow_dst', 'ignore_dst'])]
        public string $dst_policy = 'follow_dst',
        
        // Default Shift Configuration
        #[Required]
        public string $default_shift_start = '07:00',
        
        #[Required, Min(1), Max(48)]
        public int $default_shift_length_hours = 24,
        
        // Weekend Policy
        #[In(['fri_sat_sun', 'sat_sun', 'sun_only', 'no_weekends'])]
        public string $weekend_policy = 'fri_sat_sun',
        
        // Schedule Rules
        #[Min(1), Max(14)]
        public int $max_consecutive_days = 3,
        
        #[Min(1), Max(72)]
        public int $min_gap_hours = 12,
        
        #[Min(1), Max(5)]
        public int $holiday_rotation_years = 2,
        
        // Advanced Settings
        public bool $allow_back_to_back = false,
        
        public bool $auto_assign_backup = true,
        
        public bool $require_role_coverage = true,
        
        // Notification Settings
        public bool $notify_assignments = true,
        
        public bool $notify_changes = true,
        
        #[Min(1), Max(168)]
        public int $notification_lead_hours = 24,
        
        // AI and Automation
        public bool $ai_optimization_enabled = true,
        
        public bool $auto_fill_gaps = false,
        
        #[In(['strict', 'balanced', 'flexible'])]
        public string $fairness_algorithm = 'balanced',
        
        // Custom Configuration
        public ?array $custom_rules = null,
        
        public ?array $role_requirements = null,
        
        public ?array $shift_templates = null,
    ) {}
    
    /**
     * Create default shift templates based on configuration
     */
    public function getDefaultShiftTemplates(): array
    {
        return [
            [
                'name' => 'Standard Call',
                'start_time' => $this->default_shift_start,
                'duration_hours' => $this->default_shift_length_hours,
                'days' => 'mon,tue,wed,thu,fri,sat,sun',
                'weekend_policy_override' => null,
            ],
            [
                'name' => 'Weekend Call',
                'start_time' => $this->default_shift_start,
                'duration_hours' => $this->default_shift_length_hours,
                'days' => 'fri,sat,sun',
                'weekend_policy_override' => 'weekend_only',
            ],
            [
                'name' => 'Weekday Call',
                'start_time' => $this->default_shift_start,
                'duration_hours' => $this->default_shift_length_hours,
                'days' => 'mon,tue,wed,thu,fri',
                'weekend_policy_override' => 'no_weekends',
            ],
        ];
    }
    
    /**
     * Get default role requirements based on medical practice standards
     */
    public function getDefaultRoleRequirements(): array
    {
        return [
            'Primary' => [
                'eligible_types' => ['MD', 'DO'],
                'min_experience_years' => 0,
                'required_certifications' => [],
                'supervising_required' => false,
                'weight' => 2,
                'backup_roles' => ['Backup'],
            ],
            'Assistant' => [
                'eligible_types' => ['MD', 'DO', 'PA', 'NP'],
                'min_experience_years' => 0,
                'required_certifications' => [],
                'supervising_required' => true,
                'weight' => 1,
                'backup_roles' => [],
                'requires_pairing_with' => 'Primary',
            ],
            'Backup' => [
                'eligible_types' => ['MD', 'DO'],
                'min_experience_years' => 1,
                'required_certifications' => [],
                'supervising_required' => false,
                'weight' => 1,
                'backup_roles' => [],
            ],
        ];
    }
    
    /**
     * Convert to array for storage in rules table
     */
    public function toRulesData(): array
    {
        return [
            'shift' => [
                'start' => $this->default_shift_start,
                'length_hours' => $this->default_shift_length_hours,
            ],
            'weekend_policy' => $this->weekend_policy,
            'max_consecutive_days' => $this->max_consecutive_days,
            'min_gap_hours' => $this->min_gap_hours,
            'holiday_rotation_years' => $this->holiday_rotation_years,
            'allow_back_to_back' => $this->allow_back_to_back,
            'auto_assign_backup' => $this->auto_assign_backup,
            'require_role_coverage' => $this->require_role_coverage,
            'notifications' => [
                'assignments' => $this->notify_assignments,
                'changes' => $this->notify_changes,
                'lead_hours' => $this->notification_lead_hours,
            ],
            'ai_settings' => [
                'optimization_enabled' => $this->ai_optimization_enabled,
                'auto_fill_gaps' => $this->auto_fill_gaps,
                'fairness_algorithm' => $this->fairness_algorithm,
            ],
            'roles' => $this->role_requirements ?? $this->getDefaultRoleRequirements(),
            'custom_rules' => $this->custom_rules ?? [],
            'shift_templates' => $this->shift_templates ?? $this->getDefaultShiftTemplates(),
        ];
    }
}
