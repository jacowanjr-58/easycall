<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Models\Role;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class GroupRoleController extends Controller
{
    /**
     * Get all roles for a specific group
     */
    public function index(Group $group)
    {
        $user = Auth::user();
        
        // Verify user has access to this group
        if (!$user->groups->contains($group->id)) {
            return response()->json(['message' => 'Access denied'], 403);
        }

        $roles = $group->roles()->orderBy('name')->get();
        
        return response()->json([
            'group_id' => $group->id,
            'group_name' => $group->name,
            'roles' => $roles->map(function ($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'created_at' => $role->created_at,
                ];
            }),
        ]);
    }

    /**
     * Create a new role for this group (Admin only)
     */
    public function store(Request $request, Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
        ]);

        // Check if role name already exists in this group
        $existingRole = $group->roles()->where('name', $request->name)->first();
        if ($existingRole) {
            return response()->json(['message' => 'Role name already exists in this group'], 422);
        }

        // Create new role
        $role = Role::create([
            'name' => $request->name,
            'description' => $request->description,
        ]);

        // Associate role with group
        $group->roles()->attach($role->id);

        return response()->json([
            'role' => [
                'id' => $role->id,
                'name' => $role->name,
                'description' => $role->description,
                'created_at' => $role->created_at,
            ],
            'message' => 'Role created successfully'
        ], 201);
    }

    /**
     * Update role details (Admin only)
     */
    public function update(Request $request, Group $group, Role $role)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        // Verify role belongs to this group
        if (!$group->roles->contains($role->id)) {
            return response()->json(['message' => 'Role not found in this group'], 404);
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
        ]);

        // Check if new name conflicts with existing roles in this group (excluding current role)
        $existingRole = $group->roles()
            ->where('name', $request->name)
            ->where('id', '!=', $role->id)
            ->first();
            
        if ($existingRole) {
            return response()->json(['message' => 'Role name already exists in this group'], 422);
        }

        $role->update([
            'name' => $request->name,
            'description' => $request->description,
        ]);

        return response()->json([
            'role' => [
                'id' => $role->id,
                'name' => $role->name,
                'description' => $role->description,
                'updated_at' => $role->updated_at,
            ],
            'message' => 'Role updated successfully'
        ]);
    }

    /**
     * Delete role from group (Admin only)
     */
    public function destroy(Group $group, Role $role)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        // Verify role belongs to this group
        if (!$group->roles->contains($role->id)) {
            return response()->json(['message' => 'Role not found in this group'], 404);
        }

        // Check if role has active assignments
        $activeAssignments = $role->assignments()
            ->where('group_id', $group->id)
            ->where('end_at', '>', now())
            ->count();

        if ($activeAssignments > 0) {
            return response()->json([
                'message' => 'Cannot delete role with active assignments',
                'active_assignments' => $activeAssignments
            ], 422);
        }

        // Remove role from group (this will also cascade delete preferences)
        $group->roles()->detach($role->id);

        // If this role is not used by any other groups, delete it entirely
        if ($role->groups()->count() === 0) {
            $role->delete();
        }

        return response()->json([
            'message' => 'Role removed from group successfully'
        ]);
    }

    /**
     * Get role usage statistics
     */
    public function statistics(Group $group, Role $role)
    {
        $user = Auth::user();
        
        // Verify user has access to this group
        if (!$user->groups->contains($group->id)) {
            return response()->json(['message' => 'Access denied'], 403);
        }

        // Verify role belongs to this group
        if (!$group->roles->contains($role->id)) {
            return response()->json(['message' => 'Role not found in this group'], 404);
        }

        // Get usage statistics
        $totalAssignments = $role->assignments()->where('group_id', $group->id)->count();
        $activeAssignments = $role->assignments()
            ->where('group_id', $group->id)
            ->where('end_at', '>', now())
            ->count();
        
        $usersWithPreferences = $group->userPreferences()
            ->where('role_id', $role->id)
            ->distinct('user_id')
            ->count();
            
        $usersWillingToServe = $group->userPreferences()
            ->where('role_id', $role->id)
            ->whereJsonPath('preferences.willing_to_serve', true)
            ->count();

        return response()->json([
            'role_id' => $role->id,
            'role_name' => $role->name,
            'statistics' => [
                'total_assignments' => $totalAssignments,
                'active_assignments' => $activeAssignments,
                'users_with_preferences' => $usersWithPreferences,
                'users_willing_to_serve' => $usersWillingToServe,
                'users_opted_out' => $usersWithPreferences - $usersWillingToServe,
            ]
        ]);
    }
}
