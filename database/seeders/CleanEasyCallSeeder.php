<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Group;
use App\Models\Role;
use App\Models\ShiftType;
use App\Models\Assignment;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class CleanEasyCallSeeder extends Seeder
{
    public function run(): void
    {
        // Create Groups
        $neurosurgery = Group::create([
            'name' => 'Neurosurgery',
            'timezone' => 'America/New_York',
            'default_shift_start' => '07:00:00',
            'default_shift_length_hours' => 24,
            'weekend_policy' => 'include',
            'dst_policy' => 'auto',
        ]);

        $cardiology = Group::create([
            'name' => 'Cardiology', 
            'timezone' => 'America/New_York',
            'default_shift_start' => '18:00:00',
            'default_shift_length_hours' => 12,
            'weekend_policy' => 'include',
            'dst_policy' => 'auto',
        ]);

        // Create Roles
        $primaryCall = Role::create([
            'name' => 'Primary Call',
            'description' => 'Primary on-call physician',
            'group_id' => $neurosurgery->id,
            'sort_order' => 1,
        ]);

        $secondaryCall = Role::create([
            'name' => 'Secondary Call',
            'description' => 'Backup on-call physician', 
            'group_id' => $neurosurgery->id,
            'sort_order' => 2,
        ]);

        $paCall = Role::create([
            'name' => 'PA Call',
            'description' => 'Physician Assistant call',
            'group_id' => $neurosurgery->id,
            'sort_order' => 3,
        ]);

        // Create Shift Types
        $callShift = \App\Models\ShiftType::create([
            'name' => 'Call',
            'description' => 'Primary call shift',
            'group_id' => $neurosurgery->id,
            'color' => '#3B82F6',
            'start_time' => '07:00:00',
            'duration_hours' => 24,
        ]);

        $postCallShift = \App\Models\ShiftType::create([
            'name' => 'Post-call',
            'description' => 'Post-call recovery',
            'group_id' => $neurosurgery->id,
            'color' => '#10B981',
            'start_time' => '07:00:00',
            'duration_hours' => 8,
            'affects_next_day' => false,
        ]);

        // Cardiology roles
        $cardioCall = Role::create([
            'name' => 'Primary Call',
            'description' => 'Primary on-call cardiologist',
            'group_id' => $cardiology->id,
            'sort_order' => 1,
        ]);

        // Cardiology shift types
        $cardioCallShift = \App\Models\ShiftType::create([
            'name' => 'Night Call',
            'description' => 'Cardiology night call',
            'group_id' => $cardiology->id,
            'color' => '#F59E0B',
            'start_time' => '18:00:00',
            'duration_hours' => 12,
        ]);

        // Create Users with first_name, last_name, professional_type
        $users = [
            // Neurosurgery Team
            [
                'first_name' => 'John',
                'last_name' => 'Smith',
                'email' => 'jsmith@example.com',
                'professional_type' => 'MD',
                'specialty' => 'Neurosurgery',
                'years_experience' => 15,
                'group' => $neurosurgery,
                'system_role' => 'group_admin'
            ],
            [
                'first_name' => 'Sarah',
                'last_name' => 'Johnson',
                'email' => 'sjohnson@example.com',
                'professional_type' => 'MD',
                'specialty' => 'Neurosurgery',
                'years_experience' => 8,
                'group' => $neurosurgery,
                'system_role' => 'provider'
            ],
            [
                'first_name' => 'Michael',
                'last_name' => 'Davis',
                'email' => 'mdavis@example.com',
                'professional_type' => 'DO',
                'specialty' => 'Neurosurgery',
                'years_experience' => 12,
                'group' => $neurosurgery,
                'system_role' => 'provider'
            ],
            [
                'first_name' => 'Lisa',
                'last_name' => 'Rodriguez',
                'email' => 'lrodriguez@example.com',
                'professional_type' => 'PA',
                'specialty' => 'Neurosurgery',
                'years_experience' => 6,
                'group' => $neurosurgery,
                'system_role' => 'provider'
            ],

            // Cardiology Team
            [
                'first_name' => 'Robert',
                'last_name' => 'Wilson',
                'email' => 'rwilson@example.com',
                'professional_type' => 'MD',
                'specialty' => 'Cardiology',
                'years_experience' => 20,
                'group' => $cardiology,
                'system_role' => 'group_admin'
            ],
            [
                'first_name' => 'Jennifer',
                'last_name' => 'Brown',
                'email' => 'jbrown@example.com',
                'professional_type' => 'MD',
                'specialty' => 'Cardiology',
                'years_experience' => 10,
                'group' => $cardiology,
                'system_role' => 'provider'
            ],
            [
                'first_name' => 'David',
                'last_name' => 'Miller',
                'email' => 'dmiller@example.com',
                'professional_type' => 'NP',
                'specialty' => 'Cardiology',
                'years_experience' => 5,
                'group' => $cardiology,
                'system_role' => 'provider'
            ],
        ];

        foreach ($users as $userData) {
            $group = $userData['group'];
            unset($userData['group']);
            
            $user = User::create([
                'name' => $userData['first_name'] . ' ' . $userData['last_name'],
                'first_name' => $userData['first_name'],
                'last_name' => $userData['last_name'],
                'email' => $userData['email'],
                'password' => Hash::make('password'),
                'professional_type' => $userData['professional_type'],
                'specialty' => $userData['specialty'],
                'years_experience' => $userData['years_experience'],
                'system_role' => $userData['system_role'],
                'is_active' => true,
            ]);

            // Attach user to group
            $user->groups()->attach($group->id, [
                'role_in_group' => $userData['system_role'] === 'group_admin' ? 'admin' : 'member',
                'is_primary_group' => true,
                'is_active' => true,
            ]);
        }

        // Create some sample assignments for this week
        $startOfWeek = Carbon::now()->startOfWeek();
        
        // Neurosurgery assignments
        $neuroUsers = $neurosurgery->users()->wherePivot('is_active', true)->get();
        for ($i = 0; $i < 7; $i++) {
            $date = $startOfWeek->clone()->addDays($i);
            
            Assignment::create([
                'group_id' => $neurosurgery->id,
                'user_id' => $neuroUsers->random()->id,
                'role_id' => $primaryCall->id,
                'shift_type_id' => $callShift->id,
                'date' => $date->format('Y-m-d'),
                'shift_start' => '07:00:00',
                'shift_length_hours' => 24,
                'status' => 'scheduled',
            ]);

            if ($i % 2 === 0) { // Secondary call every other day
                Assignment::create([
                    'group_id' => $neurosurgery->id,
                    'user_id' => $neuroUsers->random()->id,
                    'role_id' => $secondaryCall->id,
                    'shift_type_id' => $callShift->id,
                    'date' => $date->format('Y-m-d'),
                    'shift_start' => '07:00:00',
                    'shift_length_hours' => 24,
                    'status' => 'scheduled',
                ]);
            }
        }

        // Cardiology assignments
        $cardioUsers = $cardiology->users()->wherePivot('is_active', true)->get();
        for ($i = 0; $i < 7; $i++) {
            $date = $startOfWeek->clone()->addDays($i);
            
            Assignment::create([
                'group_id' => $cardiology->id,
                'user_id' => $cardioUsers->random()->id,
                'role_id' => $cardioCall->id,
                'shift_type_id' => $cardioCallShift->id,
                'date' => $date->format('Y-m-d'),
                'shift_start' => '18:00:00',
                'shift_length_hours' => 12,
                'status' => 'scheduled',
            ]);
        }

        $this->command->info('Clean EasyCall data seeded successfully!');
        $this->command->info('Neurosurgery Team: ' . $neuroUsers->count() . ' users');
        $this->command->info('Cardiology Team: ' . $cardioUsers->count() . ' users');
        $this->command->info('Sample assignments created for this week');
    }
}
