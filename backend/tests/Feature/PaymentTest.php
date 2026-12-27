<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Staff;
use App\Models\Transaction;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\MenuSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use KHQR\BakongKHQR;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    use RefreshDatabase;

    private const BAKONG_URL = 'https://api-bakong.nbc.gov.kh/v1/check_transaction_by_md5';

    private const ACCOUNT = 'coffeeshop@test';

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([DatabaseSeeder::class, MenuSeeder::class]);
        Sanctum::actingAs(Staff::with('role')->where('email', 'cashier@coffee.test')->firstOrFail());

        config([
            'pos.khr_per_usd' => 4100,
            'services.bakong.token' => 'test-token',
            'services.bakong.account_id' => self::ACCOUNT,
            'services.bakong.merchant_name' => 'Coffee Shop',
            'services.bakong.merchant_city' => 'Phnom Penh',
            'services.bakong.test_mode' => false,
            'services.bakong.qr_minutes' => 5,
        ]);

        // No real calls to Bakong in tests
        Http::preventStrayRequests();
    }

    // ---- Cash ----

    public function test_cash_in_usd_gives_change_and_sends_order_to_queue(): void
    {
        $order = $this->placeOrder(); // $8.25

        $this->postJson("/api/orders/{$order->order_id}/payments/cash", [
            'currency' => 'USD',
            'received_amount' => 1000,
        ])->assertCreated()
            ->assertJsonPath('method', 'cash')
            ->assertJsonPath('status', 'paid')
            ->assertJsonPath('amount', 825)
            ->assertJsonPath('change_amount', 175);

        $this->getJson('/api/orders')->assertJsonCount(1)->assertJsonPath('0.order_id', $order->order_id);
    }

    public function test_cash_in_khr_uses_the_exchange_rate(): void
    {
        $order = $this->placeOrder(); // $8.25 = 33,825 riel -> 33,800

        $this->postJson("/api/orders/{$order->order_id}/payments/cash", [
            'currency' => 'KHR',
            'received_amount' => 50000,
        ])->assertCreated()
            ->assertJsonPath('currency', 'KHR')
            ->assertJsonPath('amount', 33800)
            ->assertJsonPath('change_amount', 16200)
            ->assertJsonPath('exchange_rate', 4100);
    }

    public function test_cash_must_cover_the_total(): void
    {
        $order = $this->placeOrder();

        $this->postJson("/api/orders/{$order->order_id}/payments/cash", [
            'currency' => 'USD',
            'received_amount' => 800,
        ])->assertUnprocessable()->assertJsonValidationErrors(['received_amount']);

        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_an_order_cannot_be_paid_twice(): void
    {
        $order = $this->placeOrder();
        $this->payCash($order);

        $this->postJson("/api/orders/{$order->order_id}/payments/cash", [
            'currency' => 'USD',
            'received_amount' => 825,
        ])->assertUnprocessable()->assertJsonPath('message', 'This order is already paid.');
    }

    public function test_a_cancelled_order_cannot_be_paid(): void
    {
        $order = $this->placeOrder();
        $order->update(['status' => 'cancelled']);

        $this->postJson("/api/orders/{$order->order_id}/payments/cash", [
            'currency' => 'USD',
            'received_amount' => 1000,
        ])->assertUnprocessable()->assertJsonPath('message', 'This order was cancelled.');
    }

    public function test_payment_requires_valid_input(): void
    {
        $order = $this->placeOrder();

        $this->postJson("/api/orders/{$order->order_id}/payments/cash", [
            'currency' => 'EUR',
            'received_amount' => 'lots',
        ])->assertUnprocessable()->assertJsonValidationErrors(['currency', 'received_amount']);
    }

    // ---- KHQR ----

    public function test_khqr_returns_a_valid_qr_for_the_order_total(): void
    {
        $order = $this->placeOrder();

        $response = $this->postJson("/api/orders/{$order->order_id}/payments/khqr", ['currency' => 'USD']);

        $response->assertCreated()
            ->assertJsonPath('method', 'khqr')
            ->assertJsonPath('status', 'pending')
            ->assertJsonPath('amount', 825);

        $qr = $response->json('qr');
        $this->assertTrue(BakongKHQR::verify($qr)->isValid);
        $this->assertSame(md5($qr), Transaction::first()->khqr_md5);

        $decoded = BakongKHQR::decode($qr)->data;
        $this->assertSame(self::ACCOUNT, $decoded['bakongAccountID']);
        $this->assertSame('840', $decoded['transactionCurrency']);
        $this->assertEquals(8.25, $decoded['transactionAmount']);
        $this->assertNotNull($response->json('expires_at'));
    }

    public function test_khqr_in_khr_uses_riel(): void
    {
        $order = $this->placeOrder();

        $qr = $this->postJson("/api/orders/{$order->order_id}/payments/khqr", ['currency' => 'KHR'])
            ->assertCreated()
            ->assertJsonPath('amount', 33800)
            ->json('qr');

        $decoded = BakongKHQR::decode($qr)->data;
        $this->assertSame('116', $decoded['transactionCurrency']);
        $this->assertEquals(33800, $decoded['transactionAmount']);
    }

    public function test_khqr_needs_bakong_settings(): void
    {
        config(['services.bakong.token' => null]);
        $order = $this->placeOrder();

        $this->postJson("/api/orders/{$order->order_id}/payments/khqr", ['currency' => 'USD'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['method']);
    }

    public function test_waiting_khqr_stays_pending_until_bakong_finds_it(): void
    {
        Http::fake([self::BAKONG_URL => Http::response([
            'responseCode' => 1,
            'responseMessage' => 'Transaction could not be found. Please check and try again.',
            'errorCode' => 1,
            'data' => null,
        ])]);

        $transaction = $this->startKhqr($this->placeOrder());

        $this->getJson("/api/transactions/{$transaction->transaction_id}")
            ->assertOk()
            ->assertJsonPath('status', 'pending');

        Http::assertSent(fn (Request $request) => $request->url() === self::BAKONG_URL
            && $request['md5'] === $transaction->khqr_md5
            && $request->hasHeader('Authorization', 'Bearer test-token'));
    }

    public function test_paid_khqr_is_saved_and_order_goes_to_queue(): void
    {
        $order = $this->placeOrder();
        $transaction = $this->startKhqr($order);
        $this->fakeBakongPaid(8.25, 'USD');

        $this->getJson("/api/transactions/{$transaction->transaction_id}")
            ->assertOk()
            ->assertJsonPath('status', 'paid')
            ->assertJsonPath('bakong_hash', 'abc123hash');

        $this->getJson('/api/orders')->assertJsonCount(1)->assertJsonPath('0.payment.method', 'khqr');
    }

    public function test_khqr_paid_with_a_wrong_amount_is_not_accepted(): void
    {
        $transaction = $this->startKhqr($this->placeOrder());
        $this->fakeBakongPaid(0.01, 'USD');

        $this->getJson("/api/transactions/{$transaction->transaction_id}")
            ->assertOk()
            ->assertJsonPath('status', 'failed');

        $this->getJson('/api/orders')->assertJsonCount(0);
    }

    public function test_khqr_paid_to_another_account_is_not_accepted(): void
    {
        $transaction = $this->startKhqr($this->placeOrder());
        $this->fakeBakongPaid(8.25, 'USD', 'someone@else');

        $this->getJson("/api/transactions/{$transaction->transaction_id}")
            ->assertJsonPath('status', 'failed');
    }

    public function test_unpaid_khqr_expires_after_its_time(): void
    {
        Http::fake([self::BAKONG_URL => Http::response(['responseCode' => 1, 'errorCode' => 1, 'data' => null])]);
        $transaction = $this->startKhqr($this->placeOrder());

        $this->travel(6)->minutes();

        $this->getJson("/api/transactions/{$transaction->transaction_id}")
            ->assertJsonPath('status', 'expired');
    }

    public function test_khqr_paid_in_the_last_second_still_counts(): void
    {
        $transaction = $this->startKhqr($this->placeOrder());
        $this->fakeBakongPaid(8.25, 'USD');

        $this->travel(6)->minutes();

        $this->getJson("/api/transactions/{$transaction->transaction_id}")
            ->assertJsonPath('status', 'paid');
    }

    public function test_a_new_qr_or_cash_payment_cancels_the_old_qr(): void
    {
        $order = $this->placeOrder();
        $first = $this->startKhqr($order);
        $second = $this->startKhqr($order);

        $this->assertSame('expired', $first->fresh()->status);
        $this->assertSame('pending', $second->fresh()->status);

        $this->payCash($order);

        $this->assertSame('expired', $second->fresh()->status);
    }

    public function test_bakong_token_problem_shows_a_clear_message(): void
    {
        Http::fake([self::BAKONG_URL => Http::response(['message' => 'Unauthorized'], 401)]);
        $transaction = $this->startKhqr($this->placeOrder());

        $this->getJson("/api/transactions/{$transaction->transaction_id}")
            ->assertStatus(502)
            ->assertJsonPath('message', 'Bakong refused the token. It may have expired: renew it at api-bakong.nbc.gov.kh.');

        $this->assertSame('pending', $transaction->fresh()->status);
    }

    public function test_bakong_outage_keeps_the_qr_pending_with_a_clear_message(): void
    {
        // The real answer Bakong gave on 2026-12-27 when its service was down
        Http::fake([self::BAKONG_URL => Http::response([
            'responseCode' => 1,
            'responseMessage' => 'Service is currently unavailable. Please try again later.',
            'errorCode' => 20,
            'data' => null,
        ], 503)]);
        $transaction = $this->startKhqr($this->placeOrder());

        // Even after the QR time ends, an outage must not mark it expired:
        // the customer may have paid
        $this->travel(6)->minutes();

        $this->getJson("/api/transactions/{$transaction->transaction_id}")
            ->assertStatus(503)
            ->assertJsonPath('message', fn (string $message) => str_starts_with($message, 'Bakong is down right now'));

        $this->assertSame('pending', $transaction->fresh()->status);
    }

    public function test_finished_transactions_do_not_call_bakong_again(): void
    {
        Http::fake();
        $order = $this->placeOrder();
        $this->payCash($order);

        $this->getJson('/api/transactions/'.Transaction::first()->transaction_id)
            ->assertJsonPath('status', 'paid');

        Http::assertNothingSent();
    }

    // ---- Helpers ----

    private function placeOrder(): Order
    {
        $id = $this->postJson('/api/orders', [
            'order_type' => 'takeaway',
            'items' => [
                ['item_id' => MenuItem::where('code', 'CF001')->value('item_id'), 'quantity' => 2],
                ['item_id' => MenuItem::where('code', 'BK001')->value('item_id'), 'quantity' => 1],
            ],
        ])->assertCreated()->json('order_id');

        return Order::findOrFail($id);
    }

    private function payCash(Order $order): void
    {
        $this->postJson("/api/orders/{$order->order_id}/payments/cash", [
            'currency' => 'USD',
            'received_amount' => 1000,
        ])->assertCreated();
    }

    private function startKhqr(Order $order): Transaction
    {
        $id = $this->postJson("/api/orders/{$order->order_id}/payments/khqr", ['currency' => 'USD'])
            ->assertCreated()
            ->json('transaction_id');

        return Transaction::findOrFail($id);
    }

    private function fakeBakongPaid(float $amount, string $currency, string $to = self::ACCOUNT): void
    {
        Http::fake([self::BAKONG_URL => Http::response([
            'responseCode' => 0,
            'responseMessage' => 'Getting transaction successfully.',
            'errorCode' => null,
            'data' => [
                'hash' => 'abc123hash',
                'fromAccountId' => 'customer@bank',
                'toAccountId' => $to,
                'currency' => $currency,
                'amount' => $amount,
            ],
        ])]);
    }
}
