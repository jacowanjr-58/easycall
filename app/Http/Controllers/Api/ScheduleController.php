<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use App\Models\{Group, Assignment, Provider, Role, Vacation, Rule};
use App\Data\Resources\{AssignmentResourceData, GroupResourceData};
use App\Data\Forms\{AssignmentFormData, ScheduleEventsFormData, AutofillScheduleFormData};
use App\Services\SchedulingEngine;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class ScheduleController extends Controller 
{
    use AuthorizesRequests;

    public function index(Request $request, Group $group)
    {
        $this->authorize('viewSchedule', $group);
        
        $from = Carbon::parse($request->query('from', now()->startOfMonth()));
        $to   = Carbon::parse($request->query('to', now()->endOfMonth()->addMonth()));
        
        $assignments = $group->assignments()
            ->with(['provider', 'role'])
            ->whereBetween('date', [$from->format('Y-m-d'), $to->format('Y-m-d')])
            ->get();
            
        $events = $assignments->map(function($assignment) {
            $data = AssignmentResourceData::from($assignment);
            // Calculate start and end times for FullCalendar
            $startDateTime = Carbon::parse($data->date . ' ' . $data->shift_start);
            $endDateTime = $startDateTime->clone()->addHours($data->shift_length_hours);
            
            return [
                'id' => $data->id,
                'title' => $data->role->name . ': ' . $data->provider->name,
                'start' => $startDateTime->toISOString(),
                'end' => $endDateTime->toISOString(),
                'extendedProps' => [
                    'role_id' => $data->role_id,
                    'provider_id' => $data->provider_id,
                    'notes' => $data->notes
                ]
            ];
        });
            
        return response()->json($events);
    }

    public function store(AssignmentFormData $data, Group $group)
    {
        $this->authorize('create', [Assignment::class, $group]);

        $assignment = $data->toModel();
        $assignment->group_id = $group->id;
        $assignment->save();
        
        return response()->json(AssignmentResourceData::from($assignment));
    }

    public function destroy(Assignment $assignment)
    {
        $this->authorize('delete', $assignment);
        
        $assignment->delete();
        return response()->json(['status' => 'deleted']);
    }

    public function autofill(AutofillScheduleFormData $data, Group $group)
    {
        $this->authorize('manageSchedule', $group);

        $from = Carbon::parse($data->from)->startOfDay();
        $to = Carbon::parse($data->to)->endOfDay();
        $role = Role::findOrFail($data->role_id);

        // Get algorithm preference from request or use group default
        $algorithm = $data->algorithm ?? 'hybrid';
        $config = [
            'algorithm' => $algorithm,
            'respect_vacations' => $data->respect_vacations ?? true,
            'allow_conflicts' => $data->allow_conflicts ?? false,
        ];

        // Use the new SchedulingEngine
        $engine = new SchedulingEngine($group, $from, $to, $role, $config);
        $assignments = $engine->generateSchedule();

        // Save assignments to database
        $created = 0;
        foreach ($assignments as $assignmentData) {
            $assignment = new Assignment($assignmentData);
            $assignment->save();
            $created++;
        }

        return response()->json([
            'created' => $created,
            'assignments' => $assignments,
            'algorithm_used' => $algorithm,
            'message' => "Created {$created} assignments using {$algorithm} algorithm"
        ]);
    }
}
