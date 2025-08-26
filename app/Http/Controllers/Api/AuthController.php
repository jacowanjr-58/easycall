<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Data\Forms\{LoginFormData, RegisterFormData};
use App\Data\Resources\UserResourceData;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Register a new user
     */
    public function register(RegisterFormData $data)
    {
        // Check if user already exists
        if (User::where('email', $data->email)->exists()) {
            throw ValidationException::withMessages([
                'email' => ['The email has already been taken.'],
            ]);
        }

        $user = User::create([
            'name' => $data->name,
            'email' => $data->email,
            'password' => Hash::make($data->password),
        ]);

        // Create token for the user
        $token = $user->createToken('api-token')->plainTextToken;

        return response()->json([
            'user' => UserResourceData::from($user->load('groups')),
            'token' => $token,
            'message' => 'Registration successful'
        ], 201);
    }

    /**
     * Login user
     */
    public function login(Request $request)
    {
        // Step 3: Test full login flow
        $email = $request->email;
        $password = $request->password;
        
        if (!Auth::attempt(['email' => $email, 'password' => $password], $request->remember ?? false)) {
            return response()->json([
                'message' => 'Authentication failed',
                'errors' => ['email' => ['The provided credentials are incorrect.']]
            ], 422);
        }

        try {
            $user = Auth::user();
            $token = $user->createToken('api-token')->plainTextToken;

            // Load user with groups relationship
            $userWithGroups = $user->load('groups');

            return response()->json([
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'created_at' => $user->created_at->toISOString(),
                    'groups' => $userWithGroups->groups->map(function ($group) {
                        return [
                            'id' => $group->id,
                            'name' => $group->name,
                            'role' => $group->pivot->role,
                            'can_be_scheduled' => $group->pivot->can_be_scheduled,
                        ];
                    })
                ],
                'token' => $token,
                'message' => 'Login successful'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Token creation failed',
                'error' => $e->getMessage()
            ], 500);
        }

        $user = Auth::user();
        $token = $user->createToken('api-token')->plainTextToken;

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'created_at' => $user->created_at,
            ],
            'token' => $token,
            'message' => 'Login successful'
        ]);
    }

    /**
     * Logout user
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully'
        ]);
    }

    /**
     * Get current user
     */
    public function user(Request $request)
    {
        return UserResourceData::from($request->user()->load('groups'));
    }

    /**
     * Refresh user data (useful after group changes)
     */
    public function refresh(Request $request)
    {
        $user = $request->user()->fresh(['groups']);
        
        return response()->json([
            'user' => UserResourceData::from($user),
            'message' => 'User data refreshed'
        ]);
    }
}
