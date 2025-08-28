<?php

namespace Tests\Unit;

use App\Services\ScheduleAIService;
use App\Services\OpenAIService;
use Tests\TestCase;
use Carbon\Carbon;

class FairnessAlgorithmTest extends TestCase
{
    private $scheduleService;
    private $mockContext;
    private $mockParams;

    protected function setUp(): void
    {
        parent::setUp();
        
        $openAiService = new OpenAIService();
        $this->scheduleService = new ScheduleAIService($openAiService);
        
        // Mock data for testing
        $this->mockContext = [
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

        $this->mockParams = [
            'fairness_weight' => 0.6,
            'preference_weight' => 0.4,
            'include_weekends' => true,
        ];
    }

    /** @test */
    public function it_can_generate_a_fair_schedule_with_preferences()
    {
        // Use reflection to access private method
        $reflection = new \ReflectionClass($this->scheduleService);
        $method = $reflection->getMethod('distributeShiftsFairly');
        $method->setAccessible(true);
        
        // Generate schedule
        $result = $method->invokeArgs($this->scheduleService, [
            $this->mockContext, 
            $this->mockParams, 
            null
        ]);
        
        // Assertions
        $this->assertIsArray($result);
        $this->assertEquals('fairness_with_preferences', $result['algorithm']);
        $this->assertArrayHasKey('shifts', $result);
        $this->assertArrayHasKey('metadata', $result);
        $this->assertArrayHasKey('provider_stats', $result);
        
        // Check that shifts were generated
        $this->assertGreaterThan(0, count($result['shifts']));
        
        // Check metadata structure
        $metadata = $result['metadata'];
        $this->assertArrayHasKey('coverage_percentage', $metadata);
        $this->assertArrayHasKey('total_hours', $metadata);
        $this->assertArrayHasKey('fairness_score', $metadata);
        
        // Check provider stats
        $providerStats = $result['provider_stats'];
        $this->assertCount(4, $providerStats); // Should have stats for all 4 providers
        
        foreach ($providerStats as $providerId => $stats) {
            $this->assertArrayHasKey('total_hours', $stats);
            $this->assertArrayHasKey('shift_count', $stats);
            $this->assertArrayHasKey('weekend_shifts', $stats);
            $this->assertArrayHasKey('night_shifts', $stats);
        }
    }

    /** @test */
    public function it_respects_time_off_requests()
    {
        // Use reflection to access private method
        $reflection = new \ReflectionClass($this->scheduleService);
        $method = $reflection->getMethod('distributeShiftsFairly');
        $method->setAccessible(true);
        
        // Generate schedule
        $result = $method->invokeArgs($this->scheduleService, [
            $this->mockContext, 
            $this->mockParams, 
            null
        ]);
        
        // Check that provider 2 has no assignments during their time off period
        $provider2Assignments = array_filter($result['shifts'], function($assignment) {
            return $assignment['provider_id'] == 2 && 
                   $assignment['date'] >= '2025-09-01' && 
                   $assignment['date'] <= '2025-09-02';
        });
        
        $this->assertEmpty($provider2Assignments, 'Provider 2 should not have assignments during time off');
    }

    /** @test */
    public function it_distributes_shifts_fairly()
    {
        // Use reflection to access private method
        $reflection = new \ReflectionClass($this->scheduleService);
        $method = $reflection->getMethod('distributeShiftsFairly');
        $method->setAccessible(true);
        
        // Generate schedule
        $result = $method->invokeArgs($this->scheduleService, [
            $this->mockContext, 
            $this->mockParams, 
            null
        ]);
        
        $providerStats = $result['provider_stats'];
        $totalHours = array_column($providerStats, 'total_hours');
        
        // Check that hours are relatively evenly distributed
        $maxHours = max($totalHours);
        $minHours = min($totalHours);
        $hoursDifference = $maxHours - $minHours;
        
        // The difference shouldn't be more than 3 full shifts (72 hours)
        // This accounts for preferences, constraints, and time-off requests
        $this->assertLessThanOrEqual(72, $hoursDifference, 'Hour distribution should be relatively fair');
    }

    /** @test */
    public function it_generates_valid_assignment_structure()
    {
        // Use reflection to access private method
        $reflection = new \ReflectionClass($this->scheduleService);
        $method = $reflection->getMethod('distributeShiftsFairly');
        $method->setAccessible(true);
        
        // Generate schedule
        $result = $method->invokeArgs($this->scheduleService, [
            $this->mockContext, 
            $this->mockParams, 
            null
        ]);
        
        if (!empty($result['shifts'])) {
            $assignment = $result['shifts'][0];
            
            // Check required fields
            $this->assertArrayHasKey('id', $assignment);
            $this->assertArrayHasKey('provider_id', $assignment);
            $this->assertArrayHasKey('provider_name', $assignment);
            $this->assertArrayHasKey('role_id', $assignment);
            $this->assertArrayHasKey('date', $assignment);
            $this->assertArrayHasKey('start_time', $assignment);
            $this->assertArrayHasKey('end_time', $assignment);
            $this->assertArrayHasKey('shift_type', $assignment);
            $this->assertArrayHasKey('duration_hours', $assignment);
            $this->assertArrayHasKey('assignment_score', $assignment);
            
            // Check data types
            $this->assertIsInt($assignment['provider_id']);
            $this->assertIsString($assignment['date']);
            $this->assertIsNumeric($assignment['duration_hours']);
            $this->assertIsNumeric($assignment['assignment_score']);
        }
    }
}
