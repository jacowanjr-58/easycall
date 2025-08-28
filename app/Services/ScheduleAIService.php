<?php

namespace App\Services;

use App\Models\AiGeneratedSchedule;
use App\Models\Group;
use App\Models\User;
use App\Models\Assignment;
use App\Models\TimeOff;
use App\Models\UserPreference;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Collection;

class ScheduleAIService
{
    private $openAiService;
    
    public function __construct(OpenAIService $openAiService)
    {
        $this->openAiService = $openAiService;
    }

    /**
     * Generate multiple optimized schedules for a group
     */
    public function generateOptimizedSchedules(
        Group $group,
        User $creator,
        Carbon $startDate,
        Carbon $endDate,
        array $strategies = ['fairness', 'workload', 'preferences', 'blended'],
        ?string $naturalLanguagePrompt = null,
        array $customParameters = []
    ): Collection {
        $schedules = collect();
        
        // Gather all context data
        $context = $this->gatherSchedulingContext($group, $startDate, $endDate);
        
        foreach ($strategies as $strategy) {
            try {
                $schedule = $this->generateSingleSchedule(
                    $group,
                    $creator,
                    $startDate,
                    $endDate,
                    $strategy,
                    $context,
                    $naturalLanguagePrompt,
                    $customParameters[$strategy] ?? []
                );
                
                if ($schedule) {
                    $schedules->push($schedule);
                }
            } catch (\Exception $e) {
                Log::error("Failed to generate {$strategy} schedule", [
                    'group_id' => $group->id,
                    'error' => $e->getMessage()
                ]);
            }
        }
        
        return $schedules->sortByDesc('overall_score');
    }

    /**
     * Generate a single optimized schedule
     */
    public function generateSingleSchedule(
        Group $group,
        User $creator,
        Carbon $startDate,
        Carbon $endDate,
        string $strategy,
        ?array $context = null,
        ?string $naturalLanguagePrompt = null,
        array $customParameters = []
    ): ?AiGeneratedSchedule {
        $startTime = microtime(true);
        
        if (!$context) {
            $context = $this->gatherSchedulingContext($group, $startDate, $endDate);
        }
        
        // Check for existing schedules in this timeframe
        $existingSchedules = $this->checkExistingSchedules($group, $startDate, $endDate);
        
        // Get optimization parameters
        $optimizationParams = $this->getOptimizationParameters($strategy, $customParameters);
        
        // Generate the schedule using AI and algorithms
        $scheduleData = $this->generateScheduleData($group, $context, $optimizationParams, $naturalLanguagePrompt);
        
        // Calculate scores
        $scores = $this->calculateScheduleScores($scheduleData, $context, $optimizationParams);
        
        // Detect conflicts
        $conflicts = $this->detectConflicts($scheduleData, $context);
        
        $generationTime = (microtime(true) - $startTime) * 1000;
        
        // Create and save the schedule
        return AiGeneratedSchedule::create([
            'group_id' => $group->id,
            'created_by' => $creator->id,
            'name' => $this->generateScheduleName($strategy, $startDate, $endDate),
            'description' => $this->generateScheduleDescription($strategy, $naturalLanguagePrompt),
            'start_date' => $startDate,
            'end_date' => $endDate,
            'status' => AiGeneratedSchedule::STATUS_DRAFT,
            'optimization_strategy' => $strategy,
            'optimization_parameters' => $optimizationParams,
            'ai_prompt' => $naturalLanguagePrompt,
            'generation_context' => $context,
            'schedule_data' => $scheduleData,
            'shift_assignments' => $this->formatShiftAssignments($scheduleData),
            'overall_score' => $scores['overall'],
            'fairness_score' => $scores['fairness'],
            'preference_score' => $scores['preferences'],
            'workload_score' => $scores['workload'],
            'coverage_score' => $scores['coverage'],
            'constraint_score' => $scores['constraints'],
            'detailed_metrics' => $scores['detailed'],
            'conflicts' => $conflicts,
            'warnings' => $this->generateWarnings($scheduleData, $context, $conflicts),
            'has_conflicts' => !empty($conflicts),
            'overwrites_existing' => !empty($existingSchedules),
            'generation_time_ms' => round($generationTime),
            'ai_model_used' => $this->openAiService->getModelVersion(),
            'ai_usage_stats' => $this->openAiService->getLastUsageStats(),
        ]);
    }

