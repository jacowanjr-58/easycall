<?php

use App\Http\Controllers\Api\{
    ScheduleController, 
    RuleController, 
    ProviderController, 
    AuthController, 
    GroupController, 
    UserPreferenceController,
    GroupRoleController,
    AdminPreferenceController,
    PairingController,
    InvitationController
};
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

    // User Preferences
    Route::get('groups/{group}/preferences', [UserPreferenceController::class, 'index']);
    Route::post('groups/{group}/preferences', [UserPreferenceController::class, 'store']);
    Route::delete('groups/{group}/preferences/roles/{role}', [UserPreferenceController::class, 'destroy']);
    Route::get('groups/{group}/roles', [UserPreferenceController::class, 'getRoles']);

    // Group Role Management (Admin only)
    Route::get('groups/{group}/manage-roles', [GroupRoleController::class, 'index']);
    Route::post('groups/{group}/manage-roles', [GroupRoleController::class, 'store']);
    Route::put('groups/{group}/manage-roles/{role}', [GroupRoleController::class, 'update']);
    Route::delete('groups/{group}/manage-roles/{role}', [GroupRoleController::class, 'destroy']);
    Route::get('groups/{group}/manage-roles/{role}/statistics', [GroupRoleController::class, 'statistics']);

    // Admin Preference Management (Admin only)
    Route::get('groups/{group}/admin/preferences', [AdminPreferenceController::class, 'index']);
    Route::put('groups/{group}/admin/users/{user}/preferences', [AdminPreferenceController::class, 'updateUserPreferences']);
    Route::put('groups/{group}/admin/users/{user}/settings', [AdminPreferenceController::class, 'updateUserGroupSettings']);
    Route::delete('groups/{group}/admin/users/{user}/roles/{role}/preferences', [AdminPreferenceController::class, 'deleteUserPreferences']);
    Route::post('groups/{group}/admin/users/{user}/copy-preferences', [AdminPreferenceController::class, 'copyPreferences']);

    // APP-MD Pairing System
    Route::get('groups/{group}/pairing/rules', [PairingController::class, 'getRules']);
    Route::post('groups/{group}/pairing/rules', [PairingController::class, 'storeRule']);
    Route::delete('groups/{group}/pairing/rules/{rule}', [PairingController::class, 'deleteRule']);
    Route::get('groups/{group}/pairing/statistics', [PairingController::class, 'getStatistics']);
    Route::get('groups/{group}/roles/{role}/pairing-preferences', [PairingController::class, 'getUserPreferences']);
    Route::post('groups/{group}/roles/{role}/pairing-preferences', [PairingController::class, 'saveUserPreferences']);

    // User Invitation Management
    Route::get('invitations', [InvitationController::class, 'index']);
    Route::post('invitations', [InvitationController::class, 'store']);
    Route::post('invitations/{invitation}/resend', [InvitationController::class, 'resend']);
    Route::delete('invitations/{invitation}', [InvitationController::class, 'destroy']);

// For development - remove authentication temporarily
Route::get('/groups/{group}/schedule', [ScheduleController::class, 'index']);
Route::post('/groups/{group}/schedule', [ScheduleController::class, 'store']);
Route::post('/groups/{group}/schedule/autofill', [ScheduleController::class, 'autofill']);
Route::delete('/assignments/{assignment}', [ScheduleController::class, 'destroy']);
Route::get('/groups/{group}/rules', [RuleController::class, 'show']);
Route::put('/groups/{group}/rules', [RuleController::class, 'update']);
Route::get('/groups/{group}/providers', [ProviderController::class, 'index']);

});

// Public routes for invitation acceptance (no auth required)
Route::get('invitations/{token}', [InvitationController::class, 'show']);
Route::post('invitations/{token}/accept', [InvitationController::class, 'accept']);
