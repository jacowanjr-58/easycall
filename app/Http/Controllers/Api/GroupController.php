<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class GroupController extends Controller
{
    /**
     * Get user's groups
     */
    public function index()
    {
        $user = Auth::user();
        $groups = $user->groups()->with('users')->get();

        return response()->json([
            'groups' => $groups->map(function ($group) {
                return [
                    'id' => $group->id,
                    'name' => $group->name,
                    'description' => $group->description,
                    'user_role' => $group->pivot->role,
                    'can_be_scheduled' => $group->pivot->can_be_scheduled,
                    'member_count' => $group->users->count(),
                    'created_at' => $group->created_at->toISOString(),
                ];
            })
        ]);
    }

    /**
     * Create a new group
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255|unique:groups',
            'description' => 'nullable|string|max:1000',
        ]);

        $group = Group::create([
            'name' => $request->name,
            'description' => $request->description,
        ]);

        // Add the creator as admin
        $group->users()->attach(Auth::id(), [
            'role' => 'admin',
            'can_be_scheduled' => true
        ]);

        return response()->json([
            'group' => [
                'id' => $group->id,
                'name' => $group->name,
                'description' => $group->description,
                'user_role' => 'admin',
                'can_be_scheduled' => true,
                'member_count' => 1,
                'created_at' => $group->created_at->toISOString(),
            ],
            'message' => 'Group created successfully'
        ], 201);
    }

    /**
     * Get group details with members
     */
    public function show(Group $group)
    {
        $user = Auth::user();
        
        // Check if user has access to this group
        if (!$user->groups->contains($group->id)) {
            return response()->json(['message' => 'Access denied'], 403);
        }

        $userRole = $user->roleInGroup($group);

        return response()->json([
            'group' => [
                'id' => $group->id,
                'name' => $group->name,
                'description' => $group->description,
                'user_role' => $userRole,
                'can_be_scheduled' => true, // This would come from group settings
                'member_count' => $group->users()->count(),
                'created_at' => $group->created_at->toISOString(),
            ]
        ]);
    }

    /**
     * Get group members
     */
    public function getMembers(Group $group)
    {
        $user = Auth::user();
        
        // Check if user has access to this group
        if (!$user->groups->contains($group->id)) {
            return response()->json(['message' => 'Access denied'], 403);
        }

        $members = $group->users()->select('users.id', 'users.name', 'users.email', 'group_user.role', 'group_user.created_at as joined_at')
            ->orderBy('group_user.role')
            ->orderBy('users.name')
            ->get();

        return response()->json([
            'members' => $members
        ]);
    }

    /**
     * Update group details
     */
    public function update(Request $request, Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        $userRole = $user->groups()->where('group_id', $group->id)->first()?->pivot?->role;
        if ($userRole !== 'admin') {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $request->validate([
            'name' => ['required', 'string', 'max:255', Rule::unique('groups')->ignore($group->id)],
            'description' => 'nullable|string|max:1000',
            'can_be_scheduled' => 'boolean'
        ]);

        $group->update([
            'name' => $request->name,
            'description' => $request->description,
        ]);

        return response()->json([
            'group' => [
                'id' => $group->id,
                'name' => $group->name,
                'description' => $group->description,
                'user_role' => $userRole,
                'can_be_scheduled' => $request->can_be_scheduled ?? true,
                'member_count' => $group->users()->count(),
                'created_at' => $group->created_at->toISOString(),
            ],
            'message' => 'Group updated successfully'
        ]);
    }

    /**
     * Invite user to group
     */
    public function inviteUser(Request $request, Group $group)
    {
        $user = Auth::user();
        
        // Check if user is admin of this group
        $userRole = $user->groups()->where('group_id', $group->id)->first()?->pivot?->role;
        if ($userRole !== 'admin') {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $request->validate([
            'email' => 'required|email|exists:users,email',
            'role' => 'required|in:admin,member,readonly',
        ]);

        $invitedUser = User::where('email', $request->email)->first();

        // Check if user is already in the group
        if ($group->users->contains($invitedUser->id)) {
            return response()->json(['message' => 'User is already a member of this group'], 422);
        }

        $group->users()->attach($invitedUser->id, [
            'role' => $request->role,
            'can_be_scheduled' => $request->role !== 'readonly'
        ]);

        return response()->json([
            'member' => [
                'id' => $invitedUser->id,
                'name' => $invitedUser->name,
                'email' => $invitedUser->email,
                'role' => $request->role,
                'joined_at' => now()->toISOString(),
            ],
            'message' => 'User invited successfully'
        ], 201);
    }

    /**
     * Update user role in group
     */
    public function updateUserRole(Request $request, Group $group, User $targetUser)
    {
        $currentUser = Auth::user();
        
        // Check if current user is admin of this group
        $currentUserRole = $currentUser->groups()->where('group_id', $group->id)->first()?->pivot?->role;
        if ($currentUserRole !== 'admin') {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        // Check if target user is in the group
        if (!$group->users->contains($targetUser->id)) {
            return response()->json(['message' => 'User is not a member of this group'], 422);
        }

        $request->validate([
            'role' => 'required|in:admin,member,readonly',
        ]);

        $group->users()->updateExistingPivot($targetUser->id, [
            'role' => $request->role,
            'can_be_scheduled' => $request->role !== 'readonly'
        ]);

        return response()->json([
            'member' => [
                'id' => $targetUser->id,
                'name' => $targetUser->name,
                'email' => $targetUser->email,
                'role' => $request->role,
            ],
            'message' => 'User role updated successfully'
        ]);
    }

    /**
     * Remove user from group
     */
    public function removeUser(Group $group, User $targetUser)
    {
        $currentUser = Auth::user();
        
        // Check if current user is admin of this group
        $currentUserRole = $currentUser->groups()->where('group_id', $group->id)->first()?->pivot?->role;
        if ($currentUserRole !== 'admin') {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        // Check if target user is in the group
        if (!$group->users->contains($targetUser->id)) {
            return response()->json(['message' => 'User is not a member of this group'], 422);
        }

        // Prevent removing the last admin
        $adminCount = $group->users()->wherePivot('role', 'admin')->count();
        $targetUserRole = $targetUser->groups()->where('group_id', $group->id)->first()?->pivot?->role;
        
        if ($adminCount === 1 && $targetUserRole === 'admin') {
            return response()->json(['message' => 'Cannot remove the last admin from the group'], 422);
        }

        $group->users()->detach($targetUser->id);

        return response()->json([
            'message' => 'User removed from group successfully'
        ]);
    }
}
