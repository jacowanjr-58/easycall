<?php

use App\Http\Controllers\Api\{ScheduleController, RuleController, ProviderController};
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function(){
    Route::get('/groups/{group}/schedule', [ScheduleController::class, 'index']);
    Route::post('/groups/{group}/schedule', [ScheduleController::class, 'store']); // bulk upsert
    Route::post('/groups/{group}/schedule/autofill', [ScheduleController::class, 'autofill']);
    Route::delete('/assignments/{assignment}', [ScheduleController::class, 'destroy']);

    Route::get('/groups/{group}/rules', [RuleController::class, 'show']);
    Route::put('/groups/{group}/rules', [RuleController::class, 'update']);

    Route::get('/groups/{group}/providers', [ProviderController::class, 'index']);
});

// For development - remove authentication temporarily
Route::get('/groups/{group}/schedule', [ScheduleController::class, 'index']);
Route::post('/groups/{group}/schedule', [ScheduleController::class, 'store']);
Route::post('/groups/{group}/schedule/autofill', [ScheduleController::class, 'autofill']);
Route::delete('/assignments/{assignment}', [ScheduleController::class, 'destroy']);
Route::get('/groups/{group}/rules', [RuleController::class, 'show']);
Route::put('/groups/{group}/rules', [RuleController::class, 'update']);
Route::get('/groups/{group}/providers', [ProviderController::class, 'index']);
