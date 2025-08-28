<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\UserInvitation;
use App\Models\Group;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class InvitationController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        
        // Get groups where user is admin
        $adminGroupIds = $user->groups()
            ->wherePivot('role_in_group', 'admin')
            ->pluck('groups.id');
        
        if ($adminGroupIds->isEmpty()) {
            return response()->json(['message' => 'No admin access to any groups'], 403);
        }
        
        $invitations = UserInvitation::with(['invitedBy', 'acceptedBy', 'group'])
            ->whereIn('group_id', $adminGroupIds)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($invitation) {
                return [
                    'id' => $invitation->id,
                    'email' => $invitation->email,
                    'name' => $invitation->name,
                    'group' => $invitation->group->name,
                    'group_id' => $invitation->group_id,
                    'role_in_group' => $invitation->role_in_group,
                    'professional_type' => $invitation->professional_type,
                    'specialty' => $invitation->specialty,
                    'years_experience' => $invitation->years_experience,
                    'supervising_provider' => $invitation->supervising_provider,
                    'status' => $invitation->isAccepted() ? 'accepted' : 
                               ($invitation->isExpired() ? 'expired' : 'pending'),
                    'invited_by' => $invitation->invitedBy->name,
                    'created_at' => $invitation->created_at->format('M j, Y'),
                    'expires_at' => $invitation->expires_at->format('M j, Y'),
                    'expires_in_days' => $invitation->expires_in_days,
                    'accepted_at' => $invitation->accepted_at?->format('M j, Y'),
                    'accepted_by' => $invitation->acceptedBy?->name,
                    'admin_notes' => $invitation->admin_notes,
                ];
            });
        
        return response()->json($invitations);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'name' => 'required|string|max:255',
            'group_id' => 'required|exists:groups,id',
            'role_in_group' => 'in:admin,member',
            'can_be_scheduled' => 'boolean',
            'professional_type' => 'in:md,app,rn,other',
            'license_number' => 'nullable|string|max:100',
            'specialty' => 'nullable|string|max:100',
            'certifications' => 'nullable|array',
            'certifications.*' => 'string|max:100',
            'years_experience' => 'nullable|integer|min:0|max:50',
            'supervising_provider' => 'boolean',
            'admin_notes' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Verify user is admin of this group
        $isAdmin = $user->groups()
            ->wherePivot('group_id', $request->group_id)
            ->wherePivot('role_in_group', 'admin')
            ->exists();

        if (!$isAdmin) {
            return response()->json(['message' => 'Not authorized to invite users to this group'], 403);
        }

        // Check if user already exists
        $existingUser = User::where('email', $request->email)->first();
        if ($existingUser) {
            // Check if user is already in this group
            $alreadyInGroup = $existingUser->groups()
                ->where('group_id', $request->group_id)
                ->exists();
            
            if ($alreadyInGroup) {
                return response()->json(['message' => 'User is already a member of this group'], 422);
            }
            
            // Add existing user to group directly
            $existingUser->groups()->attach($request->group_id, [
                'role_in_group' => $request->role_in_group ?? 'member',
                'can_be_scheduled' => $request->can_be_scheduled ?? true,
            ]);
            
            return response()->json([
                'message' => 'Existing user added to group successfully',
                'user_existed' => true,
                'user' => [
                    'id' => $existingUser->id,
                    'name' => $existingUser->name,
                    'email' => $existingUser->email,
                ]
            ]);
        }

        // Check for existing pending invitation
        $existingInvitation = UserInvitation::where('email', $request->email)
            ->where('group_id', $request->group_id)
            ->pending()
            ->first();

        if ($existingInvitation) {
            return response()->json(['message' => 'A pending invitation already exists for this email'], 422);
        }

        // Create invitation
        $invitation = UserInvitation::createInvitation([
            'email' => $request->email,
            'name' => $request->name,
            'invited_by_user_id' => $user->id,
            'group_id' => $request->group_id,
            'role_in_group' => $request->role_in_group ?? 'member',
            'can_be_scheduled' => $request->can_be_scheduled ?? true,
            'professional_type' => $request->professional_type ?? 'other',
            'license_number' => $request->license_number,
            'specialty' => $request->specialty,
            'certifications' => $request->certifications,
            'years_experience' => $request->years_experience,
            'supervising_provider' => $request->supervising_provider ?? false,
            'admin_notes' => $request->admin_notes,
        ]);

        // Send invitation email
        $this->sendInvitationEmail($invitation);

        return response()->json([
            'message' => 'Invitation sent successfully',
            'invitation' => [
                'id' => $invitation->id,
                'email' => $invitation->email,
                'name' => $invitation->name,
                'expires_at' => $invitation->expires_at->format('M j, Y'),
            ]
        ]);
    }

    public function show(Request $request, $token)
    {
        $invitation = UserInvitation::with(['group', 'invitedBy'])
            ->where('token', $token)
            ->first();

        if (!$invitation) {
            return response()->json(['message' => 'Invalid invitation token'], 404);
        }

        if ($invitation->isExpired()) {
            return response()->json(['message' => 'Invitation has expired'], 410);
        }

        if ($invitation->isAccepted()) {
            return response()->json(['message' => 'Invitation has already been accepted'], 409);
        }

        return response()->json([
            'invitation' => [
                'id' => $invitation->id,
                'email' => $invitation->email,
                'name' => $invitation->name,
                'group_name' => $invitation->group->name,
                'group_id' => $invitation->group_id,
                'role_in_group' => $invitation->role_in_group,
                'invited_by' => $invitation->invitedBy->name,
                'expires_at' => $invitation->expires_at->format('M j, Y'),
                'professional_type' => $invitation->professional_type,
                'specialty' => $invitation->specialty,
                'years_experience' => $invitation->years_experience,
                'supervising_provider' => $invitation->supervising_provider,
            ]
        ]);
    }

    public function accept(Request $request, $token)
    {
        $invitation = UserInvitation::where('token', $token)->first();

        if (!$invitation) {
            return response()->json(['message' => 'Invalid invitation token'], 404);
        }

        if ($invitation->isExpired()) {
            return response()->json(['message' => 'Invitation has expired'], 410);
        }

        if ($invitation->isAccepted()) {
            return response()->json(['message' => 'Invitation has already been accepted'], 409);
        }

        $validator = Validator::make($request->all(), [
            'password' => 'required|string|min:8|confirmed',
            'password_confirmation' => 'required|string|min:8',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Check if user already exists
        $existingUser = User::where('email', $invitation->email)->first();
        
        if ($existingUser) {
            // Add to group and mark invitation as accepted
            $existingUser->groups()->attach($invitation->group_id, [
                'role_in_group' => $invitation->role_in_group,
                'can_be_scheduled' => $invitation->can_be_scheduled,
            ]);
            
            $invitation->update([
                'accepted_at' => now(),
                'accepted_by_user_id' => $existingUser->id,
            ]);
            
            return response()->json([
                'message' => 'Invitation accepted successfully',
                'user_existed' => true,
            ]);
        }

        // Create new user
        $user = User::create([
            'name' => $invitation->name,
            'email' => $invitation->email,
            'password' => Hash::make($request->password),
            'professional_type' => $invitation->professional_type,
            'license_number' => $invitation->license_number,
            'specialty' => $invitation->specialty,
            'certifications' => $invitation->certifications,
            'years_experience' => $invitation->years_experience,
            'supervising_provider' => $invitation->supervising_provider,
        ]);

        // Add user to group
        $user->groups()->attach($invitation->group_id, [
            'role_in_group' => $invitation->role_in_group,
            'can_be_scheduled' => $invitation->can_be_scheduled,
        ]);

        // Mark invitation as accepted
        $invitation->update([
            'accepted_at' => now(),
            'accepted_by_user_id' => $user->id,
        ]);

        return response()->json([
            'message' => 'Account created and invitation accepted successfully',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ]
        ]);
    }

    public function resend(Request $request, UserInvitation $invitation)
    {
        $user = $request->user();
        
        // Verify user is admin of this group
        $isAdmin = $user->groups()
            ->wherePivot('group_id', $invitation->group_id)
            ->wherePivot('role_in_group', 'admin')
            ->exists();

        if (!$isAdmin) {
            return response()->json(['message' => 'Not authorized'], 403);
        }

        if ($invitation->isAccepted()) {
            return response()->json(['message' => 'Invitation has already been accepted'], 409);
        }

        // Update expiration and generate new token
        $invitation->update([
            'token' => $invitation->generateToken(),
            'expires_at' => now()->addDays(7),
        ]);

        // Resend email
        $this->sendInvitationEmail($invitation);

        return response()->json(['message' => 'Invitation resent successfully']);
    }

    public function destroy(Request $request, UserInvitation $invitation)
    {
        $user = $request->user();
        
        // Verify user is admin of this group
        $isAdmin = $user->groups()
            ->wherePivot('group_id', $invitation->group_id)
            ->wherePivot('role_in_group', 'admin')
            ->exists();

        if (!$isAdmin) {
            return response()->json(['message' => 'Not authorized'], 403);
        }

        $invitation->delete();

        return response()->json(['message' => 'Invitation deleted successfully']);
    }

    private function sendInvitationEmail(UserInvitation $invitation)
    {
        // For now, we'll just log the invitation details
        // In production, you would send an actual email
        Log::info('Invitation email would be sent', [
            'to' => $invitation->email,
            'name' => $invitation->name,
            'group' => $invitation->group->name,
            'invited_by' => $invitation->invitedBy->name,
            'token' => $invitation->token,
            'expires_at' => $invitation->expires_at,
        ]);
        
        // TODO: Implement actual email sending
        // Mail::to($invitation->email)->send(new UserInvitationMail($invitation));
    }
}
