<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Models\Role;
use App\Models\User;
use App\Models\RolePairingRule;
use App\Models\UserPairingPreference;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class PairingController extends Controller
{
    /**
     * Get pairing rules for a group (Admin only)
     */
    public function getRules(Group $group)
    {
        $user = Auth::user();
        
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $rules = $group->rolePairingRules()
            ->with(['role'])
            ->get()
            ->map(function ($rule) {
                return [
                    'id' => $rule->id,
                    'role_id' => $rule->role_id,
                    'role_name' => $rule->role->name,
                    'requires_pairing_with' => $rule->requires_pairing_with,
                    'requires_pairing_display' => $rule->required_pairing_display,
                    'pairing_method' => $rule->pairing_method,
                    'max_pairs_per_supervisor' => $rule->max_pairs_per_supervisor,
                    'strict_pairing' => $rule->strict_pairing,
                    'pairing_preferences' => $rule->pairing_preferences,
                ];
            });

        return response()->json([
            'group_id' => $group->id,
            'group_name' => $group->name,
            'pairing_rules' => $rules,
        ]);
    }

    /**
     * Create or update pairing rule for a role (Admin only)
     */
    public function storeRule(Request $request, Group $group)
    {
        $user = Auth::user();
        
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $request->validate([
            'role_id' => 'required|exists:roles,id',
            'requires_pairing_with' => 'required|string|in:md,app,rn,other',
            'pairing_method' => 'string|in:preference,automatic,fixed',
            'max_pairs_per_supervisor' => 'integer|min:1|max:10',
            'strict_pairing' => 'boolean',
            'pairing_preferences' => 'array',
        ]);

        // Verify role belongs to this group
        $role = Role::findOrFail($request->role_id);
        if (!$group->roles->contains($role->id)) {
            return response()->json(['message' => 'Role not found in this group'], 404);
        }

        $rule = RolePairingRule::updateOrCreate(
            [
                'group_id' => $group->id,
                'role_id' => $request->role_id,
            ],
            [
                'requires_pairing_with' => $request->requires_pairing_with,
                'pairing_method' => $request->input('pairing_method', 'preference'),
                'max_pairs_per_supervisor' => $request->input('max_pairs_per_supervisor', 3),
                'strict_pairing' => $request->input('strict_pairing', false),
                'pairing_preferences' => $request->input('pairing_preferences', []),
            ]
        );

        return response()->json([
            'message' => 'Pairing rule saved successfully',
            'rule' => [
                'id' => $rule->id,
                'role_name' => $role->name,
                'requires_pairing_with' => $rule->requires_pairing_with,
                'pairing_method' => $rule->pairing_method,
                'strict_pairing' => $rule->strict_pairing,
            ]
        ]);
    }

    /**
     * Delete pairing rule (Admin only)
     */
    public function deleteRule(Group $group, RolePairingRule $rule)
    {
        $user = Auth::user();
        
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        // Verify rule belongs to this group
        if ($rule->group_id !== $group->id) {
            return response()->json(['message' => 'Rule not found in this group'], 404);
        }

        $rule->delete();

        return response()->json([
            'message' => 'Pairing rule deleted successfully'
        ]);
    }

    /**
     * Get user's pairing preferences for a role
     */
    public function getUserPreferences(Group $group, Role $role)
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

        // Get pairing rule for this role
        $pairingRule = $group->rolePairingRules()
            ->where('role_id', $role->id)
            ->first();

        if (!$pairingRule) {
            return response()->json([
                'message' => 'No pairing required for this role',
                'requires_pairing' => false,
            ]);
        }

        // Get available partners based on pairing rule
        $availablePartners = $this->getAvailablePartners($group, $pairingRule, $user);

        // Get user's current preferences
        $currentPreferences = $user->pairingPreferences()
            ->where('group_id', $group->id)
            ->where('role_id', $role->id)
            ->with('preferredPartner')
            ->orderBy('preference_rank')
            ->get();

        return response()->json([
            'requires_pairing' => true,
            'pairing_rule' => [
                'requires_pairing_with' => $pairingRule->requires_pairing_with,
                'pairing_method' => $pairingRule->pairing_method,
                'strict_pairing' => $pairingRule->strict_pairing,
            ],
            'available_partners' => $availablePartners->map(function ($partner) {
                return [
                    'id' => $partner->id,
                    'name' => $partner->name,
                    'professional_type' => $partner->professional_type,
                    'professional_type_display' => $partner->professional_type_display,
                    'specialty' => $partner->specialty,
                    'years_experience' => $partner->years_experience,
                ];
            }),
            'current_preferences' => $currentPreferences->map(function ($pref) {
                return [
                    'id' => $pref->id,
                    'partner_id' => $pref->preferred_partner_id,
                    'partner_name' => $pref->preferredPartner->name,
                    'preference_rank' => $pref->preference_rank,
                    'relationship_type' => $pref->relationship_type,
                    'notes' => $pref->notes,
                ];
            }),
        ]);
    }

    /**
     * Save user's pairing preferences for a role
     */
    public function saveUserPreferences(Request $request, Group $group, Role $role)
    {
        $user = Auth::user();
        
        // Verify user has access to this group
        if (!$user->groups->contains($group->id)) {
            return response()->json(['message' => 'Access denied'], 403);
        }

        $request->validate([
            'preferences' => 'required|array',
            'preferences.*.partner_id' => 'required|exists:users,id',
            'preferences.*.preference_rank' => 'required|integer|min:1',
            'preferences.*.relationship_type' => 'string|in:professional,mentor,familiar',
            'preferences.*.notes' => 'string|nullable',
        ]);

        // Delete existing preferences
        $user->pairingPreferences()
            ->where('group_id', $group->id)
            ->where('role_id', $role->id)
            ->delete();

        // Create new preferences
        foreach ($request->preferences as $preference) {
            UserPairingPreference::create([
                'user_id' => $user->id,
                'group_id' => $group->id,
                'role_id' => $role->id,
                'preferred_partner_id' => $preference['partner_id'],
                'preference_rank' => $preference['preference_rank'],
                'relationship_type' => $preference['relationship_type'] ?? 'professional',
                'notes' => $preference['notes'] ?? null,
            ]);
        }

        return response()->json([
            'message' => 'Pairing preferences saved successfully'
        ]);
    }

    /**
     * Get available partners for pairing based on rule
     */
    private function getAvailablePartners(Group $group, RolePairingRule $rule, User $currentUser)
    {
        $query = $group->users()
            ->where('professional_type', $rule->requires_pairing_with)
            ->wherePivot('can_be_scheduled', true)
            ->where('id', '!=', $currentUser->id);

        // If requiring MDs, only get supervising providers
        if ($rule->requiresMD()) {
            $query->where('supervising_provider', true);
        }

        return $query->get();
    }

    /**
     * Get pairing statistics for admin dashboard
     */
    public function getStatistics(Group $group)
    {
        $user = Auth::user();
        
        if (!$user->isGroupAdmin($group)) {
            return response()->json(['message' => 'Admin access required'], 403);
        }

        $stats = [];

        // Get all roles with pairing rules
        $rolesWithPairing = $group->rolePairingRules()->with('role')->get();

        foreach ($rolesWithPairing as $rule) {
            $roleId = $rule->role_id;
            $roleName = $rule->role->name;

            // Count users willing to serve in this role
            $willingUsers = $group->userPreferences()
                ->where('role_id', $roleId)
                ->whereJsonPath('preferences.willing_to_serve', true)
                ->count();

            // Count users who have set pairing preferences
            $withPairingPrefs = $group->userPairingPreferences()
                ->where('role_id', $roleId)
                ->distinct('user_id')
                ->count();

            // Count available partners
            $availablePartners = $group->users()
                ->where('professional_type', $rule->requires_pairing_with)
                ->wherePivot('can_be_scheduled', true)
                ->when($rule->requiresMD(), function ($query) {
                    $query->where('supervising_provider', true);
                })
                ->count();

            $stats[] = [
                'role_id' => $roleId,
                'role_name' => $roleName,
                'requires_pairing_with' => $rule->requires_pairing_with,
                'pairing_method' => $rule->pairing_method,
                'users_willing_to_serve' => $willingUsers,
                'users_with_pairing_preferences' => $withPairingPrefs,
                'available_partners' => $availablePartners,
                'pairing_coverage' => $availablePartners > 0 ? round(($withPairingPrefs / max($willingUsers, 1)) * 100) : 0,
            ];
        }

        return response()->json([
            'group_id' => $group->id,
            'group_name' => $group->name,
            'pairing_statistics' => $stats,
        ]);
    }
}
