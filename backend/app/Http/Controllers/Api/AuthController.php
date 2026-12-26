<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $staff = Staff::with('role')->where('email', $data['email'])->first();

        if (! $staff || ! $staff->is_active || ! Hash::check($data['password'], $staff->password_hash)) {
            return response()->json(['message' => 'Email or password is incorrect.'], 401);
        }

        // The login ends after 12 hours
        $token = $staff->createToken('pos', ['*'], now()->addHours(12))->plainTextToken;

        return response()->json(['token' => $token, 'staff' => $staff]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($request->user()->load('role'));
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }
}