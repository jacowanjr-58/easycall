<?php

require_once __DIR__ . '/vendor/autoload.php';

use App\Services\ScheduleAIService;
use App\Services\OpenAIService;
use App\Models\Group;
use App\Models\User;
use Carbon\Carbon;

// Mock data for testing
$mockContext = [
    'start_date' => '2025-08-29',
    'end_date' => '2025-09-05',
    'providers' => [
        ['id' => 1, 'name' => 'Dr. Smith', 'email' => 'smith@example.com'],
        ['id' => 2, 'name' => 'Dr. Johnson', 'email' => 'johnson@example.com'],
        ['id' => 3, 'name' => 'Dr. Williams', 'email' => 'williams@example.com'],
        ['id' => 4, 'name' => 'Dr. Brown', 'email' => 'brown@example.com'],
    ],
    'roles' => [
        ['id' => 1, 'name' => 'Attending Physician'],
        ['id' => 2, 'name' => 'Resident'],
    ],
    'user_preferences' => [
        [
            'user_id' => 1,
            'preferences' => [
                'preferred_days' => [1, 2, 3], // Mon, Tue, Wed
                'avoided_days' => [6, 0], // Sat, Sun
                'preferred_shift_types' => ['day'],
                'avoided_shift_types' => ['night'],
                'weekend_preference' => 'avoid'
            ]
        ],
        [
            'user_id' => 2,
            'preferences' => [
                'preferred_days' => [4, 5], // Thu, Fri
                'avoided_days' => [],
                'preferred_shift_types' => ['night'],
                'avoided_shift_types' => [],
                'weekend_preference' => 'prefer'
            ]
        ],
        [
            'user_id' => 3,
            'preferences' => [
                'preferred_days' => [6, 0], // Sat, Sun
                'avoided_days' => [1, 2],
                'preferred_shift_types' => ['weekend_day'],
                'avoided_shift_types' => [],
                'weekend_preference' => 'prefer'
            ]
        ],
        [
            'user_id' => 4,
            'preferences' => [
                'preferred_days' => [],
                'avoided_days' => [],
                'preferred_shift_types' => [],
                'avoided_shift_types' => [],
                'weekend_preference' => 'neutral'
            ]
        ]
    ],
    'time_offs' => [
        [
            'provider_id' => 2,
            'start_at' => '2025-09-01 00:00:00',
            'end_at' => '2025-09-02 23:59:59',
            'reason' => 'Personal time off'
        ]
    ]
];

$mockParams = [
    'fairness_weight' => 0.6,
    'preference_weight' => 0.4,
    'include_weekends' => true,
];

echo "🤖 Testing AI Fairness Algorithm with Preference Weighting\n";
echo "=========================================================\n\n";

try {
    // Create service instances
    $openAiService = new OpenAIService();
    $scheduleService = new ScheduleAIService($openAiService);
    
    // Use reflection to access private method for testing
    $reflection = new ReflectionClass($scheduleService);
    $method = $reflection->getMethod('distributeShiftsFairly');
    $method->setAccessible(true);
    
    // Generate schedule
    $result = $method->invokeArgs($scheduleService, [$mockContext, $mockParams, null]);
    
    echo "✅ Algorithm executed successfully!\n\n";
    echo "📊 Schedule Results:\n";
    echo "-------------------\n";
    echo "Algorithm: " . $result['algorithm'] . "\n";
    echo "Total Assignments: " . count($result['shifts']) . "\n";
    echo "Unassigned Slots: " . count($result['unassigned_slots']) . "\n\n";
    
    if (!empty($result['metadata'])) {
        echo "📈 Metadata:\n";
        foreach ($result['metadata'] as $key => $value) {
            echo "  {$key}: {$value}\n";
        }
        echo "\n";
    }
    
    if (!empty($result['provider_stats'])) {
        echo "👥 Provider Statistics:\n";
        echo "-----------------------\n";
        foreach ($result['provider_stats'] as $providerId => $stats) {
            $providerName = collect($mockContext['providers'])->firstWhere('id', $providerId)['name'] ?? "Provider {$providerId}";
            echo "  {$providerName}:\n";
            echo "    Total Hours: {$stats['total_hours']}\n";
            echo "    Shift Count: {$stats['shift_count']}\n";
            echo "    Weekend Shifts: {$stats['weekend_shifts']}\n";
            echo "    Night Shifts: {$stats['night_shifts']}\n";
            echo "    Consecutive Days: {$stats['consecutive_days']}\n\n";
        }
    }
    
    echo "📅 Sample Assignments (first 10):\n";
    echo "--------------------------------\n";
    $sampleAssignments = array_slice($result['shifts'], 0, 10);
    foreach ($sampleAssignments as $assignment) {
        $providerName = collect($mockContext['providers'])->firstWhere('id', $assignment['provider_id'])['name'] ?? "Unknown";
        echo "  {$assignment['date']} {$assignment['start_time']}-{$assignment['end_time']} | {$providerName} | {$assignment['shift_type']} | Score: {$assignment['assignment_score']}\n";
    }
    
    if (count($result['shifts']) > 10) {
        echo "  ... and " . (count($result['shifts']) - 10) . " more assignments\n";
    }
    
    echo "\n🎯 Test completed successfully!\n";
    echo "\nNext steps:\n";
    echo "- Test with real database data\n";
    echo "- Fine-tune scoring algorithms\n";
    echo "- Add more constraint validation\n";
    echo "- Implement other optimization strategies\n";
    
} catch (Exception $e) {
    echo "❌ Error testing algorithm: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
