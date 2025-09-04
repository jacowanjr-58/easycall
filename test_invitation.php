<?php

require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

// Get the first admin user and group
$admin = App\Models\User::where('email', 'sarah.grey@hospital.com')->first();
$group = App\Models\Group::first();

if (!$admin) {
    echo "Admin user not found\n";
    exit(1);
}

if (!$group) {
    echo "Group not found\n";
    exit(1);
}

// Create a test invitation
$invitation = App\Models\UserInvitation::createInvitation([
    'email' => 'john.doe@example.com',
    'name' => 'Dr. John Doe',
    'invited_by_user_id' => $admin->id,
    'group_id' => $group->id,
    'role_in_group' => 'member',
    'can_be_scheduled' => true,
    'professional_type' => 'md',
    'specialty' => 'Internal Medicine',
    'years_experience' => 10,
    'supervising_provider' => true,
    'admin_notes' => 'Experienced physician, can supervise APPs'
]);

echo "Invitation created successfully!\n";
echo "Email: " . $invitation->email . "\n";
echo "Name: " . $invitation->name . "\n";
echo "Token: " . $invitation->token . "\n";
echo "Expires: " . $invitation->expires_at . "\n";
echo "Group: " . $invitation->group->name . "\n";
echo "Invited by: " . $invitation->invitedBy->name . "\n";
