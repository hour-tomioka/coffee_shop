<?php

namespace Tests\Feature;

use App\Models\Staff;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StaffTest extends TestCase
{
    use RefreshDatabase;

    private Staff $admin;

    private Staff $cashier;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(DatabaseSeeder::class);
        $this->admin = Staff::with('role')->where('email', 'admin@coffee.test')->firstOrFail();
        $this->cashier = Staff::with('role')->where('email', 'cashier@coffee.test')->firstOrFail();
        Sanctum::actingAs($this->admin);
    }

    public function test_admin_sees_all_staff_without_passwords(): void
    {
        $response = $this->getJson('/api/staff')->assertOk()->assertJsonCount(2);

        $this->assertStringNotContainsString('password_hash', $response->getContent());
    }

    public function test_admin_can_add_a_cashier_who_can_then_log_in(): void
    {
        $this->postJson('/api/staff', [
            'full_name' => 'Sokha Chan',
            'email' => 'sokha@coffee.test',
            'phone' => '012345678',
            'role' => 'cashier',
            'password' => 'goodpass123',
        ])->assertCreated()
            ->assertJsonPath('staff_code', 'ST003')
            ->assertJsonPath('role.code', 'cashier')
            ->assertJsonPath('is_active', true);

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/login', ['email' => 'sokha@coffee.test', 'password' => 'goodpass123'])
            ->assertOk();
    }

    public function test_new_staff_needs_valid_details(): void
    {
        $this->postJson('/api/staff', [
            'full_name' => '',
            'email' => 'cashier@coffee.test', // already used
            'role' => 'manager',
            'password' => 'short',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['full_name', 'email', 'role', 'password']);
    }

    public function test_turning_off_an_account_logs_them_out_and_blocks_login(): void
    {
        $token = $this->cashier->createToken('pos')->plainTextToken;

        $this->putJson("/api/staff/{$this->cashier->staff_id}", ['is_active' => false])
            ->assertOk()
            ->assertJsonPath('is_active', false);

        $this->assertSame(0, $this->cashier->tokens()->count());

        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/me')->assertUnauthorized();
        $this->postJson('/api/login', ['email' => 'cashier@coffee.test', 'password' => 'password123'])
            ->assertUnauthorized();
    }

    public function test_admin_can_reset_a_password(): void
    {
        $this->putJson("/api/staff/{$this->cashier->staff_id}", ['password' => 'brandnew123'])->assertOk();

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/login', ['email' => 'cashier@coffee.test', 'password' => 'brandnew123'])
            ->assertOk();
    }

    public function test_admin_can_make_a_cashier_an_admin(): void
    {
        $this->putJson("/api/staff/{$this->cashier->staff_id}", ['role' => 'admin'])
            ->assertOk()
            ->assertJsonPath('role.code', 'admin');
    }

    public function test_admin_cannot_turn_off_or_demote_themselves(): void
    {
        $this->putJson("/api/staff/{$this->admin->staff_id}", ['is_active' => false])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'You cannot turn off your own account.');

        $this->putJson("/api/staff/{$this->admin->staff_id}", ['role' => 'cashier'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'You cannot change your own role.');
    }

    public function test_cashier_cannot_manage_staff(): void
    {
        Sanctum::actingAs($this->cashier);

        $this->getJson('/api/staff')->assertForbidden();
        $this->putJson("/api/staff/{$this->cashier->staff_id}", ['role' => 'admin'])->assertForbidden();
    }

    // ---- My account ----

    public function test_anyone_can_change_their_own_name_and_phone(): void
    {
        Sanctum::actingAs($this->cashier);

        $this->putJson('/api/me', ['full_name' => 'Dara Sok', 'phone' => '098765432'])
            ->assertOk()
            ->assertJsonPath('full_name', 'Dara Sok')
            ->assertJsonPath('phone', '098765432')
            ->assertJsonPath('role.code', 'cashier');
    }

    public function test_changing_my_password_needs_the_current_one(): void
    {
        $token = $this->cashier->createToken('pos')->plainTextToken;

        $this->withToken($token)->putJson('/api/me/password', [
            'current_password' => 'wrong-one',
            'password' => 'newpass1234',
            'password_confirmation' => 'newpass1234',
        ])->assertUnprocessable()
            ->assertJsonPath('message', 'The current password is not correct.');
    }

    public function test_changing_my_password_logs_out_other_devices_only(): void
    {
        $thisDevice = $this->cashier->createToken('pos')->plainTextToken;
        $otherDevice = $this->cashier->createToken('pos')->plainTextToken;
        $this->app['auth']->forgetGuards();

        $this->withToken($thisDevice)->putJson('/api/me/password', [
            'current_password' => 'password123',
            'password' => 'newpass1234',
            'password_confirmation' => 'newpass1234',
        ])->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($thisDevice)->getJson('/api/me')->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($otherDevice)->getJson('/api/me')->assertUnauthorized();
    }

    public function test_new_password_must_be_confirmed(): void
    {
        Sanctum::actingAs($this->cashier);

        $this->putJson('/api/me/password', [
            'current_password' => 'password123',
            'password' => 'newpass1234',
            'password_confirmation' => 'different',
        ])->assertUnprocessable()->assertJsonValidationErrors(['password']);
    }

    // ---- Profile pictures ----

    public function test_anyone_can_upload_their_own_photo(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->cashier);

        $response = $this->postJson('/api/me/photo', [
            'photo' => UploadedFile::fake()->image('me.jpg', 400, 400),
        ])->assertOk()->assertJsonPath('role.code', 'cashier');

        $url = $response->json('photo_url');
        $this->assertStringStartsWith(asset('storage/staff-photos/'), $url);
        Storage::disk('public')->assertExists('staff-photos/'.basename($url));
    }

    public function test_a_new_photo_deletes_the_old_file(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->cashier);

        $first = $this->postJson('/api/me/photo', ['photo' => UploadedFile::fake()->image('a.png')])->json('photo_url');
        $second = $this->postJson('/api/me/photo', ['photo' => UploadedFile::fake()->image('b.png')])->json('photo_url');

        Storage::disk('public')->assertMissing('staff-photos/'.basename($first));
        Storage::disk('public')->assertExists('staff-photos/'.basename($second));
    }

    public function test_removing_my_photo_goes_back_to_initials(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->cashier);

        $url = $this->postJson('/api/me/photo', ['photo' => UploadedFile::fake()->image('me.webp')])->json('photo_url');

        $this->deleteJson('/api/me/photo')->assertOk()->assertJsonPath('photo_url', null);
        Storage::disk('public')->assertMissing('staff-photos/'.basename($url));
    }

    public function test_photo_must_be_a_small_image(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->cashier);

        $this->postJson('/api/me/photo', ['photo' => UploadedFile::fake()->create('virus.pdf', 10, 'application/pdf')])
            ->assertUnprocessable()->assertJsonValidationErrors(['photo']);

        $this->postJson('/api/me/photo', ['photo' => UploadedFile::fake()->image('huge.jpg')->size(3000)])
            ->assertUnprocessable()->assertJsonValidationErrors(['photo']);
    }

    public function test_admin_can_set_and_remove_another_staff_photo(): void
    {
        Storage::fake('public');

        $this->postJson("/api/staff/{$this->cashier->staff_id}/photo", ['photo' => UploadedFile::fake()->image('c.jpg')])
            ->assertOk()->assertJsonPath('staff_id', $this->cashier->staff_id);
        $this->assertNotNull($this->cashier->fresh()->photo_url);

        $this->deleteJson("/api/staff/{$this->cashier->staff_id}/photo")->assertOk()->assertJsonPath('photo_url', null);
    }

    public function test_cashier_cannot_change_someone_elses_photo(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->cashier);

        $this->postJson("/api/staff/{$this->admin->staff_id}/photo", ['photo' => UploadedFile::fake()->image('x.jpg')])
            ->assertForbidden();
        $this->deleteJson("/api/staff/{$this->admin->staff_id}/photo")->assertForbidden();
    }
}
