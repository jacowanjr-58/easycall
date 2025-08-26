<?php

namespace App\Policies;

use App\Models\Group;
use App\Models\User;

class GroupPolicy
{
    /**
     * Determine whether the user can view any models.
     */
    public function viewAny(User $user): bool
    {
        return true; // Users can see groups they belong to
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Group $group): bool
    {
        return $user->groups()->where('group_id', $group->id)->exists();
    }

    /**
     * Determine whether the user can create models.
     */
    public function create(User $user): bool
    {
        return true; // Any authenticated user can create a group
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Group $group): bool
    {
        return $user->isGroupAdmin($group);
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Group $group): bool
    {
        return $user->isGroupAdmin($group);
    }

    /**
     * Determine whether the user can manage schedules for this group.
     */
    public function manageSchedule(User $user, Group $group): bool
    {
        $role = $user->roleInGroup($group);
        return in_array($role, ['admin', 'member']);
    }

    /**
     * Determine whether the user can only view schedules (read-only).
     */
    public function viewSchedule(User $user, Group $group): bool
    {
        return $user->groups()->where('group_id', $group->id)->exists();
    }

    /**
     * Determine whether the user can invite others to this group.
     */
    public function invite(User $user, Group $group): bool
    {
        return $user->isGroupAdmin($group);
    }
}
