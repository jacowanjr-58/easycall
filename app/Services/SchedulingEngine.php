<?php

namespace App\Services;

use App\Models\{Group, User, Assignment, Role, Vacation, SchedulingRule, UserPreference};
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;

class SchedulingEngine
{
    protected Group $group;
    protected Carbon $startDate;
    protected Carbon $endDate;
    protected Role $role;
    protected array $config;

    public function __construct(Group $group, Carbon $startDate, Carbon $endDate, Role $role, array $config = [])
    {
        $this->group = $group;
        $this->startDate = $startDate;
        $this->endDate = $endDate;
        $this->role = $role;
        $this->config = array_merge([
            'algorithm' => 'hybrid', // round_robin, load_balancing, preference_based, ai_optimized, hybrid
            'respect_vacations' => true,
            'allow_conflicts' => false,
            'ai_enabled' => true,
            'consider_historical_data' => true,
        ], $config);
    }

    /**
     * Generate schedule assignments for the given period
     */
    public function generateSchedule(): array
    {
        $eligibleUsers = $this->getEligibleUsers();
        $existingAssignments = $this->getExistingAssignments();
        $vacations = $this->getVacations();
        $schedulingRules = $this->getSchedulingRules();
        
        $assignments = [];
        $currentDate = $this->startDate->copy();

        while ($currentDate->lte($this->endDate)) {
            // Skip if assignment already exists
            if ($this->hasExistingAssignment($currentDate, $existingAssignments)) {
                $currentDate->addDay();
                continue;
            }

            // Apply scheduling algorithm
            $selectedUser = $this->selectUserForDate($currentDate, $eligibleUsers, $assignments, $vacations, $schedulingRules);
            
            if ($selectedUser) {
                $assignments[] = $this->createAssignment($currentDate, $selectedUser);
            }

            $currentDate->addDay();
        }

        return $assignments;
    }

    /**
     * Select the best user for a given date using hybrid intelligence
     */
    protected function selectUserForDate(Carbon $date, Collection $users, array $assignments, Collection $vacations, Collection $rules): ?User
    {
        $candidates = $this->filterAvailableUsers($users, $date, $vacations);
        
        if ($candidates->isEmpty()) {
            return null;
        }

        // Apply different algorithms based on configuration
        switch ($this->config['algorithm']) {
            case 'round_robin':
                return $this->roundRobinSelection($candidates, $assignments);
                
            case 'load_balancing':
                return $this->loadBalancingSelection($candidates, $assignments);
                
            case 'preference_based':
                return $this->preferenceBasedSelection($candidates, $date, $assignments);
                
            case 'ai_optimized':
                return $this->aiOptimizedSelection($candidates, $date, $assignments, $rules);
                
            case 'hybrid':
            default:
                return $this->hybridSelection($candidates, $date, $assignments, $rules);
        }
    }

    /**
     * Hybrid selection combining multiple strategies
     */
    protected function hybridSelection(Collection $candidates, Carbon $date, array $assignments, Collection $rules): ?User
    {
        // Score each candidate based on multiple factors
        $scores = [];
        
        foreach ($candidates as $user) {
            $score = 0;
            
            // Factor 1: Load balancing (30% weight)
            $recentAssignments = $this->getRecentAssignmentCount($user, $assignments, 30);
            $avgAssignments = count($assignments) / max($candidates->count(), 1);
            $loadScore = max(0, 100 - (($recentAssignments - $avgAssignments) * 10));
            $score += $loadScore * 0.3;
            
            // Factor 2: User preferences (25% weight)
            $preferenceScore = $this->calculatePreferenceScore($user, $date);
            $score += $preferenceScore * 0.25;
            
            // Factor 3: Historical patterns (20% weight)
            $historicalScore = $this->calculateHistoricalScore($user, $date);
            $score += $historicalScore * 0.2;
            
            // Factor 4: Rule compliance (15% weight)
            $ruleScore = $this->calculateRuleScore($user, $date, $rules);
            $score += $ruleScore * 0.15;
            
            // Factor 5: Randomness for fairness (10% weight)
            $score += rand(0, 100) * 0.1;
            
            $scores[$user->id] = $score;
        }
        
        // Select user with highest score
        $bestUserId = array_search(max($scores), $scores);
        
        return $candidates->firstWhere('id', $bestUserId);
    }

    /**
     * Simple round-robin selection
     */
    protected function roundRobinSelection(Collection $candidates, array $assignments): ?User
    {
        $lastAssignment = collect($assignments)->last();
        
        if (!$lastAssignment) {
            return $candidates->first();
        }
        
        $lastUserId = $lastAssignment['user_id'];
        $lastUserIndex = $candidates->search(fn($user) => $user->id === $lastUserId);
        
        $nextIndex = ($lastUserIndex + 1) % $candidates->count();
        return $candidates->values()[$nextIndex];
    }

    /**
     * Load balancing selection
     */
    protected function loadBalancingSelection(Collection $candidates, array $assignments): ?User
    {
        $assignmentCounts = [];
        
        foreach ($candidates as $user) {
            $assignmentCounts[$user->id] = $this->getRecentAssignmentCount($user, $assignments, 90);
        }
        
        $minCount = min($assignmentCounts);
        $leastAssignedUsers = $candidates->filter(fn($user) => $assignmentCounts[$user->id] === $minCount);
        
        return $leastAssignedUsers->random();
    }

