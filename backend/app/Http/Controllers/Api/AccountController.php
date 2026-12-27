<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\StaffService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;

// "My account": every logged-in staff member can change their own details
class AccountController extends Controller
{
    public function __construct(private StaffService $staff) {}

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'full_name' => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:20'],
        ]);

        return response()->json($this->staff->updateProfile($request->user(), $data));
    }

    public function password(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'confirmed', 'different:current_password', Password::min(8)],
        ]);

        $this->staff->changePassword($request->user(), $data['current_password'], $data['password']);

        return response()->json(['message' => 'Your password was changed.']);
    }

    public function uploadPhoto(Request $request): JsonResponse
    {
        $request->validate(['photo' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048']]);

        return response()->json($this->staff->setPhoto($request->user(), $request->file('photo')));
    }

    public function removePhoto(Request $request): JsonResponse
    {
        return response()->json($this->staff->removePhoto($request->user()));
    }
}