    /**
     * Gather all context needed for schedule generation
     */
    private function gatherSchedulingContext(Group $group, Carbon $startDate, Carbon $endDate): array
    {
        return [
            'group' => [
                'id' => $group->id,
                'name' => $group->name,
                'time_zone' => $group->time_zone,
                'default_shift_start' => $group->default_shift_start,
                'default_shift_length_hours' => $group->default_shift_length_hours,
                'weekend_policy' => $group->weekend_policy,
                'dst_policy' => $group->dst_policy,
            ],
            'date_range' => [
                'start_date' => $startDate->format('Y-m-d'),
                'end_date' => $endDate->format('Y-m-d'),
                'duration_days' => $startDate->diffInDays($endDate) + 1,
                'weekends_count' => $this->countWeekends($startDate, $endDate),
            ],
            'providers' => $this->getProviderContext($group),
            'roles' => $this->getRoleContext($group),
            'preferences' => $this->getPreferencesContext($group),
            'time_offs' => $this->getTimeOffContext($group, $startDate, $endDate),
            'existing_assignments' => $this->getExistingAssignments($group, $startDate, $endDate),
            'pairing_rules' => $this->getPairingRules($group),
            'shift_patterns' => $this->getShiftPatterns($group),
        ];
    }

    /**
     * Get provider context with their roles and capabilities
     */
    private function getProviderContext(Group $group): array
    {
        return $group->providers()
            ->with(['roles', 'userPreferences'])
            ->get()
            ->map(function ($provider) {
                return [
                    'id' => $provider->id,
                    'name' => $provider->name,
                    'professional_type' => $provider->professional_type,
                    'specialty' => $provider->specialty,
                    'years_experience' => $provider->years_experience,
                    'roles' => $provider->roles->pluck('name', 'id')->toArray(),
                    'can_supervise' => $provider->professional_type === 'MD',
                    'needs_supervision' => in_array($provider->professional_type, ['PA', 'NP']),
                ];
            })->toArray();
    }

