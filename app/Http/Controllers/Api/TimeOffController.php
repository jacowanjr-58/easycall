<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TimeOff;
use App\Models\Group;
use App\Data\TimeOffResourceData;
use App\Data\Forms\TimeOffFormData;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class TimeOffController extends Controller
{
    /**
     * Display a listing of time-off requests for a group.
     */
    public function index(Request $request, Group $group): JsonResponse
    {
        // Verify user has access to this group
        if (!$group->members()->where('user_id', Auth::id())->exists()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $query = TimeOff::with(['user', 'approver'])
            ->forGroup($group->id);

        // Filter by status if provided
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Filter by user if provided (admins can see all, users see their own)
        if ($request->has('user_id')) {
            $query->where('user_id', $request->user_id);
        } elseif (!$group->isAdmin(Auth::user())) {
            // Non-admins can only see their own requests
            $query->where('user_id', Auth::id());
        }

        // Filter by date range if provided
        if ($request->has('start_date') && $request->has('end_date')) {
            $query->overlapping($request->start_date, $request->end_date);
        }

        $timeOffs = $query->orderBy('start_date', 'desc')->paginate(15);

        return response()->json([
            'data' => TimeOffResourceData::collect($timeOffs->items(), TimeOffResourceData::class),
            'meta' => [
                'current_page' => $timeOffs->currentPage(),
                'total' => $timeOffs->total(),
                'per_page' => $timeOffs->perPage(),
                'last_page' => $timeOffs->lastPage(),
            ]
        ]);
    }

    /**
     * Store a newly created time-off request.
     */
    public function store(TimeOffFormData $request, Group $group): JsonResponse
    {
        // Verify user has access to this group
        if (!$group->members()->where('user_id', Auth::id())->exists()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Verify the user_id in the request matches auth user (unless admin)
        if (!$group->isAdmin(Auth::user()) && $request->user_id !== Auth::id()) {
            return response()->json(['message' => 'Cannot create time-off for another user'], 403);
        }

        $timeOff = $request->toModel();
        $timeOff->save();

        return response()->json([
            'message' => 'Time-off request created successfully',
            'data' => TimeOffResourceData::fromModel($timeOff->load(['user', 'group', 'approver']))
        ], 201);
    }

    /**
     * Display the specified time-off request.
     */
    public function show(Group $group, TimeOff $timeOff): JsonResponse
    {
        // Verify user has access to this group
        if (!$group->members()->where('user_id', Auth::id())->exists()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Verify time-off belongs to this group
        if ($timeOff->group_id !== $group->id) {
            return response()->json(['message' => 'Time-off not found in this group'], 404);
        }

        // Non-admins can only see their own requests
        if (!$group->isAdmin(Auth::user()) && $timeOff->user_id !== Auth::id()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json([
            'data' => TimeOffResourceData::fromModel($timeOff->load(['user', 'group', 'approver']))
        ]);
    }

    /**
     * Update the specified time-off request.
     */
    public function update(TimeOffFormData $request, Group $group, TimeOff $timeOff): JsonResponse
    {
        // Verify user has access to this group
        if (!$group->members()->where('user_id', Auth::id())->exists()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Verify time-off belongs to this group
        if ($timeOff->group_id !== $group->id) {
            return response()->json(['message' => 'Time-off not found in this group'], 404);
        }

        // Only admins or the owner can update (and only if not approved and in the future)
        $canUpdate = $group->isAdmin(Auth::user()) || 
                    ($timeOff->user_id === Auth::id() && 
                     $timeOff->status === 'pending' && 
                     $timeOff->start_date > now());

        if (!$canUpdate) {
            return response()->json(['message' => 'Cannot update this time-off request'], 403);
        }

        $timeOff->update($request->toArray());

        return response()->json([
            'message' => 'Time-off request updated successfully',
            'data' => TimeOffResourceData::fromModel($timeOff->load(['user', 'group', 'approver']))
        ]);
    }

    /**
     * Remove the specified time-off request.
     */
    public function destroy(Group $group, TimeOff $timeOff): JsonResponse
    {
        // Verify user has access to this group
        if (!$group->members()->where('user_id', Auth::id())->exists()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Verify time-off belongs to this group
        if ($timeOff->group_id !== $group->id) {
            return response()->json(['message' => 'Time-off not found in this group'], 404);
        }

        // Only admins or the owner can delete (and only if not approved and in the future)
        $canDelete = $group->isAdmin(Auth::user()) || 
                    ($timeOff->user_id === Auth::id() && 
                     $timeOff->status === 'pending' && 
                     $timeOff->start_date > now());

        if (!$canDelete) {
            return response()->json(['message' => 'Cannot delete this time-off request'], 403);
        }

        $timeOff->delete();

        return response()->json(['message' => 'Time-off request deleted successfully']);
    }

    /**
     * Approve a time-off request (admin only).
     */
    public function approve(Request $request, Group $group, TimeOff $timeOff): JsonResponse
    {
        // Only admins can approve
        if (!$group->isAdmin(Auth::user())) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Verify time-off belongs to this group
        if ($timeOff->group_id !== $group->id) {
            return response()->json(['message' => 'Time-off not found in this group'], 404);
        }

        if ($timeOff->status !== 'pending') {
            return response()->json(['message' => 'Only pending requests can be approved'], 400);
        }

        $timeOff->approve(Auth::user(), $request->admin_notes);

        return response()->json([
            'message' => 'Time-off request approved successfully',
            'data' => TimeOffResourceData::fromModel($timeOff->load(['user', 'group', 'approver']))
        ]);
    }

    /**
     * Deny a time-off request (admin only).
     */
    public function deny(Request $request, Group $group, TimeOff $timeOff): JsonResponse
    {
        // Only admins can deny
        if (!$group->isAdmin(Auth::user())) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Verify time-off belongs to this group
        if ($timeOff->group_id !== $group->id) {
            return response()->json(['message' => 'Time-off not found in this group'], 404);
        }

        if ($timeOff->status !== 'pending') {
            return response()->json(['message' => 'Only pending requests can be denied'], 400);
        }

        $request->validate(['reason' => 'required|string|max:500']);

        $timeOff->deny(Auth::user(), $request->reason);

        return response()->json([
            'message' => 'Time-off request denied',
            'data' => TimeOffResourceData::fromModel($timeOff->load(['user', 'group', 'approver']))
        ]);
    }

    /**
     * Cancel a time-off request.
     */
    public function cancel(Group $group, TimeOff $timeOff): JsonResponse
    {
        // Verify user has access to this group
        if (!$group->members()->where('user_id', Auth::id())->exists()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Verify time-off belongs to this group
        if ($timeOff->group_id !== $group->id) {
            return response()->json(['message' => 'Time-off not found in this group'], 404);
        }

        // Only the owner or admin can cancel
        if ($timeOff->user_id !== Auth::id() && !$group->isAdmin(Auth::user())) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if (!$timeOff->cancel()) {
            return response()->json(['message' => 'Cannot cancel ongoing or past time-off'], 400);
        }

        return response()->json([
            'message' => 'Time-off request cancelled',
            'data' => TimeOffResourceData::fromModel($timeOff->load(['user', 'group', 'approver']))
        ]);
    }
}
