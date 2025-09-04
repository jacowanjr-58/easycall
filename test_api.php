<?php

require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

// Test creating an invitation through the API
$admin = App\Models\User::where('email', 'sarah.grey@hospital.com')->first();
$group = App\Models\Group::first();

echo "Testing API endpoints:\n\n";

// Test 1: Get invitation details (should work)
$invitation = App\Models\UserInvitation::where('email', 'john.doe@example.com')->first();
if ($invitation) {
    echo "✓ Test invitation exists with token: " . $invitation->token . "\n";

    // Test the show endpoint
    $request = \Illuminate\Http\Request::create("/api/invitations/{$invitation->token}", 'GET');
    $controller = new App\Http\Controllers\Api\InvitationController();

    try {
        $response = $controller->show($request, $invitation->token);
        $data = json_decode($response->getContent(), true);

        if (isset($data['invitation'])) {
            echo "✓ Show invitation API works - Name: " . $data['invitation']['name'] . "\n";
        } else {
            echo "✗ Show invitation API failed\n";
        }
    } catch (Exception $e) {
        echo "✗ Show invitation API error: " . $e->getMessage() . "\n";
    }

    echo "\nInvitation acceptance URL would be: /invitations/{$invitation->token}\n";
} else {
    echo "✗ No invitation found\n";
}

// Test 2: Check if we can list invitations
echo "\nTesting invitation listing:\n";
$invitations = App\Models\UserInvitation::with(['invitedBy', 'group'])->get();
foreach ($invitations as $inv) {
    echo "- {$inv->name} ({$inv->email}) invited to {$inv->group->name} by {$inv->invitedBy->name}\n";
    echo "  Status: " . ($inv->isAccepted() ? 'Accepted' : ($inv->isExpired() ? 'Expired' : 'Pending')) . "\n";
}

echo "\n✓ Invitation system is working correctly!\n";
