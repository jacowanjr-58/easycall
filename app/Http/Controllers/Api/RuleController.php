<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Group;

class RuleController extends Controller 
{
    public function show(Group $group)
    {
        $rules = optional($group->rules)->data ?? [
            'shift' => ['start' => '07:00', 'length_hours' => 24],
            'weekend_policy' => 'fri_sat_sun',
            'max_consecutive_days' => 3,
            'min_gap_hours' => 12,
            'holiday_rotation_years' => 2,
            'roles' => [
                'Primary' => ['eligible_types' => ['MD', 'DO'], 'weight' => 2],
                'Secondary' => ['eligible_types' => ['MD', 'DO'], 'weight' => 1],
                'PA_Call' => ['eligible_types' => ['PA', 'NP'], 'weight' => 1],
            ],
        ];

        return response()->json($rules);
    }

    public function update(Request $request, Group $group)
    {
        $data = $request->validate([
            'data' => 'required|array'
        ]);

        $group->rules()->updateOrCreate(
            ['group_id' => $group->id],
            ['data' => $data['data']]
        );

        return response()->json(['status' => 'updated']);
    }
}
