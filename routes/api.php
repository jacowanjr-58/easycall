<?php

use App\Http\Controllers\Api\{ScheduleController, RuleController, ProviderController, AuthController, GroupController};
use Illuminate\Support\Facades\Route;

// Test route
Route::post('/test', function(\Illuminate\Http\Request $request) {
    return response()->json(['received' => $request->all()]);
});

// Authentication routes (no auth required)
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    // Groups
    Route::apiResource('groups', GroupController::class);
    Route::get('groups/{group}/members', [GroupController::class, 'getMembers']);
    Route::post('groups/{group}/invite', [GroupController::class, 'inviteUser']);
    Route::patch('groups/{group}/members/{user}/role', [GroupController::class, 'updateUserRole']);
    Route::delete('groups/{group}/members/{user}', [GroupController::class, 'removeUser']);

// For development - remove authentication temporarily
Route::get('/groups/{group}/schedule', [ScheduleController::class, 'index']);
Route::post('/groups/{group}/schedule', [ScheduleController::class, 'store']);
Route::post('/groups/{group}/schedule/autofill', [ScheduleController::class, 'autofill']);
Route::delete('/assignments/{assignment}', [ScheduleController::class, 'destroy']);
Route::get('/groups/{group}/rules', [RuleController::class, 'show']);
Route::put('/groups/{group}/rules', [RuleController::class, 'update']);
Route::get('/groups/{group}/providers', [ProviderController::class, 'index']);

});
