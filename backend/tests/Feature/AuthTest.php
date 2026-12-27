<?php

namespace Tests\Feature;

use App\Models\Staff;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(DatabaseSeeder::class);
    }

    public function test_staff_can_log_in_with_correct_password(): void
    {
        $response = $this->postJson('/api/login', [
            'email' => 'admin@coffee.test',
            'password' => 'password123',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['token', 'staff' => ['staff_id', 'full_name', 'role' => ['code']]])
            ->assertJsonPath('staff.role.code', 'admin')
            ->assertJsonMissingPath('staff.password_hash');
    }

    public function test_login_fails_with_wrong_password(): void
    {
        $this->postJson('/api/login', [
            'email' => 'admin@coffee.test',
            'password' => 'wrong-password',
        ])->assertUnauthorized()
            ->assertJsonPath('message', 'Email or password is incorrect.');
    }

    public function test_login_fails_for_unknown_email(): void
    {
        $this->postJson('/api/login', [
            'email' => 'nobody@coffee.test',
            'password' => 'password123',
        ])->assertUnauthorized();
    }

    public function test_inactive_staff_cannot_log_in(): void
    {
        Staff::where('email', 'cashier@coffee.test')->update(['is_active' => false]);

        $this->postJson('/api/login', [
            'email' => 'cashier@coffee.test',
            'password' => 'password123',
        ])->assertUnauthorized();
    }

    public function test_login_requires_email_and_password(): void
    {
        $this->postJson('/api/login', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_login_is_limited_to_five_attempts_per_minute(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', [
                'email' => 'admin@coffee.test',
                'password' => 'wrong-password',
            ])->assertUnauthorized();
        }

        $this->postJson('/api/login', [
            'email' => 'admin@coffee.test',
            'password' => 'password123',
        ])->assertTooManyRequests();
    }

    public function test_me_returns_the_logged_in_staff(): void
    {
        $token = $this->loginToken('cashier@coffee.test');

        $this->withToken($token)->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('email', 'cashier@coffee.test')
            ->assertJsonPath('role.code', 'cashier');
    }

    public function test_me_requires_a_token(): void
    {
        $this->getJson('/api/me')->assertUnauthorized();
    }

    public function test_logout_deletes_the_token(): void
    {
        $token = $this->loginToken('admin@coffee.test');

        $this->withToken($token)->postJson('/api/logout')->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);

        // Clear the cached user so the next request checks the token again
        $this->app['auth']->forgetGuards();

        $this->withToken($token)->getJson('/api/me')->assertUnauthorized();
    }

    public function test_expired_token_is_rejected(): void
    {
        $token = $this->loginToken('admin@coffee.test');

        $this->travel(13)->hours();

        $this->withToken($token)->getJson('/api/me')->assertUnauthorized();
    }

    private function loginToken(string $email): string
    {
        return $this->postJson('/api/login', [
            'email' => $email,
            'password' => 'password123',
        ])->json('token');
    }
}
