<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\Staff;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = Role::updateOrCreate(['code' => 'admin'], ['name' => 'Admin']);
        $cashier = Role::updateOrCreate(['code' => 'cashier'], ['name' => 'Cashier']);

        // Test accounts for development only
        Staff::updateOrCreate(['email' => 'admin@coffee.test'], [
            'role_id' => $admin->role_id,
            'staff_code' => 'ST001',
            'full_name' => 'Test Admin',
            'password_hash' => 'password123',
        ]);

        Staff::updateOrCreate(['email' => 'cashier@coffee.test'], [
            'role_id' => $cashier->role_id,
            'staff_code' => 'ST002',
            'full_name' => 'Test Cashier',
            'password_hash' => 'password123',
        ]);
    }
}