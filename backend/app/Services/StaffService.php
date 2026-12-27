<?php

namespace App\Services;

use App\Models\Role;
use App\Models\Staff;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class StaffService
{
    public function create(array $data): Staff
    {
        return DB::transaction(function () use ($data) {
            $staff = Staff::create([
                'role_id' => $this->roleId($data['role']),
                'staff_code' => $this->nextStaffCode(),
                'full_name' => $data['full_name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'password_hash' => $data['password'],
                'is_active' => true,
            ]);

            return $staff->load('role');
        });
    }

    // Accounts are never deleted, so old orders keep their cashier.
    // Turn an account off instead.
    public function update(Staff $actor, Staff $staff, array $data): Staff
    {
        return DB::transaction(function () use ($actor, $staff, $data) {
            $isSelf = $actor->staff_id === $staff->staff_id;

            if ($isSelf && isset($data['role']) && $data['role'] !== $staff->role->code) {
                throw ValidationException::withMessages(['role' => 'You cannot change your own role.']);
            }

            if ($isSelf && array_key_exists('is_active', $data) && ! $data['is_active']) {
                throw ValidationException::withMessages(['is_active' => 'You cannot turn off your own account.']);
            }

            $changes = collect($data)->only(['full_name', 'email', 'phone', 'is_active'])->all();
            if (isset($data['role'])) {
                $changes['role_id'] = $this->roleId($data['role']);
            }
            if (! empty($data['password'])) {
                $changes['password_hash'] = $data['password'];
            }

            $staff->fill($changes)->save();

            // The shop must always keep at least one admin who can log in
            if (Staff::where('is_active', true)->whereHas('role', fn ($q) => $q->where('code', 'admin'))->doesntExist()) {
                throw ValidationException::withMessages(['role' => 'The shop needs at least one active admin.']);
            }

            // Log the person out everywhere when their account is turned off
            // or their password is reset
            if ((array_key_exists('is_active', $data) && ! $data['is_active']) || ! empty($data['password'])) {
                $staff->tokens()->delete();
            }

            return $staff->load('role');
        });
    }

    public function updateProfile(Staff $staff, array $data): Staff
    {
        $staff->fill(collect($data)->only(['full_name', 'phone'])->all())->save();

        return $staff->load('role');
    }

    // Change your own password. Other devices are logged out; this one stays in.
    public function changePassword(Staff $staff, string $current, string $new): void
    {
        if (! Hash::check($current, $staff->password_hash)) {
            throw ValidationException::withMessages(['current_password' => 'The current password is not correct.']);
        }

        $staff->update(['password_hash' => $new]);

        $currentTokenId = $staff->currentAccessToken()?->getKey();
        $staff->tokens()->when($currentTokenId, fn ($q) => $q->where('id', '!=', $currentTokenId))->delete();
    }

    // Save a new profile picture and delete the old one
    public function setPhoto(Staff $staff, UploadedFile $file): Staff
    {
        $path = $file->store('staff-photos', 'public');
        $this->deleteStoredPhoto($staff);
        $staff->update(['photo_url' => asset('storage/'.$path)]);

        return $staff->load('role');
    }

    public function removePhoto(Staff $staff): Staff
    {
        $this->deleteStoredPhoto($staff);
        $staff->update(['photo_url' => null]);

        return $staff->load('role');
    }

    // Only delete files this app stored, never anything else on the disk
    private function deleteStoredPhoto(Staff $staff): void
    {
        $prefix = asset('storage/staff-photos/');
        if ($staff->photo_url && str_starts_with($staff->photo_url, $prefix)) {
            $name = basename(substr($staff->photo_url, strlen($prefix)));
            Storage::disk('public')->delete('staff-photos/'.$name);
        }
    }

    private function roleId(string $code): int
    {
        return Role::where('code', $code)->value('role_id');
    }

    // ST001, ST002, ...
    private function nextStaffCode(): string
    {
        $numbers = Staff::lockForUpdate()->pluck('staff_code')
            ->map(fn ($code) => (int) preg_replace('/\D/', '', $code));

        return 'ST'.str_pad((string) ($numbers->max() + 1), 3, '0', STR_PAD_LEFT);
    }
}
