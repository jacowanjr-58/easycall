<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Schedule;
use App\Models\Assignment;
use App\Models\Group;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class SimpleScheduleController extends Controller
{
    /**
     * Get all schedules for a group
     */
    public function index(Group $group)
    {
        // Check if user is member of the group
        if (!$group->members()->where('user_id', Auth::id())->exists()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $schedules = $group->schedules()
            ->with('assignments.user')
            ->orderBy('start_date', 'desc')
            ->get();

        return response()->json($schedules);
    }

    /**
     * Create a new schedule (Admin only)
     */
    public function store(Request $request, Group $group)
    {
        // Check if user is admin of the group
        if (!$group->isAdmin(Auth::user())) {
            return response()->json(['message' => 'Only admins can create schedules'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'description' => 'nullable|string'
        ]);

        $schedule = $group->schedules()->create($validated);

        return response()->json($schedule->load('assignments.user'), 201);
    }

    /**
     * Get a specific schedule
     */
    public function show(Group $group, Schedule $schedule)
    {
        // Check if user is member of the group
        if (!$group->members()->where('user_id', Auth::id())->exists()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Check if schedule belongs to group
        if ($schedule->group_id !== $group->id) {
            return response()->json(['message' => 'Schedule not found'], 404);
        }

        return response()->json($schedule->load('assignments.user'));
    }

    /**
     * Update a schedule (Admin only)
     */
    public function update(Request $request, Group $group, Schedule $schedule)
    {
        // Check if user is admin of the group
        if (!$group->isAdmin(Auth::user())) {
            return response()->json(['message' => 'Only admins can update schedules'], 403);
        }

        // Check if schedule belongs to group
        if ($schedule->group_id !== $group->id) {
            return response()->json(['message' => 'Schedule not found'], 404);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'description' => 'nullable|string'
        ]);

        $schedule->update($validated);

        return response()->json($schedule->load('assignments.user'));
    }

    /**
     * Delete a schedule (Admin only)
     */
    public function destroy(Group $group, Schedule $schedule)
    {
        // Check if user is admin of the group
        if (!$group->isAdmin(Auth::user())) {
            return response()->json(['message' => 'Only admins can delete schedules'], 403);
        }

        // Check if schedule belongs to group
        if ($schedule->group_id !== $group->id) {
            return response()->json(['message' => 'Schedule not found'], 404);
        }

        $schedule->delete();

        return response()->json(['message' => 'Schedule deleted successfully']);
    }

    /**
     * Create an assignment (Admin only)
     */
    public function createAssignment(Request $request, Group $group, Schedule $schedule)
    {
        // Check if user is admin of the group
        if (!$group->isAdmin(Auth::user())) {
            return response()->json(['message' => 'Only admins can create assignments'], 403);
        }

        // Check if schedule belongs to group
        if ($schedule->group_id !== $group->id) {
            return response()->json(['message' => 'Schedule not found'], 404);
        }

        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'date' => 'required|date',
            'shift_type' => 'required|string|max:255',
            'notes' => 'nullable|string'
        ]);

        // Check if user is member of the group
        if (!$group->members()->where('user_id', $validated['user_id'])->exists()) {
            return response()->json(['message' => 'User is not a member of this group'], 400);
        }

        // Check if date is within schedule range
        if ($validated['date'] < $schedule->start_date || $validated['date'] > $schedule->end_date) {
            return response()->json(['message' => 'Date must be within schedule range'], 400);
        }

        $assignment = $schedule->assignments()->create($validated);

        return response()->json($assignment->load('user'), 201);
    }

    /**
     * Delete an assignment (Admin only)
     */
    public function deleteAssignment(Group $group, Schedule $schedule, Assignment $assignment)
    {
        // Check if user is admin of the group
        if (!$group->isAdmin(Auth::user())) {
            return response()->json(['message' => 'Only admins can delete assignments'], 403);
        }

        // Check if assignment belongs to schedule
        if ($assignment->schedule_id !== $schedule->id) {
            return response()->json(['message' => 'Assignment not found'], 404);
        }

        $assignment->delete();

        return response()->json(['message' => 'Assignment deleted successfully']);
    }
}