    /**
     * Get role context and requirements
     */
    private function getRoleContext(Group $group): array
    {
        return $group->roles()
            ->with(['pairingRules'])
            ->get()
            ->map(function ($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'description' => $role->description,
                    'requires_pairing' => $role->pairingRules->isNotEmpty(),
                    'pairing_rules' => $role->pairingRules->map(function ($rule) {
                        return [
                            'supervisor_role_id' => $rule->supervisor_role_id,
                            'required' => $rule->required,
                            'max_supervisees' => $rule->max_supervisees,
                        ];
                    })->toArray(),
                ];
            })->toArray();
    }

    /**
     * Get user preferences for scheduling
     */
    private function getPreferencesContext(Group $group): array
    {
        return UserPreference::where('group_id', $group->id)
            ->with('user')
            ->get()
            ->map(function ($preference) {
                return [
                    'user_id' => $preference->user_id,
                    'preferred_days' => $preference->preferred_days ?? [],
                    'avoided_days' => $preference->avoided_days ?? [],
                    'max_consecutive_days' => $preference->max_consecutive_days,
                    'preferred_shift_start' => $preference->preferred_shift_start,
                    'preferred_shift_length' => $preference->preferred_shift_length,
                    'weekend_preference' => $preference->weekend_preference,
                    'ideal_shifts_per_period' => $preference->ideal_shifts_per_period,
                    'notes' => $preference->notes,
                ];
            })->keyBy('user_id')->toArray();
    }

    /**
     * Get time-off data for the period
     */
    private function getTimeOffContext(Group $group, Carbon $startDate, Carbon $endDate): array
    {
        return TimeOff::where('group_id', $group->id)
            ->approved()
            ->overlapping($startDate, $endDate)
            ->with('user')
            ->get()
            ->map(function ($timeOff) {
                return [
                    'user_id' => $timeOff->user_id,
                    'type' => $timeOff->type,
                    'start_date' => $timeOff->start_date->format('Y-m-d'),
                    'end_date' => $timeOff->end_date->format('Y-m-d'),
                    'is_partial_day' => $timeOff->is_partial_day,
                    'start_time' => $timeOff->start_time?->format('H:i'),
                    'end_time' => $timeOff->end_time?->format('H:i'),
                    'reason' => $timeOff->reason,
                ];
            })->toArray();
    }

    /**
     * Get existing assignments in the timeframe
     */
    private function getExistingAssignments(Group $group, Carbon $startDate, Carbon $endDate): array
    {
        return Assignment::where('group_id', $group->id)
            ->whereBetween('shift_date', [$startDate, $endDate])
            ->with(['user', 'role'])
            ->get()
            ->map(function ($assignment) {
                return [
                    'id' => $assignment->id,
                    'user_id' => $assignment->user_id,
                    'role_id' => $assignment->role_id,
                    'shift_date' => $assignment->shift_date->format('Y-m-d'),
                    'start_time' => $assignment->start_time,
                    'end_time' => $assignment->end_time,
                    'notes' => $assignment->notes,
                ];
            })->toArray();
    }

    /**
     * Get optimization parameters based on strategy
     */
    private function getOptimizationParameters(string $strategy, array $customParams = []): array
    {
        $defaults = [
            'fairness' => [
                'fairness_weight' => 0.5,
                'workload_weight' => 0.2,
                'preference_weight' => 0.2,
                'coverage_weight' => 0.1,
                'minimize_consecutive' => true,
                'balance_weekends' => true,
                'enforce_max_shifts' => true,
            ],
            'workload' => [
                'fairness_weight' => 0.2,
                'workload_weight' => 0.5,
                'preference_weight' => 0.2,
                'coverage_weight' => 0.1,
                'target_hours_per_provider' => null, // Calculate from group
                'allow_overtime' => false,
                'balance_shift_types' => true,
            ],
            'preferences' => [
                'fairness_weight' => 0.1,
                'workload_weight' => 0.2,
                'preference_weight' => 0.6,
                'coverage_weight' => 0.1,
                'honor_preferred_days' => true,
                'avoid_disliked_days' => true,
                'respect_shift_preferences' => true,
            ],
            'blended' => [
                'fairness_weight' => 0.3,
                'workload_weight' => 0.3,
                'preference_weight' => 0.3,
                'coverage_weight' => 0.1,
                'adaptive_weights' => true,
                'learning_enabled' => true,
            ],
        ];

        return array_merge($defaults[$strategy] ?? $defaults['blended'], $customParams);
    }

    /**
     * Generate schedule data using AI and optimization algorithms
     */
    private function generateScheduleData(Group $group, array $context, array $params, ?string $prompt): array
    {
        // Use AI to understand natural language requirements
        $aiConstraints = null;
        if ($prompt) {
            $aiConstraints = $this->openAiService->parseSchedulingRequirements($prompt, $context);
        }

        // Apply the selected optimization algorithm
        switch ($params['optimization_strategy'] ?? 'blended') {
            case 'fairness':
                return $this->generateFairnessOptimizedSchedule($context, $params, $aiConstraints);
            case 'workload':
                return $this->generateWorkloadOptimizedSchedule($context, $params, $aiConstraints);
            case 'preferences':
                return $this->generatePreferenceOptimizedSchedule($context, $params, $aiConstraints);
            case 'blended':
            default:
                return $this->generateBlendedOptimizedSchedule($context, $params, $aiConstraints);
        }
    }

    /**
     * Generate a fairness-optimized schedule
     */
    private function generateFairnessOptimizedSchedule(array $context, array $params, ?array $aiConstraints): array
    {
        // Implementation for fairness-first scheduling with preference weighting
        // This distributes shifts evenly while respecting user preferences
        return $this->distributeShiftsFairly($context, $params, $aiConstraints);
    }

    /**
     * Generate a workload-optimized schedule
     */
    private function generateWorkloadOptimizedSchedule(array $context, array $params, ?array $aiConstraints): array
    {
        // Implementation for workload optimization
        // This would consider total hours, complexity, and provider capacity
        return $this->optimizeForWorkload($context, $params, $aiConstraints);
    }

    /**
     * Generate a preference-optimized schedule
     */
    private function generatePreferenceOptimizedSchedule(array $context, array $params, ?array $aiConstraints): array
    {
        // Implementation for preference-first scheduling
        // This would prioritize individual provider preferences
        return $this->optimizeForPreferences($context, $params, $aiConstraints);
    }

    /**
     * Generate a blended optimization schedule
     */
    private function generateBlendedOptimizedSchedule(array $context, array $params, ?array $aiConstraints): array
    {
        // Implementation for balanced optimization
        // This would use weighted scoring across all factors
        return $this->optimizeBlended($context, $params, $aiConstraints);
    }

    // Placeholder implementations - these would contain the actual scheduling algorithms
    private function optimizeForWorkload(array $context, array $params, ?array $aiConstraints): array
    {
        return ['algorithm' => 'workload', 'shifts' => [], 'metadata' => []];
    }

    private function optimizeForPreferences(array $context, array $params, ?array $aiConstraints): array
    {
        return ['algorithm' => 'preferences', 'shifts' => [], 'metadata' => []];
    }

    private function optimizeBlended(array $context, array $params, ?array $aiConstraints): array
    {
        return ['algorithm' => 'blended', 'shifts' => [], 'metadata' => []];
    }

    /**
     * Calculate comprehensive scores for a schedule
     */
    private function calculateScheduleScores(array $scheduleData, array $context, array $params): array
    {
        $assignments = $scheduleData['shifts'] ?? [];
        $metadata = $scheduleData['metadata'] ?? [];
        $providerStats = $scheduleData['provider_stats'] ?? [];
        
        // Calculate individual score components
        $fairnessScore = $metadata['fairness_score'] ?? 50;
        $coverageScore = $metadata['coverage_percentage'] ?? 0;
        $workloadScore = $this->calculateWorkloadScore($providerStats);
        $preferencesScore = $this->calculatePreferencesSatisfactionScore($assignments, $context);
        $constraintsScore = $this->calculateConstraintsScore($scheduleData, $context);
        
        // Calculate overall score as weighted average
        $overallScore = (
            $fairnessScore * 0.25 +
            $coverageScore * 0.3 +
            $workloadScore * 0.2 +
            $preferencesScore * 0.15 +
            $constraintsScore * 0.1
        );
        
        return [
            'overall' => round($overallScore, 1),
            'fairness' => round($fairnessScore, 1),
            'preferences' => round($preferencesScore, 1),
            'workload' => round($workloadScore, 1),
            'coverage' => round($coverageScore, 1),
            'constraints' => round($constraintsScore, 1),
            'detailed' => [
                'shift_distribution_variance' => $metadata['hours_distribution_variance'] ?? 0,
                'preference_satisfaction_rate' => $preferencesScore / 100,
                'coverage_completeness' => $coverageScore / 100,
                'constraint_violations' => $this->countConstraintViolations($scheduleData, $context),
                'total_assignments' => count($assignments),
                'providers_utilized' => $metadata['providers_used'] ?? 0,
                'weekend_coverage' => $metadata['weekend_shifts'] ?? 0,
                'night_coverage' => $metadata['night_shifts'] ?? 0,
            ],
        ];
    }

    /**
     * Calculate workload balance score
     */
    private function calculateWorkloadScore(array $providerStats): float
    {
        if (empty($providerStats)) {
            return 0;
        }
        
        $hoursDistribution = array_column($providerStats, 'total_hours');
        $variance = $this->calculateVariance($hoursDistribution);
        $maxHours = max($hoursDistribution);
        
        if ($maxHours == 0) {
            return 100;
        }
        
        // Lower variance = better workload balance
        $normalizedVariance = $variance / ($maxHours * $maxHours);
        return max(0, 100 - ($normalizedVariance * 100));
    }

    /**
     * Calculate preferences satisfaction score
     */
    private function calculatePreferencesSatisfactionScore(array $assignments, array $context): float
    {
        if (empty($assignments)) {
            return 0;
        }
        
        $preferences = $context['user_preferences'] ?? [];
        if (empty($preferences)) {
            return 50; // Neutral if no preferences
        }
        
        $totalSatisfactionScore = 0;
        $scoredAssignments = 0;
        
        foreach ($assignments as $assignment) {
            $providerId = $assignment['provider_id'];
            $providerPrefs = collect($preferences)->firstWhere('user_id', $providerId);
            
            if ($providerPrefs) {
                $slotData = [
                    'date' => $assignment['date'],
                    'shift_type' => $assignment['shift_type'],
                    'is_weekend' => $assignment['is_weekend'],
                ];
                
                $provider = collect($context['providers'])->firstWhere('id', $providerId);
                $satisfactionScore = $this->calculatePreferenceScore($provider, $slotData, $preferences);
                
                $totalSatisfactionScore += $satisfactionScore;
                $scoredAssignments++;
            }
        }
        
        return $scoredAssignments > 0 ? $totalSatisfactionScore / $scoredAssignments : 50;
    }

    /**
     * Calculate constraints compliance score
     */
    private function calculateConstraintsScore(array $scheduleData, array $context): float
    {
        $violations = $this->countConstraintViolations($scheduleData, $context);
        $totalAssignments = count($scheduleData['shifts'] ?? []);
        
        if ($totalAssignments == 0) {
            return 100;
        }
        
        // Penalty based on violation rate
        $violationRate = $violations / $totalAssignments;
        return max(0, 100 - ($violationRate * 100));
    }

    /**
     * Count constraint violations in the schedule
     */
    private function countConstraintViolations(array $scheduleData, array $context): int
    {
        $violations = 0;
        $assignments = $scheduleData['shifts'] ?? [];
        $providerStats = $scheduleData['provider_stats'] ?? [];
        
        foreach ($assignments as $assignment) {
            $providerId = $assignment['provider_id'];
            $stats = $providerStats[$providerId] ?? [];
            
            // Check for excessive consecutive days
            if (($stats['consecutive_days'] ?? 0) > 5) {
                $violations++;
            }
            
            // Check for excessive hours (if daily limit exists)
            if ($assignment['duration_hours'] > 12) {
                $violations++;
            }
            
            // Add other constraint checks as needed
        }
        
        return $violations;
    }

    /**
     * Detect scheduling conflicts
     */
    private function detectConflicts(array $scheduleData, array $context): array
    {
        // Implementation would check for various types of conflicts
        return []; // No conflicts found
    }

    // Utility methods
    private function checkExistingSchedules(Group $group, Carbon $startDate, Carbon $endDate): array
    {
        return Assignment::where('group_id', $group->id)
            ->whereBetween('shift_date', [$startDate, $endDate])
            ->pluck('shift_date')
            ->unique()
            ->values()
            ->toArray();
    }

    private function countWeekends(Carbon $startDate, Carbon $endDate): int
    {
        $count = 0;
        $current = $startDate->copy();
        
        while ($current <= $endDate) {
            if ($current->isWeekend()) {
                $count++;
            }
            $current->addDay();
        }
        
        return $count;
    }

    private function generateScheduleName(string $strategy, Carbon $startDate, Carbon $endDate): string
    {
        $strategyName = ucfirst($strategy);
        $dateRange = $startDate->format('M j') . ' - ' . $endDate->format('M j, Y');
        return "{$strategyName} Schedule: {$dateRange}";
    }

    private function generateScheduleDescription(string $strategy, ?string $prompt): string
    {
        $base = "AI-generated schedule optimized for {$strategy}.";
        if ($prompt) {
            $base .= " Based on request: \"{$prompt}\"";
        }
        return $base;
    }

    private function formatShiftAssignments(array $scheduleData): array
    {
        // Format the schedule data for easy consumption by the frontend
        return $scheduleData['shifts'] ?? [];
    }

    private function generateWarnings(array $scheduleData, array $context, array $conflicts): array
    {
        $warnings = [];
        
        if (!empty($conflicts)) {
            $warnings[] = 'Schedule contains conflicts that need resolution.';
        }
        
        // Add other warning conditions
        
        return $warnings;
    }

    private function getPairingRules(Group $group): array
    {
        // Get pairing rules for the group
        return [];
    }

    private function getShiftPatterns(Group $group): array
    {
        // Get common shift patterns for the group
        return [];
    }

    /**
     * Core algorithm: Distribute shifts fairly while weighting user preferences
     */
    private function distributeShiftsFairly(array $context, array $params, ?array $aiConstraints): array
    {
        $startDate = Carbon::parse($context['start_date']);
        $endDate = Carbon::parse($context['end_date']);
        $providers = $context['providers'];
        $roles = $context['roles'];
        $preferences = $context['user_preferences'] ?? [];
        $timeOffs = $context['time_offs'] ?? [];
        
        // Generate time slots
        $timeSlots = $this->generateTimeSlots($startDate, $endDate, $params);
        
        // Initialize provider tracking
        $providerStats = $this->initializeProviderStats($providers);
        
        // Create assignment tracker
        $assignments = [];
        $unassignedSlots = [];
        
        // Main scheduling loop
        foreach ($timeSlots as $slot) {
            $assignment = $this->assignSlotWithFairnessAndPreferences(
                $slot,
                $providers,
                $roles,
                $preferences,
                $timeOffs,
                $providerStats,
                $params
            );
            
            if ($assignment) {
                $assignments[] = $assignment;
                $this->updateProviderStats($providerStats, $assignment);
            } else {
                $unassignedSlots[] = $slot;
            }
        }
        
        // Generate metadata
        $metadata = $this->generateScheduleMetadata($assignments, $providerStats, $timeSlots, $unassignedSlots);
        
        return [
            'algorithm' => 'fairness_with_preferences',
            'shifts' => $assignments,
            'metadata' => $metadata,
            'unassigned_slots' => $unassignedSlots,
            'provider_stats' => $providerStats
        ];
    }

    /**
     * Generate time slots for the scheduling period
     */
    private function generateTimeSlots(Carbon $startDate, Carbon $endDate, array $params): array
    {
        $slots = [];
        $current = $startDate->copy();
        
        // Default shift patterns - can be enhanced based on group configuration
        $defaultShifts = [
            'day' => ['start' => '07:00', 'end' => '19:00'],
            'night' => ['start' => '19:00', 'end' => '07:00'], // Next day
            'weekend_day' => ['start' => '08:00', 'end' => '20:00'],
            'weekend_night' => ['start' => '20:00', 'end' => '08:00'],
        ];
        
        while ($current <= $endDate) {
            $isWeekend = $current->isWeekend();
            
            // Skip weekends if not included
            if ($isWeekend && !($params['include_weekends'] ?? true)) {
                $current->addDay();
                continue;
            }
            
            // Determine shift patterns for this day
            $shifts = $isWeekend 
                ? ['weekend_day', 'weekend_night'] 
                : ['day', 'night'];
            
            foreach ($shifts as $shiftType) {
                $shiftConfig = $defaultShifts[$shiftType];
                
                $slotStart = $current->copy()->setTimeFromTimeString($shiftConfig['start']);
                $slotEnd = $shiftType === 'night' || $shiftType === 'weekend_night'
                    ? $current->copy()->addDay()->setTimeFromTimeString($shiftConfig['end'])
                    : $current->copy()->setTimeFromTimeString($shiftConfig['end']);
                
                // Calculate duration properly for overnight shifts
                $durationHours = $slotStart->diffInHours($slotEnd);
                if ($durationHours <= 0) {
                    $durationHours = 24 + $durationHours; // Fix for overnight shifts
                }
                
                $slots[] = [
                    'id' => uniqid('slot_'),
                    'date' => $current->format('Y-m-d'),
                    'start_time' => $slotStart,
                    'end_time' => $slotEnd,
                    'shift_type' => $shiftType,
                    'is_weekend' => $isWeekend,
                    'duration_hours' => $durationHours,
                ];
            }
            
            $current->addDay();
        }
        
        return $slots;
    }

    /**
     * Initialize tracking statistics for all providers
     */
    private function initializeProviderStats(array $providers): array
    {
        $stats = [];
        
        foreach ($providers as $provider) {
            $stats[$provider['id']] = [
                'total_hours' => 0,
                'shift_count' => 0,
                'weekend_shifts' => 0,
                'night_shifts' => 0,
                'consecutive_days' => 0,
                'last_assigned_date' => null,
                'preference_satisfaction_score' => 0,
                'preference_violations' => 0,
            ];
        }
        
        return $stats;
    }

    /**
     * Assign a slot with fairness and preference weighting
     */
    private function assignSlotWithFairnessAndPreferences(
        array $slot,
        array $providers,
        array $roles,
        array $preferences,
        array $timeOffs,
        array $providerStats,
        array $params
    ): ?array {
        // Get available providers for this slot
        $availableProviders = $this->getAvailableProviders($slot, $providers, $timeOffs);
        
        if (empty($availableProviders)) {
            return null;
        }
        
        // Score each provider for this slot
        $providerScores = [];
        foreach ($availableProviders as $provider) {
            $score = $this->calculateProviderSlotScore(
                $provider,
                $slot,
                $preferences,
                $providerStats,
                $params
            );
            $providerScores[$provider['id']] = $score;
        }
        
        // Select provider with highest score (fairness + preferences)
        $selectedProviderId = $this->selectProviderByScore($providerScores);
        $selectedProvider = collect($availableProviders)->firstWhere('id', $selectedProviderId);
        
        if (!$selectedProvider) {
            return null;
        }
        
        // Determine role for this assignment
        $roleId = $this->selectRoleForSlot($slot, $roles, $selectedProvider, $preferences);
        
        return [
            'id' => uniqid('assignment_'),
            'provider_id' => $selectedProvider['id'],
            'provider_name' => $selectedProvider['name'],
            'role_id' => $roleId,
            'date' => $slot['date'],
            'start_time' => $slot['start_time']->format('H:i:s'),
            'end_time' => $slot['end_time']->format('H:i:s'),
            'shift_type' => $slot['shift_type'],
            'duration_hours' => $slot['duration_hours'],
            'is_weekend' => $slot['is_weekend'],
            'assignment_score' => $providerScores[$selectedProviderId],
            'source' => 'ai_generated',
        ];
    }

    /**
     * Get providers available for a specific slot
     */
    private function getAvailableProviders(array $slot, array $providers, array $timeOffs): array
    {
        $available = [];
        
        foreach ($providers as $provider) {
            // Check if provider has time off during this slot
            $hasTimeOff = $this->providerHasTimeOff($provider['id'], $slot, $timeOffs);
            
            if (!$hasTimeOff) {
                $available[] = $provider;
            }
        }
        
        return $available;
    }

    /**
     * Check if provider has time off during a slot
     */
    private function providerHasTimeOff(int $providerId, array $slot, array $timeOffs): bool
    {
        foreach ($timeOffs as $timeOff) {
            if ($timeOff['provider_id'] !== $providerId) {
                continue;
            }
            
            $timeOffStart = Carbon::parse($timeOff['start_at']);
            $timeOffEnd = Carbon::parse($timeOff['end_at']);
            $slotStart = $slot['start_time'];
            $slotEnd = $slot['end_time'];
            
            // Check for overlap
            if ($slotStart < $timeOffEnd && $slotEnd > $timeOffStart) {
                return true;
            }
        }
        
        return false;
    }

    /**
     * Calculate a composite score for assigning a provider to a slot
     * Combines fairness (workload distribution) with preference satisfaction
     */
    private function calculateProviderSlotScore(
        array $provider,
        array $slot,
        array $preferences,
        array $providerStats,
        array $params
    ): float {
        $providerId = $provider['id'];
        $stats = $providerStats[$providerId];
        
        // Fairness component (0-100): Lower workload = higher score
        $fairnessScore = $this->calculateFairnessScore($stats, $providerStats);
        
        // Preference component (0-100): Matches user preferences
        $preferenceScore = $this->calculatePreferenceScore($provider, $slot, $preferences);
        
        // Consecutive days penalty
        $consecutivePenalty = $this->calculateConsecutivePenalty($stats, $slot);
        
        // Weekend/night shift balancing
        $shiftTypeBonus = $this->calculateShiftTypeBonus($stats, $slot, $providerStats);
        
        // Weighted combination
        $fairnessWeight = $params['fairness_weight'] ?? 0.6;
        $preferenceWeight = $params['preference_weight'] ?? 0.4;
        
        $compositeScore = (
            ($fairnessScore * $fairnessWeight) +
            ($preferenceScore * $preferenceWeight) +
            $shiftTypeBonus
        ) - $consecutivePenalty;
        
        return max(0, min(100, $compositeScore));
    }

    /**
     * Calculate fairness score based on current workload distribution
     */
    private function calculateFairnessScore(array $providerStats, array $allProviderStats): float
    {
        $currentHours = $providerStats['total_hours'];
        $allHours = array_column($allProviderStats, 'total_hours');
        
        if (empty($allHours)) {
            return 50; // Neutral score
        }
        
        $avgHours = array_sum($allHours) / count($allHours);
        $maxHours = max($allHours);
        
        if ($maxHours == 0) {
            return 100; // Everyone starts equal
        }
        
        // Higher score for providers with fewer hours
        $fairnessScore = 100 - (($currentHours / ($maxHours + 1)) * 100);
        
        return max(0, min(100, $fairnessScore));
    }

    /**
     * Calculate preference satisfaction score
     */
    private function calculatePreferenceScore(array $provider, array $slot, array $preferences): float
    {
        $providerId = $provider['id'];
        $providerPrefs = collect($preferences)->where('user_id', $providerId)->first();
        
        if (!$providerPrefs || empty($providerPrefs['preferences'])) {
            return 50; // Neutral score if no preferences
        }
        
        $prefs = $providerPrefs['preferences'];
        $score = 50; // Base score
        
        // Day of week preferences
        $dayOfWeek = Carbon::parse($slot['date'])->dayOfWeek;
        $preferredDays = $prefs['preferred_days'] ?? [];
        $avoidedDays = $prefs['avoided_days'] ?? [];
        
        if (in_array($dayOfWeek, $preferredDays)) {
            $score += 25;
        } elseif (in_array($dayOfWeek, $avoidedDays)) {
            $score -= 25;
        }
        
        // Shift type preferences
        $shiftType = $slot['shift_type'];
        $preferredShifts = $prefs['preferred_shift_types'] ?? [];
        $avoidedShifts = $prefs['avoided_shift_types'] ?? [];
        
        if (in_array($shiftType, $preferredShifts)) {
            $score += 25;
        } elseif (in_array($shiftType, $avoidedShifts)) {
            $score -= 25;
        }
        
        // Weekend preferences
        if ($slot['is_weekend']) {
            $weekendPref = $prefs['weekend_preference'] ?? 'neutral';
            if ($weekendPref === 'prefer') {
                $score += 15;
            } elseif ($weekendPref === 'avoid') {
                $score -= 15;
            }
        }
        
        return max(0, min(100, $score));
    }

    /**
     * Calculate penalty for consecutive days
     */
    private function calculateConsecutivePenalty(array $stats, array $slot): float
    {
        $lastDate = $stats['last_assigned_date'];
        if (!$lastDate) {
            return 0; // No penalty for first assignment
        }
        
        $slotDate = Carbon::parse($slot['date']);
        $lastAssignedDate = Carbon::parse($lastDate);
        
        $daysDifference = $lastAssignedDate->diffInDays($slotDate);
        
        // Penalty increases with consecutive days
        if ($daysDifference <= 1) {
            return min(20, $stats['consecutive_days'] * 5); // Up to 20 point penalty
        }
        
        return 0;
    }

    /**
     * Calculate bonus for balancing shift types
     */
    private function calculateShiftTypeBonus(array $stats, array $slot, array $allProviderStats): float
    {
        // Bonus for taking less popular shifts
        if ($slot['shift_type'] === 'night' || $slot['shift_type'] === 'weekend_night') {
            $nightShifts = $stats['night_shifts'];
            $avgNightShifts = array_sum(array_column($allProviderStats, 'night_shifts')) / count($allProviderStats);
            
            if ($nightShifts < $avgNightShifts) {
                return 10; // Bonus for helping with night coverage
            }
        }
        
        if ($slot['is_weekend']) {
            $weekendShifts = $stats['weekend_shifts'];
            $avgWeekendShifts = array_sum(array_column($allProviderStats, 'weekend_shifts')) / count($allProviderStats);
            
            if ($weekendShifts < $avgWeekendShifts) {
                return 10; // Bonus for helping with weekend coverage
            }
        }
        
        return 0;
    }

    /**
     * Select provider with highest score
     */
    private function selectProviderByScore(array $providerScores): int
    {
        if (empty($providerScores)) {
            return 0;
        }
        
        // Return provider ID with highest score
        return array_keys($providerScores, max($providerScores))[0];
    }

    /**
     * Select appropriate role for a slot assignment
     */
    private function selectRoleForSlot(array $slot, array $roles, array $provider, array $preferences): int
    {
        // Simple implementation - select first available role
        // This can be enhanced with role-specific preferences and requirements
        return !empty($roles) ? $roles[0]['id'] : 1;
    }

    /**
     * Update provider statistics after assignment
     */
    private function updateProviderStats(array &$providerStats, array $assignment): void
    {
        $providerId = $assignment['provider_id'];
        $stats = &$providerStats[$providerId];
        
        $stats['total_hours'] += $assignment['duration_hours'];
        $stats['shift_count']++;
        
        if ($assignment['is_weekend']) {
            $stats['weekend_shifts']++;
        }
        
        if (str_contains($assignment['shift_type'], 'night')) {
            $stats['night_shifts']++;
        }
        
        // Update consecutive days tracking
        $assignmentDate = $assignment['date'];
        $lastDate = $stats['last_assigned_date'];
        
        if ($lastDate && Carbon::parse($lastDate)->addDay()->format('Y-m-d') === $assignmentDate) {
            $stats['consecutive_days']++;
        } else {
            $stats['consecutive_days'] = 1;
        }
        
        $stats['last_assigned_date'] = $assignmentDate;
    }

    /**
     * Generate comprehensive metadata about the schedule
     */
    private function generateScheduleMetadata(array $assignments, array $providerStats, array $timeSlots, array $unassignedSlots): array
    {
        $totalSlots = count($timeSlots);
        $assignedSlots = count($assignments);
        $coveragePercentage = $totalSlots > 0 ? ($assignedSlots / $totalSlots) * 100 : 0;
        
        $totalHours = array_sum(array_column($assignments, 'duration_hours'));
        $providerCount = count(array_filter($providerStats, fn($stats) => $stats['shift_count'] > 0));
        
        $hoursDistribution = array_column($providerStats, 'total_hours');
        $avgHours = $providerCount > 0 ? array_sum($hoursDistribution) / $providerCount : 0;
        $hoursVariance = $providerCount > 0 ? $this->calculateVariance($hoursDistribution) : 0;
        
        return [
            'total_slots' => $totalSlots,
            'assigned_slots' => $assignedSlots,
            'unassigned_slots' => count($unassignedSlots),
            'coverage_percentage' => round($coveragePercentage, 2),
            'total_hours' => $totalHours,
            'average_hours_per_provider' => round($avgHours, 2),
            'hours_distribution_variance' => round($hoursVariance, 2),
            'providers_used' => $providerCount,
            'weekend_shifts' => count(array_filter($assignments, fn($a) => $a['is_weekend'])),
            'night_shifts' => count(array_filter($assignments, fn($a) => str_contains($a['shift_type'], 'night'))),
            'fairness_score' => $this->calculateOverallFairnessScore($hoursDistribution),
        ];
    }

    /**
     * Calculate variance for fairness assessment
     */
    private function calculateVariance(array $values): float
    {
        if (count($values) <= 1) {
            return 0;
        }
        
        $mean = array_sum($values) / count($values);
        $squaredDiffs = array_map(fn($value) => pow($value - $mean, 2), $values);
        
        return array_sum($squaredDiffs) / count($squaredDiffs);
    }

    /**
     * Calculate overall fairness score based on hour distribution
     */
    private function calculateOverallFairnessScore(array $hoursDistribution): float
    {
        if (empty($hoursDistribution)) {
            return 100;
        }
        
        $variance = $this->calculateVariance($hoursDistribution);
        $maxHours = max($hoursDistribution);
        
        if ($maxHours == 0) {
            return 100;
        }
        
        // Lower variance = higher fairness score
        $normalizedVariance = $variance / ($maxHours * $maxHours);
        $fairnessScore = 100 - min(100, $normalizedVariance * 100);
        
        return round($fairnessScore, 2);
    }
}
