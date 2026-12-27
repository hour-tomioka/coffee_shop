<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use App\Services\StaffService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class StaffController extends Controller
{
    public function __construct(private StaffService $staff) {}

    public function index(): JsonResponse
    {
        return response()->json(Staff::with('role')->orderByDesc('is_active')->orderBy('full_name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'full_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', 'unique:staff,email'],
            'phone' => ['nullable', 'string', 'max:20'],
            'role' => ['required', Rule::in(['admin', 'cashier'])],
            'password' => ['required', 'string', Password::min(8)],
        ]);

        return response()->json($this->staff->create($data), 201);
    }

    public function update(Request $request, Staff $staff): JsonResponse
    {
        $data = $request->validate([
            'full_name' => ['sometimes', 'required', 'string', 'max:100'],
            'email' => ['sometimes', 'required', 'email', 'max:150', Rule::unique('staff', 'email')->ignore($staff)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:20'],
            'role' => ['sometimes', 'required', Rule::in(['admin', 'cashier'])],
            'is_active' => ['sometimes', 'required', 'boolean'],
            // Leave empty to keep the password
            'password' => ['sometimes', 'nullable', 'string', Password::min(8)],
        ]);

        return response()->json($this->staff->update($request->user(), $staff->load('role'), $data));
    }

    public function uploadPhoto(Request $request, Staff $staff): JsonResponse
    {
        $request->validate(['photo' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048']]);

        return response()->json($this->staff->setPhoto($staff, $request->file('photo')));
    }

    public function removePhoto(Staff $staff): JsonResponse
    {
        return response()->json($this->staff->removePhoto($staff));
    }
}
