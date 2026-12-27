<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Setting;
use App\Models\Staff;
use App\Services\SettingService;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\MenuSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SettingsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([DatabaseSeeder::class, MenuSeeder::class]);
        Sanctum::actingAs(Staff::with('role')->where('email', 'admin@coffee.test')->firstOrFail());

        config([
            'pos.shop_name' => 'From Env',
            'pos.khr_per_usd' => 4100,
            'services.bakong.token' => 'secret-token-value',
            'services.bakong.account_id' => 'coffeeshop@bkrt',
            'services.bakong.test_mode' => false,
        ]);
        Http::preventStrayRequests();
    }

    public function test_settings_show_env_defaults_and_hide_the_token(): void
    {
        $response = $this->getJson('/api/settings')
            ->assertOk()
            ->assertJsonPath('shop_name', 'From Env')
            ->assertJsonPath('khr_per_usd', 4100)
            ->assertJsonPath('khqr.configured', true)
            ->assertJsonPath('khqr.account_hint', '…@bkrt');

        $this->assertStringNotContainsString('secret-token-value', $response->getContent());
        $this->assertStringNotContainsString('coffeeshop@bkrt', $response->getContent());
    }

    public function test_admin_can_save_settings(): void
    {
        $this->putJson('/api/settings', [
            'shop_name' => 'Brew House',
            'wifi_password' => '123456789',
            'khr_per_usd' => 4050,
            'bakong_qr_minutes' => 3,
        ])->assertOk()
            ->assertJsonPath('shop_name', 'Brew House')
            ->assertJsonPath('wifi_password', '123456789')
            ->assertJsonPath('khr_per_usd', 4050)
            ->assertJsonPath('bakong_qr_minutes', 3);

        $this->assertDatabaseHas('settings', ['setting_key' => 'shop_name', 'value' => 'Brew House']);
    }

    public function test_saved_settings_are_used_by_the_rest_of_the_app(): void
    {
        $this->putJson('/api/settings', ['khr_per_usd' => 4000])->assertOk();

        // A fresh start (like the next request) reads the saved value
        config(['pos.khr_per_usd' => 4100]);
        app(SettingService::class)->applyToConfig();

        $this->postJson('/api/orders', [
            'order_type' => 'takeaway',
            'items' => [['item_id' => MenuItem::where('code', 'CF002')->value('item_id'), 'quantity' => 1]],
        ])->assertCreated()->assertJsonPath('amount_due.KHR', 8000); // $2.00 x 4,000
    }

    public function test_settings_are_checked(): void
    {
        $this->putJson('/api/settings', [
            'shop_name' => '',
            'khr_per_usd' => 5,
            'bakong_merchant_name' => str_repeat('a', 26),
            'bakong_qr_minutes' => 0,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['shop_name', 'khr_per_usd', 'bakong_merchant_name', 'bakong_qr_minutes']);
    }

    public function test_the_bakong_token_cannot_be_changed_from_the_app(): void
    {
        $this->putJson('/api/settings', ['token' => 'new', 'account_id' => 'thief@bank'])->assertOk();

        $this->assertSame('coffeeshop@bkrt', config('services.bakong.account_id'));
        $this->assertSame(0, Setting::count());
    }

    public function test_cashier_cannot_see_or_change_settings(): void
    {
        Sanctum::actingAs(Staff::with('role')->where('email', 'cashier@coffee.test')->firstOrFail());

        $this->getJson('/api/settings')->assertForbidden();
        $this->putJson('/api/settings', ['shop_name' => 'Hacked'])->assertForbidden();
    }

    public function test_bakong_connection_test_passes(): void
    {
        Http::fake([
            '*/v1/check_bakong_account' => Http::response(['responseCode' => 0, 'responseMessage' => 'Account ID exists']),
            '*/v1/check_transaction_by_md5' => Http::response(['responseCode' => 1, 'errorCode' => 1, 'data' => null]),
        ]);

        $this->postJson('/api/settings/test-bakong')
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('checks.0.name', 'Bakong account')
            ->assertJsonPath('checks.1.name', 'API token')
            ->assertJsonPath('checks.1.ok', true);
    }

    public function test_bakong_connection_test_reports_a_bad_token(): void
    {
        Http::fake([
            '*/v1/check_bakong_account' => Http::response(['responseCode' => 0]),
            '*/v1/check_transaction_by_md5' => Http::response(['message' => 'Unauthorized'], 401),
        ]);

        $this->postJson('/api/settings/test-bakong')
            ->assertJsonPath('ok', false)
            ->assertJsonPath('checks.1.ok', false)
            ->assertJsonPath('checks.1.message', 'Bakong refused the token. Renew it at api-bakong.nbc.gov.kh.');
    }

    public function test_bakong_connection_test_reports_an_outage(): void
    {
        Http::fake(['*' => Http::response(['responseCode' => 1, 'errorCode' => 20], 503)]);

        $this->postJson('/api/settings/test-bakong')
            ->assertJsonPath('ok', false)
            ->assertJsonPath('checks.0.message', 'Bakong is down right now. Try again later.');
    }
}
