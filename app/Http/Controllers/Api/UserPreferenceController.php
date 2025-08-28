<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Models\Role;
use App\Models\UserPreference;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class UserPreferenceController extends Controller
{
    /**
     * Get user's preferences for a specific group
     * Returns preferences organized by role
     */
    public function index(Group $group)
    {
        $user = Auth::user();
        
        // Verify user has access to this group
        if (!$user->groups->contains($group->id)) {
            return response()->json(['message' => 'Access denied'], 403);
        }

        // Get all roles available in this group
        $groupRoles = $group->roles()->get();
        
        // Get user's preferences for each role in this group
        $preferences = UserPreference::where('user_id', $user->id)
            ->where('group_id', $group->id)
            ->get()
            ->keyBy('role_id');

        // Structure the response by role
        $rolePreferences = [];
        foreach ($groupRoles as $role) {
            $rolePreference = $preferences->get($role->id);
            
            $rolePreferences[] = [
                'role_id' => $role->id,
                'role_name' => $role->name,
                'preferences' => $rolePreference ? $rolePreference->preferences : $this->getDefaultPreferences(),
                'has_preferences' => $rolePreference !== null,
            ];
        }

        // Also get general group preferences (role_id = null)
        $generalPreference = $preferences->get(null);
        
        return response()->json([
            'group_id' => $group->id,
            'group_name' => $group->name,
            'general_preferences' => $generalPreference ? $generalPreference->preferences : $this->getDefaultPreferences(),
            'role_preferences' => $rolePreferences,
        ]);
    }

    /**
     * Save user's preferences for a specific role in a group
     */
    public function store(Request $request, Group $group)
    {
        $user = Auth::user();
        
        // Verify user has access to this group
        if (!$user->groups->contains($group->id)) {
            return response()->json(['message' => 'Access denied'], 403);
        }

        $request->validate([
            'role_id' => 'nullable|exists:roles,id',
            'preferences' => 'required|array',
            'preferences.willing_to_serve' => 'required|boolean',
            'preferences.contact_methods' => 'array',
            'preferences.availability_hours' => 'array',
            'preferences.escalation_rules' => 'array',
            'preferences.special_instructions' => 'string|nullable',
            'preferences.workload_preference' => 'integer|min:0|max:200',
            'preferences.max_consecutive_days' => 'integer|min:1|max:14',
            'preferences.min_hours_between_shifts' => 'integer|min:4|max:72',
            'preferences.preferred_shift_length' => 'integer|min:4|max:24',
            'preferences.avoid_weekends' => 'boolean',
            'preferences.avoid_holidays' => 'boolean',
            'preferences.ai_optimization_enabled' => 'boolean',
            'preferences.notification_preferences' => 'array',
            'preferences.opt_out_reason' => 'string|nullable',
        ]);

        // If role_id is provided, verify the role belongs to this group
        if ($request->role_id) {
            $role = Role::find($request->role_id);
            if (!$group->roles->contains($role->id)) {
                return response()->json(['message' => 'Role not available in this group'], 422);
            }
        }

        // Update or create preferences
        $preferences = $request->preferences;
        
        // If user is opting out of a role, clear other preferences but keep the opt-out choice
        if (!$preferences['willing_to_serve'] && $request->role_id) {
            $preferences = [
                'willing_to_serve' => false,
                'opt_out_reason' => $preferences['opt_out_reason'] ?? 'User opted out of this role',
                'contact_methods' => [],
                'availability_hours' => [],
                'escalation_rules' => [],
                'special_instructions' => null,
                'workload_preference' => 0,
                'max_consecutive_days' => 1,
                'min_hours_between_shifts' => 24,
                'preferred_shift_length' => 8,
                'avoid_weekends' => true,
                'avoid_holidays' => true,
                'ai_optimization_enabled' => false,
                'notification_preferences' => [],
            ];
        }

        $preference = UserPreference::updateOrCreate(
            [
                'user_id' => $user->id,
                'group_id' => $group->id,
                'role_id' => $request->role_id, // null for general preferences
            ],
            [
                'preferences' => $preferences,
            ]
        );

        $message = $request->role_id 
            ? ($preferences['willing_to_serve'] 
                ? 'Role-specific preferences saved successfully' 
                : 'Successfully opted out of this role'
            )
            : 'General preferences saved successfully';

        return response()->json([
            'message' => $message,
            'preference' => [
                'id' => $preference->id,
                'role_id' => $preference->role_id,
                'preferences' => $preference->preferences,
            ]
        ]);
    }

    /**
     * Get default preferences structure
     */
    private function getDefaultPreferences(): array
    {
        return [
            // Contact & Communication
            'contact_methods' => [],
            'willing_to_serve' => true,
            'availability_hours' => [
                'all_day' => true,
                'start_time' => '07:00',
                'end_time' => '19:00',
            ],
            'escalation_rules' => [
                'max_response_time_minutes' => 15,
                'escalate_after_attempts' => 2,
                'preferred_escalation_method' => 'phone',
            ],
            'special_instructions' => '',
            
            // Scheduling Preferences
            'workload_preference' => 100, // 0-200, 100 = normal load
            'max_consecutive_days' => 3,
            'min_hours_between_shifts' => 12,
            'preferred_shift_length' => 24,
            'avoid_weekends' => false,
            'avoid_holidays' => true,
            'availability_constraints' => [],
            
            // AI & Notifications
            'ai_optimization_enabled' => true,
            'ai_learning_consent' => false,
            'notification_preferences' => [
                'schedule_changes' => true,
                'assignment_reminders' => true,
                'conflict_alerts' => true,
            ],
            
            // Medical-specific
            'ideal_shifts_per_month' => 16,
            'preferred_days_of_week' => [1, 2, 3, 4, 5], // Monday-Friday
            'maximum_consecutive_days' => 5,
            'minimum_days_off_between_stretches' => 2,
            'prefer_day_shifts' => true,
            'prefer_night_shifts' => false,
            'willing_to_work_weekends' => true,
            'willing_to_work_holidays' => false,
            'monthly_weekend_limit' => 6,
            'custom_notes' => '',
        ];
    }

    /**
     * Delete preferences for a specific role
     */
    public function destroy(Group $group, Role $role)
    {
        $user = Auth::user();
        
        // Verify user has access to this group
        if (!$user->groups->contains($group->id)) {
            return response()->json(['message' => 'Access denied'], 403);
        }

        // Verify role belongs to this group
        if (!$group->roles->contains($role->id)) {
            return response()->json(['message' => 'Role not available in this group'], 422);
        }

        $deleted = UserPreference::where('user_id', $user->id)
            ->where('group_id', $group->id)
            ->where('role_id', $role->id)
            ->delete();

        return response()->json([
            'message' => $deleted ? 'Role preferences deleted successfully' : 'No preferences found to delete'
        ]);
    }

    /**
     * Get group roles for preference setup
     */
    public function getRoles(Group $group)
    {
        $user = Auth::user();
        
        // Verify user has access to this group
        if (!$user->groups->contains($group->id)) {
            return response()->json(['message' => 'Access denied'], 403);
        }

        $roles = $group->roles()->get(['id', 'name']);
        
        return response()->json([
            'group_id' => $group->id,
            'group_name' => $group->name,
            'roles' => $roles,
        ]);
    }
}
