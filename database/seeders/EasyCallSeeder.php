<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\{Group, Role, Provider, Rule, User, RolePairingRule};

class EasyCallSeeder extends Seeder 
{
    public function run(): void 
    {
        // Create a sample group
        $group = Group::create([
            'name' => 'Neurosurgery',
            'time_zone' => 'America/New_York',
            'default_shift_start' => '07:00:00',
            'default_shift_length_hours' => 24,
            'weekend_policy' => 'fri_sat_sun',
            'dst_policy' => 'utc',
        ]);

        // Create roles and associate with group
        $roles = [];
        foreach (['Primary Call', 'Assistant Call', 'Backup Call'] as $roleName) {
            $role = Role::create(['name' => $roleName]);
            $group->roles()->attach($role->id);
            $roles[$roleName] = $role;
        }

        // Create users with professional credentials
        $users = [
            [
                'name' => 'Dr. Sarah Grey',
                'email' => 'sarah.grey@hospital.com',
                'password' => bcrypt('password'),
                'professional_type' => 'md',
                'license_number' => 'MD123456',
                'specialty' => 'Neurosurgery',
                'years_experience' => 15,
                'supervising_provider' => true,
            ],
            [
                'name' => 'Dr. Derek Shepherd', 
                'email' => 'derek.shepherd@hospital.com',
                'password' => bcrypt('password'),
                'professional_type' => 'md',
                'license_number' => 'MD789012',
                'specialty' => 'Neurosurgery',
                'years_experience' => 20,
                'supervising_provider' => true,
            ],
            [
                'name' => 'Alex Thompson PA',
                'email' => 'alex.thompson@hospital.com', 
                'password' => bcrypt('password'),
                'professional_type' => 'app',
                'license_number' => 'PA345678',
                'specialty' => 'Neurosurgery',
                'years_experience' => 8,
                'supervising_provider' => false,
            ],
            [
                'name' => 'Meredith Johnson NP',
                'email' => 'meredith.johnson@hospital.com',
                'password' => bcrypt('password'),
                'professional_type' => 'app', 
                'license_number' => 'NP567890',
                'specialty' => 'Neurosurgery',
                'years_experience' => 12,
                'supervising_provider' => false,
            ],
        ];

        foreach ($users as $userData) {
            $user = User::create($userData);
            
            // Add user to group as a member who can be scheduled
            $user->groups()->attach($group->id, [
                'role' => 'member',
                'can_be_scheduled' => true,
            ]);
        }

        // Make the first user an admin
        $adminUser = User::first();
        $adminUser->groups()->updateExistingPivot($group->id, ['role' => 'admin']);

        // Create providers (for backward compatibility)
        $providers = collect([
            ['name' => 'Dr. Sarah Grey', 'type' => 'MD'],
            ['name' => 'Dr. Derek Shepherd', 'type' => 'MD'], 
            ['name' => 'Alex Thompson PA', 'type' => 'PA'],
            ['name' => 'Meredith Johnson NP', 'type' => 'NP'],
        ])->map(fn($p) => Provider::create($p));

        $group->providers()->attach($providers->pluck('id'));

        // Create a pairing rule: Assistant Call role requires pairing with MDs
        RolePairingRule::create([
            'group_id' => $group->id,
            'role_id' => $roles['Assistant Call']->id,
            'requires_pairing_with' => 'md',
            'pairing_method' => 'preference',
            'max_pairs_per_supervisor' => 2,
            'strict_pairing' => true,
        ]);

        // Create scheduling rules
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
                    'Assistant' => ['eligible_types' => ['MD', 'DO', 'PA', 'NP'], 'weight' => 1, 'requires_pairing' => true],
                    'Backup' => ['eligible_types' => ['MD', 'DO'], 'weight' => 1],
                ],
            ]
        ]);
    }
}
