<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\{Group, Role, Provider, Rule};

class EasyCallSeeder extends Seeder 
{
    public function run(): void 
    {
        $group = Group::create([
            'name' => 'Neurosurgery',
            'time_zone' => 'America/New_York',
            'default_shift_start' => '07:00:00',
            'default_shift_length_hours' => 24,
            'weekend_policy' => 'fri_sat_sun',
            'dst_policy' => 'utc',
        ]);

        foreach (['Primary', 'Secondary', 'Backup', 'PA_Call'] as $r) {
            Role::create(['name' => $r]);
        }

        $providers = collect([
            ['name' => 'Dr. Grey', 'type' => 'MD'],
            ['name' => 'Dr. Burke', 'type' => 'MD'],
            ['name' => 'Dr. Shepherd', 'type' => 'MD'],
            ['name' => 'Alex PA', 'type' => 'PA'],
            ['name' => 'Meredith NP', 'type' => 'NP'],
        ])->map(fn($p) => Provider::create($p));

        $group->providers()->attach($providers->pluck('id'));

        Rule::create([
            'group_id' => $group->id,
            'data' => [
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
            ]
        ]);
    }
}
