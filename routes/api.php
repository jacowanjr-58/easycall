<?php

use App\Http\Controllers\Api\{
    AuthController, 
    GroupController, 
    SimpleScheduleController
};
use Illuminate\Support\Facades\Route;

// Test route
Route::post('/test', function(\Illuminate\Http\Request $request) {
    return response()->json(['received' => $request->all()]);
});

// Authentication routes (no auth required)
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);

// Authentication routes (auth required)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/user', [AuthController::class, 'user']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/auth/refresh', [AuthController::class, 'refresh']);
});

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    // Groups
    Route::apiResource('groups', GroupController::class);
    Route::get('groups/{group}/members', [GroupController::class, 'getMembers']);
    Route::post('groups/{group}/invite', [GroupController::class, 'inviteUser']);
    Route::patch('groups/{group}/members/{user}/role', [GroupController::class, 'updateUserRole']);
    Route::delete('groups/{group}/members/{user}', [GroupController::class, 'removeUser']);

    // Simple Schedule Management
    Route::get('groups/{group}/schedules', [SimpleScheduleController::class, 'index']);
    Route::post('groups/{group}/schedules', [SimpleScheduleController::class, 'store']);
    Route::get('groups/{group}/schedules/{schedule}', [SimpleScheduleController::class, 'show']);
    Route::put('groups/{group}/schedules/{schedule}', [SimpleScheduleController::class, 'update']);
    Route::delete('groups/{group}/schedules/{schedule}', [SimpleScheduleController::class, 'destroy']);
    
    // Assignment Management (within schedules)
    Route::post('groups/{group}/schedules/{schedule}/assignments', [SimpleScheduleController::class, 'createAssignment']);
    Route::delete('groups/{group}/schedules/{schedule}/assignments/{assignment}', [SimpleScheduleController::class, 'deleteAssignment']);
});
