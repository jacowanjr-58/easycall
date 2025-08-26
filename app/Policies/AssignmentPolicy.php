<?php

namespace App\Policies;

use App\Models\Assignment;
use App\Models\User;

class AssignmentPolicy
{
    /**
     * Determine whether the user can view any models.
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Assignment $assignment): bool
    {
        return $user->groups()->where('group_id', $assignment->group_id)->exists();
    }

    /**
     * Determine whether the user can create models.
     */
    public function create(User $user, $group): bool
    {
        $role = $user->roleInGroup($group);
        return in_array($role, ['admin', 'member']);
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Assignment $assignment): bool
    {
        $group = $assignment->group;
        $role = $user->roleInGroup($group);
        return in_array($role, ['admin', 'member']);
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Assignment $assignment): bool
    {
        $group = $assignment->group;
        $role = $user->roleInGroup($group);
        return in_array($role, ['admin', 'member']);
    }
}
