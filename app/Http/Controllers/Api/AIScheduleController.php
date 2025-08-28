<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Models\AiGeneratedSchedule;
use App\Services\ScheduleAIService;
use App\Data\Resources\AiScheduleResourceData;
use App\Data\Forms\AiScheduleGenerationFormData;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Carbon\Carbon;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Collection;

class AIScheduleController extends Controller
{
    private ScheduleAIService $aiService;

    public function __construct(ScheduleAIService $aiService)
    {
        $this->aiService = $aiService;
    }

    /**
     * List AI-generated schedules for a group
     */
    public function index(Request $request, Group $group): JsonResponse
    {
        $query = AiGeneratedSchedule::where('group_id', $group->id)
            ->with(['creator'])
            ->orderBy('created_at', 'desc');

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Filter by strategy
        if ($request->has('strategy')) {
            $query->byStrategy($request->strategy);
        }

        $schedules = $query->paginate($request->per_page ?? 15);

        return response()->json([
            'data' => $schedules->getCollection()->map(fn($schedule) => 
                AiScheduleResourceData::fromModel($schedule)
            ),
            'meta' => [
                'current_page' => $schedules->currentPage(),
                'last_page' => $schedules->lastPage(),
                'per_page' => $schedules->perPage(),
                'total' => $schedules->total(),
            ]
        ]);
    }

    /**
     * Generate new AI-optimized schedules
     */
    public function generate(AiScheduleGenerationFormData $formData, Group $group): JsonResponse
    {
        try {
            $startDate = Carbon::parse($formData->start_date);
            $endDate = Carbon::parse($formData->end_date);

            // Validate date range
            if ($startDate->gte($endDate)) {
                throw ValidationException::withMessages([
                    'end_date' => 'End date must be after start date.'
                ]);
            }

            // Generate multiple optimized schedules
            $strategies = $formData->strategies ?? ['fairness', 'workload', 'preferences', 'blended'];
            
            $schedules = $this->aiService->generateOptimizedSchedules(
                $group,
                request()->user(),
                $startDate,
                $endDate,
                $strategies,
                $formData->natural_language_prompt,
                $formData->optimization_parameters ?? []
            );

            return response()->json([
                'message' => 'AI schedules generated successfully',
                'data' => $schedules->map(fn($schedule) => AiScheduleResourceData::fromModel($schedule)),
                'meta' => [
                    'generated_count' => $schedules->count(),
                    'strategies_used' => $strategies,
                ]
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to generate AI schedules',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Show a specific AI-generated schedule
     */
    public function show(Group $group, AiGeneratedSchedule $aiSchedule): JsonResponse
    {
        if ($aiSchedule->group_id !== $group->id) {
            return response()->json(['message' => 'Schedule not found'], 404);
        }

        return response()->json([
            'data' => AiScheduleResourceData::fromModel($aiSchedule->load(['creator', 'group']))
        ]);
    }
}
