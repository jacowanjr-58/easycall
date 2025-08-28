<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Models\Rule;
use App\Models\User;
use App\Data\Forms\GroupScheduleSettingsFormData;
use App\Data\Resources\GroupScheduleSettingsResourceData;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class GroupScheduleSettingsController extends Controller
{
    /**
     * Get schedule settings for a group (Admin only)
     */
    public function show(Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        return response()->json([
            'settings' => GroupScheduleSettingsResourceData::fromGroup($group),
        ]);
    }

    /**
     * Update schedule settings for a group (Admin only)
     */
    public function update(GroupScheduleSettingsFormData $data, Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        DB::transaction(function () use ($data, $group) {
            // Update basic group settings
            $group->update([
                'name' => $data->name,
                'description' => $data->description,
                'time_zone' => $data->time_zone,
                'dst_policy' => $data->dst_policy,
                'default_shift_start' => $data->default_shift_start,
                'default_shift_length_hours' => $data->default_shift_length_hours,
                'weekend_policy' => $data->weekend_policy,
            ]);

            // Update or create rules
            Rule::updateOrCreate(
                ['group_id' => $group->id],
                ['data' => $data->toRulesData()]
            );
        });

        return response()->json([
            'settings' => GroupScheduleSettingsResourceData::fromGroup($group->fresh()),
            'message' => 'Schedule settings updated successfully'
        ]);
    }

    /**
     * Get shift templates for a group (Admin only)
     */
    public function getShiftTemplates(Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $rules = $group->rules?->data ?? [];
        $shiftTemplates = $rules['shift_templates'] ?? [];

        return response()->json([
            'group_id' => $group->id,
            'group_name' => $group->name,
            'shift_templates' => $shiftTemplates,
        ]);
    }

    /**
     * Update shift templates for a group (Admin only)
     */
    public function updateShiftTemplates(Request $request, Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $request->validate([
            'shift_templates' => 'required|array',
            'shift_templates.*.name' => 'required|string|max:255',
            'shift_templates.*.start_time' => 'required|date_format:H:i',
            'shift_templates.*.duration_hours' => 'required|integer|min:1|max:48',
            'shift_templates.*.days' => 'required|string',
            'shift_templates.*.weekend_policy_override' => 'nullable|string',
        ]);

        $rule = Rule::firstOrCreate(['group_id' => $group->id]);
        $currentData = $rule->data ?? [];
        $currentData['shift_templates'] = $request->shift_templates;
        $rule->data = $currentData;
        $rule->save();

        return response()->json([
            'shift_templates' => $request->shift_templates,
            'message' => 'Shift templates updated successfully'
        ]);
    }

    /**
     * Get role requirements for a group (Admin only)
     */
    public function getRoleRequirements(Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $rules = $group->rules?->data ?? [];
        $roleRequirements = $rules['roles'] ?? [];

        return response()->json([
            'group_id' => $group->id,
            'group_name' => $group->name,
            'role_requirements' => $roleRequirements,
            'available_roles' => $group->roles()->get(['id', 'name']),
        ]);
    }

    /**
     * Update role requirements for a group (Admin only)
     */
    public function updateRoleRequirements(Request $request, Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $request->validate([
            'role_requirements' => 'required|array',
            'role_requirements.*.eligible_types' => 'required|array',
            'role_requirements.*.eligible_types.*' => 'string|in:MD,DO,PA,NP,RN',
            'role_requirements.*.min_experience_years' => 'integer|min:0|max:50',
            'role_requirements.*.required_certifications' => 'array',
            'role_requirements.*.supervising_required' => 'boolean',
            'role_requirements.*.weight' => 'integer|min:1|max:10',
        ]);

        $rule = Rule::firstOrCreate(['group_id' => $group->id]);
        $currentData = $rule->data ?? [];
        $currentData['roles'] = $request->role_requirements;
        $rule->data = $currentData;
        $rule->save();

        return response()->json([
            'role_requirements' => $request->role_requirements,
            'message' => 'Role requirements updated successfully'
        ]);
    }

    /**
     * Reset to default settings (Admin only)
     */
    public function resetToDefaults(Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        DB::transaction(function () use ($group) {
            // Reset group to defaults
            $group->update([
                'time_zone' => 'America/New_York',
                'dst_policy' => 'follow_dst',
                'default_shift_start' => '07:00',
                'default_shift_length_hours' => 24,
                'weekend_policy' => 'fri_sat_sun',
            ]);

            // Create default form data and reset rules
            $defaultData = new GroupScheduleSettingsFormData(
                name: $group->name,
                description: $group->description
            );

            Rule::updateOrCreate(
                ['group_id' => $group->id],
                ['data' => $defaultData->toRulesData()]
            );
        });

        return response()->json([
            'settings' => GroupScheduleSettingsResourceData::fromGroup($group->fresh()),
            'message' => 'Settings reset to defaults successfully'
        ]);
    }

    /**
     * Validate settings configuration (Admin only)
     */
    public function validateSettings(GroupScheduleSettingsFormData $data, Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $issues = [];
        $warnings = [];

        // Check if there are enough schedulable users for roles
        $schedulableCount = $group->schedulableUsers()->count();
        $roleCount = count($data->role_requirements ?? $data->getDefaultRoleRequirements());
        
        if ($schedulableCount < $roleCount) {
            $warnings[] = "You have {$roleCount} roles but only {$schedulableCount} schedulable users. Consider adding more users or reducing roles.";
        }

        // Check if shift length is reasonable
        if ($data->default_shift_length_hours > 24) {
            $warnings[] = "Shift length of {$data->default_shift_length_hours} hours exceeds 24 hours. Ensure this complies with labor regulations.";
        }

        // Check if minimum gap is reasonable
        if ($data->min_gap_hours < 8) {
            $warnings[] = "Minimum gap of {$data->min_gap_hours} hours may not provide adequate rest between shifts.";
        }

        // Check consecutive days limit
        if ($data->max_consecutive_days > 7) {
            $warnings[] = "Maximum consecutive days of {$data->max_consecutive_days} may lead to provider burnout.";
        }

        return response()->json([
            'valid' => empty($issues),
            'issues' => $issues,
            'warnings' => $warnings,
            'recommendations' => $this->getRecommendations($data, $group),
        ]);
    }

    /**
     * Get configuration recommendations
     */
    private function getRecommendations(GroupScheduleSettingsFormData $data, Group $group): array
    {
        $recommendations = [];

        // AI optimization
        if (!$data->ai_optimization_enabled) {
            $recommendations[] = "Enable AI optimization for better schedule fairness and preference matching.";
        }

        // Auto-fill gaps
        if (!$data->auto_fill_gaps) {
            $recommendations[] = "Consider enabling auto-fill gaps to reduce manual scheduling work.";
        }

        // Role coverage
        if (!$data->require_role_coverage) {
            $recommendations[] = "Requiring role coverage ensures all necessary positions are filled.";
        }

        return $recommendations;
    }
}