    /**
     * Preference-based selection
     */
    protected function preferenceBasedSelection(Collection $candidates, Carbon $date, array $assignments): ?User
    {
        $bestScore = -1;
        $bestUser = null;
        
        foreach ($candidates as $user) {
            $score = $this->calculatePreferenceScore($user, $date);
            
            if ($score > $bestScore) {
                $bestScore = $score;
                $bestUser = $user;
            }
        }
        
        return $bestUser;
    }

    /**
     * AI-optimized selection (placeholder for future AI integration)
     */
    protected function aiOptimizedSelection(Collection $candidates, Carbon $date, array $assignments, Collection $rules): ?User
    {
        // TODO: Integrate with AI service for optimal selection
        // For now, fall back to hybrid approach
        return $this->hybridSelection($candidates, $date, $assignments, $rules);
    }

    // Helper methods...
    
    protected function getEligibleUsers(): Collection
    {
        return $this->group->schedulableUsers()
            ->where('can_be_scheduled', true)
            ->get();
    }
    
    protected function getExistingAssignments(): Collection
    {
        return $this->group->assignments()
            ->where('role_id', $this->role->id)
            ->whereBetween('date', [$this->startDate->format('Y-m-d'), $this->endDate->format('Y-m-d')])
            ->get();
    }
    
    protected function getVacations(): Collection
    {
        return Vacation::whereHas('provider.groups', function($query) {
            $query->where('group_id', $this->group->id);
        })
        ->where(function($query) {
            $query->whereBetween('start_date', [$this->startDate->format('Y-m-d'), $this->endDate->format('Y-m-d')])
                  ->orWhereBetween('end_date', [$this->startDate->format('Y-m-d'), $this->endDate->format('Y-m-d')])
                  ->orWhere(function($subQuery) {
                      $subQuery->where('start_date', '<=', $this->startDate->format('Y-m-d'))
                               ->where('end_date', '>=', $this->endDate->format('Y-m-d'));
                  });
        })->get();
    }
    
    protected function getSchedulingRules(): Collection
    {
        return SchedulingRule::where('group_id', $this->group->id)
            ->where('is_active', true)
            ->orderBy('priority', 'desc')
            ->get();
    }
    
    protected function filterAvailableUsers(Collection $users, Carbon $date, Collection $vacations): Collection
    {
        return $users->filter(function ($user) use ($date, $vacations) {
            // Check if user is on vacation
            $isOnVacation = $vacations->contains(function ($vacation) use ($user, $date) {
                return $vacation->provider_id === $user->id &&
                       $date->between($vacation->start_date, $vacation->end_date);
            });
            
            return !$isOnVacation;
        });
    }
    
    protected function hasExistingAssignment(Carbon $date, Collection $assignments): bool
    {
        return $assignments->contains('date', $date->format('Y-m-d'));
    }
    
    protected function createAssignment(Carbon $date, User $user): array
    {
        return [
            'group_id' => $this->group->id,
            'user_id' => $user->id,
            'role_id' => $this->role->id,
            'date' => $date->format('Y-m-d'),
            'shift_start' => $this->group->default_shift_start,
            'shift_length_hours' => $this->group->default_shift_length_hours,
            'created_by_ai' => true,
        ];
    }
    
    protected function getRecentAssignmentCount(User $user, array $assignments, int $days): int
    {
        $cutoffDate = now()->subDays($days);
        
        return collect($assignments)->filter(function ($assignment) use ($user, $cutoffDate) {
            return $assignment['user_id'] === $user->id &&
                   Carbon::parse($assignment['date'])->gte($cutoffDate);
        })->count();
    }
    
    protected function calculatePreferenceScore(User $user, Carbon $date): float
    {
        $preferences = UserPreference::where('user_id', $user->id)
            ->where('group_id', $this->group->id)
            ->first();
            
        if (!$preferences) {
            return 50; // Neutral score
        }
        
        $score = 50;
        $prefs = $preferences->scheduling_preferences;
        
        // Day of week preference
        if (isset($prefs['preferred_days'])) {
            $dayOfWeek = $date->dayOfWeek;
            if (in_array($dayOfWeek, $prefs['preferred_days'])) {
                $score += 30;
            } elseif (isset($prefs['avoided_days']) && in_array($dayOfWeek, $prefs['avoided_days'])) {
                $score -= 30;
            }
        }
        
        // Workload preference
        if (isset($prefs['workload_preference'])) {
            $workloadModifier = ($prefs['workload_preference'] - 100) / 5;
            $score += $workloadModifier;
        }
        
        return max(0, min(100, $score));
    }
    
    protected function calculateHistoricalScore(User $user, Carbon $date): float
    {
        // TODO: Implement historical pattern analysis
        // Analyze past assignments to predict preferences
        return 50; // Neutral for now
    }
    
    protected function calculateRuleScore(User $user, Carbon $date, Collection $rules): float
    {
        $score = 50;
        
        foreach ($rules as $rule) {
            // TODO: Implement rule evaluation logic
            // Rules could include things like "no more than 2 weekends per month"
        }
        
        return $score;
    }
}
