<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Models\User;
use App\Models\Role;
use App\Models\UserPreference;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AdminPreferenceController extends Controller
{
    /**
     * Get all users and their preferences for a group (Admin only)
     */
    public function index(Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        // Get all users in this group with their preferences
        $users = $group->users()
            ->with(['userPreferences' => function ($query) use ($group) {
                $query->where('group_id', $group->id);
            }])
            ->orderBy('name')
            ->get();

        // Get all roles for this group
        $roles = $group->roles()->orderBy('name')->get();

        $userData = $users->map(function ($user) use ($group, $roles) {
            $userRole = $user->roleInGroup($group);
            $canBeScheduled = $user->canBeScheduled($group);
            
            // Get preferences for each role
            $rolePreferences = [];
            foreach ($roles as $role) {
                $preference = $user->userPreferences
                    ->where('group_id', $group->id)
                    ->where('role_id', $role->id)
                    ->first();
                
                $rolePreferences[$role->id] = [
                    'role_name' => $role->name,
                    'has_preferences' => $preference !== null,
                    'willing_to_serve' => $preference?->preferences['willing_to_serve'] ?? false,
                    'contact_methods' => $preference?->preferences['contact_methods'] ?? [],
                    'availability' => $preference?->preferences['availability'] ?? [],
                    'escalation_rules' => $preference?->preferences['escalation_rules'] ?? [],
                ];
            }

            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'group_role' => $userRole,
                'can_be_scheduled' => $canBeScheduled,
                'role_preferences' => $rolePreferences,
            ];
        });

        return response()->json([
            'group_id' => $group->id,
            'group_name' => $group->name,
            'roles' => $roles->map(function ($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                ];
            }),
            'users' => $userData,
        ]);
    }

    /**
     * Update user's role-specific preferences (Admin only)
     */
    public function updateUserPreferences(Request $request, Group $group, User $targetUser)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        // Verify target user is in this group
        if (!$targetUser->groups->contains($group->id)) {
            return response()->json(['message' => 'User not found in this group'], 404);
        }

        $request->validate([
            'role_id' => 'required|exists:roles,id',
            'preferences' => 'required|array',
            'preferences.willing_to_serve' => 'required|boolean',
            'preferences.contact_methods' => 'array',
            'preferences.contact_methods.*.type' => 'string|in:phone,text,pager,other',
            'preferences.contact_methods.*.value' => 'string|max:255',
            'preferences.contact_methods.*.is_primary' => 'boolean',
            'preferences.availability' => 'array',
            'preferences.escalation_rules' => 'array',
        ]);

        // Verify role belongs to this group
        $role = Role::findOrFail($request->role_id);
        if (!$group->roles->contains($role->id)) {
            return response()->json(['message' => 'Role not found in this group'], 404);
        }

        // Get or create user preference
        $userPreference = UserPreference::updateOrCreate(
            [
                'user_id' => $targetUser->id,
                'group_id' => $group->id,
                'role_id' => $role->id,
            ],
            [
                'preferences' => $request->preferences,
            ]
        );

        return response()->json([
            'message' => 'User preferences updated successfully',
            'user_preference' => [
                'id' => $userPreference->id,
                'user_name' => $targetUser->name,
                'role_name' => $role->name,
                'preferences' => $userPreference->preferences,
                'updated_at' => $userPreference->updated_at,
            ]
        ]);
    }

    /**
     * Bulk update user group settings (Admin only)
     */
    public function updateUserGroupSettings(Request $request, Group $group, User $targetUser)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        // Verify target user is in this group
        if (!$targetUser->groups->contains($group->id)) {
            return response()->json(['message' => 'User not found in this group'], 404);
        }

        $request->validate([
            'group_role' => 'string|in:admin,member',
            'can_be_scheduled' => 'boolean',
        ]);

        // Update user's pivot data
        $targetUser->groups()->updateExistingPivot($group->id, [
            'role' => $request->input('group_role', $targetUser->roleInGroup($group)),
            'can_be_scheduled' => $request->input('can_be_scheduled', $targetUser->canBeScheduled($group)),
        ]);

        return response()->json([
            'message' => 'User group settings updated successfully',
            'user' => [
                'id' => $targetUser->id,
                'name' => $targetUser->name,
                'group_role' => $targetUser->roleInGroup($group),
                'can_be_scheduled' => $targetUser->canBeScheduled($group),
            ]
        ]);
    }

    /**
     * Delete user's role preferences (Admin only)
     */
    public function deleteUserPreferences(Group $group, User $targetUser, Role $role)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        // Verify target user is in this group
        if (!$targetUser->groups->contains($group->id)) {
            return response()->json(['message' => 'User not found in this group'], 404);
        }

        // Verify role belongs to this group
        if (!$group->roles->contains($role->id)) {
            return response()->json(['message' => 'Role not found in this group'], 404);
        }

        // Find and delete preference
        $userPreference = UserPreference::where([
            'user_id' => $targetUser->id,
            'group_id' => $group->id,
            'role_id' => $role->id,
        ])->first();

        if ($userPreference) {
            $userPreference->delete();
            return response()->json([
                'message' => 'User role preferences deleted successfully'
            ]);
        }

        return response()->json([
            'message' => 'No preferences found to delete'
        ], 404);
    }

    /**
     * Copy preferences from one role to another for a user (Admin only)
     */
    public function copyPreferences(Request $request, Group $group, User $targetUser)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $request->validate([
            'source_role_id' => 'required|exists:roles,id',
            'target_role_id' => 'required|exists:roles,id',
        ]);

        $sourceRole = Role::findOrFail($request->source_role_id);
        $targetRole = Role::findOrFail($request->target_role_id);

        // Verify roles belong to this group
        if (!$group->roles->contains($sourceRole->id) || !$group->roles->contains($targetRole->id)) {
            return response()->json(['message' => 'One or both roles not found in this group'], 404);
        }

        // Get source preferences
        $sourcePreference = UserPreference::where([
            'user_id' => $targetUser->id,
            'group_id' => $group->id,
            'role_id' => $sourceRole->id,
        ])->first();

        if (!$sourcePreference) {
            return response()->json(['message' => 'Source preferences not found'], 404);
        }

        // Copy to target role
        $targetPreference = UserPreference::updateOrCreate(
            [
                'user_id' => $targetUser->id,
                'group_id' => $group->id,
                'role_id' => $targetRole->id,
            ],
            [
                'preferences' => $sourcePreference->preferences,
            ]
        );

        return response()->json([
            'message' => 'Preferences copied successfully',
            'source_role' => $sourceRole->name,
            'target_role' => $targetRole->name,
            'copied_preferences' => $targetPreference->preferences,
        ]);
    }
}
