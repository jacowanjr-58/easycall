<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use App\Models\{Group, Assignment, Provider, Role, Vacation, Rule};
use App\Data\Resources\{AssignmentResourceData, GroupResourceData};
use App\Data\Forms\{AssignmentFormData, ScheduleEventsFormData, AutofillScheduleFormData};
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class ScheduleController extends Controller 
{
    use AuthorizesRequests;

    public function index(Request $request, Group $group)
    {
        // TODO: Implement authorization policies
        // $this->authorize('view', $group);
        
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
        // TODO: Implement authorization policies
        // $this->authorize('update', $group);

        $assignment = $data->toModel();
        $assignment->group_id = $group->id;
        $assignment->save();
        
        return response()->json(AssignmentResourceData::from($assignment));
    }

    public function destroy(Assignment $assignment)
    {
        // TODO: Implement authorization policies
        // $this->authorize('delete', $assignment);
        
        $assignment->delete();
        return response()->json(['status' => 'deleted']);
    }

    public function autofill(AutofillScheduleFormData $data, Group $group)
    {
        // TODO: Implement authorization policies
        // $this->authorize('update', $group);

        $from = Carbon::parse($data->from)->startOfDay();
        $to   = Carbon::parse($data->to)->endOfDay();
        $role = Role::findOrFail($data->role_id);
        $rules = optional($group->rules)->data ?? [];

        // Eligible providers for this role
        $eligibleTypes = $rules['roles'][$role->name]['eligible_types'] ?? ['MD', 'DO', 'PA', 'NP'];
        $eligible = $group->providers()
            ->whereIn('type', $eligibleTypes)
            ->where('active', true)
            ->get();

        // Gather vacations
        $vacations = Vacation::whereIn('provider_id', $eligible->pluck('id'))
            ->where(function($q) use($from, $to) {
                $q->whereBetween('start_at', [$from, $to])
                  ->orWhereBetween('end_at', [$from, $to])
                  ->orWhere(function($q2) use($from, $to) { 
                      $q2->where('start_at', '<=', $from)->where('end_at', '>=', $to); 
                  });
            })->get()->groupBy('provider_id');

        $cursorDate = $from->clone();
        $events = [];

        while ($cursorDate->lt($to)) {
            // choose next provider with least load and not on vacation
            $eligibleSorted = $eligible->sortBy(fn($p) => $group->assignments()
                ->where('role_id', $role->id)
                ->where('provider_id', $p->id)
                ->whereYear('date', $from->year)
                ->count());

            $chosen = $eligibleSorted->first(function($p) use($vacations, $cursorDate) {
                $vac = $vacations[$p->id] ?? collect();
                return !$vac->first(fn($v) => Carbon::parse($v->start_date)->lte($cursorDate) && Carbon::parse($v->end_date)->gte($cursorDate));
            }) ?? $eligible->first();

            $events[] = [
                'group_id' => $group->id,
                'role_id' => $role->id,
                'provider_id' => $chosen->id,
                'date' => $cursorDate->format('Y-m-d'),
                'shift_start' => $group->default_shift_start,
                'shift_length_hours' => $group->default_shift_length_hours
            ];

            $cursorDate->addDay();
        }

        DB::table('assignments')->insert($events);
        return response()->json(['created' => count($events)]);
    }
}
