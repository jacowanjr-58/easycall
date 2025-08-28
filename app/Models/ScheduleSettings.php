<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ScheduleSettings extends Model
{
    protected $fillable = [
        'group_id',
        'name',
        'description',
        'is_active',
        'is_default',
        'general_settings',
        'shift_rules',
        'assignment_rules',
        'automation_settings',
        'notification_settings',
        'approval_workflow',
        'reporting_config',
        'last_modified_at',
        'last_modified_by',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_default' => 'boolean',
        'general_settings' => 'array',
        'shift_rules' => 'array',
        'assignment_rules' => 'array',
        'automation_settings' => 'array',
        'notification_settings' => 'array',
        'approval_workflow' => 'array',
        'reporting_config' => 'array',
        'last_modified_at' => 'datetime',
    ];

    /**
     * Get the group that owns the schedule settings
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    /**
     * Get the user who last modified these settings
     */
    public function lastModifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'last_modified_by');
    }

    /**
     * Get default settings structure
     */
    public static function getDefaultSettings(): array
    {
        return [
            'general_settings' => [
                'time_zone' => 'America/New_York',
                'default_shift_start' => '07:00',
                'default_shift_duration' => 24, // hours
                'weekend_policy' => 'fri_sat_sun', // normal|split|fri_sat_sun
                'holiday_policy' => 'rotation',
                'dst_policy' => 'utc',
                'allow_overlapping_shifts' => false,
                'require_shift_handoff' => true,
                'min_advance_notice_hours' => 24,
            ],
            'shift_rules' => [
                'max_consecutive_days' => 5,
                'min_hours_between_shifts' => 12,
                'max_shifts_per_month' => 20,
                'weekend_shift_limits' => [
                    'max_per_month' => 6,
                    'requires_approval' => false,
                ],
                'holiday_shift_limits' => [
                    'max_per_year' => 4,
                    'requires_approval' => true,
                ],
                'call_schedule_rules' => [
                    'max_call_shifts_per_month' => 8,
                    'min_days_between_call' => 3,
                ],
            ],
            'assignment_rules' => [
                'auto_assign_enabled' => true,
                'preferred_assignment_method' => 'hybrid', // round_robin, load_balancing, preference_based, ai_optimized, hybrid
                'respect_user_preferences' => true,
                'respect_time_off_requests' => true,
                'allow_preference_overrides' => false,
                'require_supervisor_approval' => false,
                'pairing_requirements' => [
                    'app_md_pairing_required' => true,
                    'strict_pairing_enforcement' => false,
                ],
            ],
            'automation_settings' => [
                'ai_scheduling_enabled' => true,
                'auto_fill_enabled' => true,
                'conflict_resolution' => 'automatic', // automatic, manual, hybrid
                'fairness_algorithm_weight' => 60, // 0-100, balance between fairness and preferences
                'learning_enabled' => true,
                'optimization_frequency' => 'weekly', // daily, weekly, monthly
                'notification_automation' => [
                    'send_assignment_confirmations' => true,
                    'send_reminder_notifications' => true,
                    'send_conflict_alerts' => true,
                ],
            ],
            'notification_settings' => [
                'assignment_notifications' => [
                    'enabled' => true,
                    'advance_notice_days' => 3,
                    'methods' => ['email', 'sms'],
                ],
                'schedule_change_notifications' => [
                    'enabled' => true,
                    'immediate_notification' => true,
                    'methods' => ['email', 'push'],
                ],
                'conflict_notifications' => [
                    'enabled' => true,
                    'escalation_enabled' => true,
                    'escalation_delay_hours' => 2,
                ],
                'reminder_notifications' => [
                    'enabled' => true,
                    'reminder_hours_before' => [24, 4, 1],
                ],
            ],
            'approval_workflow' => [
                'require_approval_for' => [
                    'schedule_changes' => false,
                    'holiday_assignments' => true,
                    'overtime_shifts' => true,
                    'weekend_assignments' => false,
                ],
                'approval_chain' => [
                    'primary_approver' => 'group_admin',
                    'backup_approver' => 'senior_provider',
                    'auto_approve_after_hours' => 24,
                ],
                'delegation_settings' => [
                    'allow_delegation' => true,
                    'max_delegation_days' => 14,
                ],
            ],
            'reporting_config' => [
                'generate_monthly_reports' => true,
                'include_metrics' => [
                    'workload_distribution',
                    'preference_satisfaction',
                    'conflict_resolution',
                    'coverage_analysis',
                ],
                'report_recipients' => ['group_admin'],
                'automated_insights' => true,
                'export_formats' => ['pdf', 'excel'],
                'retention_months' => 12,
            ],
        ];
    }

    /**
     * Apply these settings as the default for the group
     */
    public function makeDefault(): void
    {
        // Remove default flag from other settings in this group
        self::where('group_id', $this->group_id)
            ->where('id', '!=', $this->id)
            ->update(['is_default' => false]);

        // Set this as default
        $this->update(['is_default' => true]);
    }

    /**
     * Get effective settings by merging with defaults
     */
    public function getEffectiveSettings(): array
    {
        $defaults = self::getDefaultSettings();
        return array_merge_recursive($defaults, [
            'general_settings' => $this->general_settings ?? [],
            'shift_rules' => $this->shift_rules ?? [],
            'assignment_rules' => $this->assignment_rules ?? [],
            'automation_settings' => $this->automation_settings ?? [],
            'notification_settings' => $this->notification_settings ?? [],
            'approval_workflow' => $this->approval_workflow ?? [],
            'reporting_config' => $this->reporting_config ?? [],
        ]);
    }
}
