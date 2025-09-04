<?php

require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

echo "Users in database:\n";
$users = App\Models\User::all();
foreach ($users as $user) {
    echo "- " . $user->name . " (" . $user->email . ")\n";
}

echo "\nGroups in database:\n";
$groups = App\Models\Group::all();
foreach ($groups as $group) {
    echo "- " . $group->name . "\n";
}
