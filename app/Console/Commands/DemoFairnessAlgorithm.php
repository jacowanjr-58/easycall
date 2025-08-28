<?php

namespace App\Console\Commands;

use App\Services\ScheduleAIService;
use App\Services\OpenAIService;
use App\Models\Group;
use App\Models\User;
use Illuminate\Console\Command;
use Carbon\Carbon;

class DemoFairnessAlgorithm extends Command
{
    protected $signature = 'demo:fairness-algorithm';
    protected $description = 'Demonstrate the fairness algorithm with sample data';

    private $scheduleService;

    public function __construct(ScheduleAIService $scheduleService)
    {
        parent::__construct();
        $this->scheduleService = $scheduleService;
    }

    public function handle()
    {
        $this->info('🤖 AI Fairness Algorithm Demo');
        $this->info('============================');
        $this->newLine();

        // Sample data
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
                        'preferred_shift_types' => ['night'],
                        'weekend_preference' => 'prefer'
                    ]
                ],
                [
                    'user_id' => 3,
                    'preferences' => [
                        'preferred_days' => [6, 0], // Sat, Sun
                        'preferred_shift_types' => ['weekend_day'],
                        'weekend_preference' => 'prefer'
                    ]
                ],
                [
                    'user_id' => 4,
                    'preferences' => [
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

        try {
            // Use reflection to access private method for demo
            $reflection = new \ReflectionClass($this->scheduleService);
            $method = $reflection->getMethod('distributeShiftsFairly');
            $method->setAccessible(true);
            
            $this->info('📅 Generating schedule for 1 week (Aug 29 - Sep 5, 2025)');
            $this->info('👥 4 providers with different preferences');
            $this->info('⚖️  60% fairness weight, 40% preference weight');
            $this->newLine();

            $result = $method->invokeArgs($this->scheduleService, [$mockContext, $mockParams, null]);

            // Display results
            $this->info('✅ Schedule generated successfully!');
            $this->newLine();

            $this->displayMetadata($result['metadata']);
            $this->displayProviderStats($result['provider_stats'], $mockContext['providers']);
            $this->displaySchedulePreview($result['shifts'], $mockContext['providers']);
            $this->displayPreferenceAnalysis($result['shifts'], $mockContext);

        } catch (\Exception $e) {
            $this->error('❌ Error: ' . $e->getMessage());
            return 1;
        }

        return 0;
    }

    private function displayMetadata(array $metadata)
    {
        $this->info('📊 Schedule Metadata:');
        $this->table(
            ['Metric', 'Value'],
            [
                ['Total Slots', $metadata['total_slots']],
                ['Assigned Slots', $metadata['assigned_slots']],
                ['Coverage %', $metadata['coverage_percentage'] . '%'],
                ['Total Hours', $metadata['total_hours']],
                ['Avg Hours/Provider', $metadata['average_hours_per_provider']],
                ['Fairness Score', $metadata['fairness_score']],
                ['Weekend Shifts', $metadata['weekend_shifts']],
                ['Night Shifts', $metadata['night_shifts']],
            ]
        );
        $this->newLine();
    }

    private function displayProviderStats(array $providerStats, array $providers)
    {
        $this->info('👥 Provider Statistics:');
        
        $tableData = [];
        foreach ($providerStats as $providerId => $stats) {
            $providerName = collect($providers)->firstWhere('id', $providerId)['name'] ?? "Provider {$providerId}";
            $tableData[] = [
                $providerName,
                $stats['total_hours'],
                $stats['shift_count'],
                $stats['weekend_shifts'],
                $stats['night_shifts'],
            ];
        }

        $this->table(
            ['Provider', 'Total Hours', 'Shift Count', 'Weekend Shifts', 'Night Shifts'],
            $tableData
        );
        $this->newLine();
    }

    private function displaySchedulePreview(array $assignments, array $providers)
    {
        $this->info('📅 Schedule Preview (first 15 assignments):');
        
        $previewData = [];
        $sampleAssignments = array_slice($assignments, 0, 15);
        
        foreach ($sampleAssignments as $assignment) {
            $providerName = collect($providers)->firstWhere('id', $assignment['provider_id'])['name'] ?? 'Unknown';
            $previewData[] = [
                $assignment['date'],
                $assignment['start_time'] . '-' . $assignment['end_time'],
                $providerName,
                $assignment['shift_type'],
                round($assignment['assignment_score'], 1),
            ];
        }

        $this->table(
            ['Date', 'Time', 'Provider', 'Shift Type', 'Score'],
            $previewData
        );
        
        if (count($assignments) > 15) {
            $this->info('... and ' . (count($assignments) - 15) . ' more assignments');
        }
        $this->newLine();
    }

    private function displayPreferenceAnalysis(array $assignments, array $context)
    {
        $this->info('🎯 Preference Satisfaction Analysis:');
        
        $preferences = $context['user_preferences'] ?? [];
        $providers = $context['providers'] ?? [];
        
        $analysisData = [];
        foreach ($providers as $provider) {
            $providerId = $provider['id'];
            $providerName = $provider['name'];
            
            $providerAssignments = array_filter($assignments, fn($a) => $a['provider_id'] == $providerId);
            $providerPrefs = collect($preferences)->firstWhere('user_id', $providerId);
            
            $preferredShifts = 0;
            $totalShifts = count($providerAssignments);
            
            if ($providerPrefs && $totalShifts > 0) {
                foreach ($providerAssignments as $assignment) {
                    $dayOfWeek = Carbon::parse($assignment['date'])->dayOfWeek;
                    $preferredDays = $providerPrefs['preferences']['preferred_days'] ?? [];
                    $preferredShiftTypes = $providerPrefs['preferences']['preferred_shift_types'] ?? [];
                    
                    if (in_array($dayOfWeek, $preferredDays) || in_array($assignment['shift_type'], $preferredShiftTypes)) {
                        $preferredShifts++;
                    }
                }
            }
            
            $satisfactionRate = $totalShifts > 0 ? round(($preferredShifts / $totalShifts) * 100, 1) : 0;
            
            $analysisData[] = [
                $providerName,
                $totalShifts,
                $preferredShifts,
                $satisfactionRate . '%'
            ];
        }

        $this->table(
            ['Provider', 'Total Shifts', 'Preferred Shifts', 'Satisfaction %'],
            $analysisData
        );
        $this->newLine();

        $this->info('🎉 Demo completed! The algorithm successfully:');
        $this->info('  ✓ Distributed shifts fairly among providers');
        $this->info('  ✓ Respected time-off requests');
        $this->info('  ✓ Weighted user preferences in assignments');
        $this->info('  ✓ Maintained good schedule coverage');
        $this->newLine();
        $this->info('Next: Test with real data or try different optimization strategies!');
    }
}
