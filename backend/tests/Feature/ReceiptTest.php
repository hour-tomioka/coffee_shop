<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Receipt;
use App\Models\Staff;
use App\Models\Transaction;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\MenuSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReceiptTest extends TestCase
{
    use RefreshDatabase;

    private const BAKONG_URL = 'https://api-bakong.nbc.gov.kh/v1/check_transaction_by_md5';

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([DatabaseSeeder::class, MenuSeeder::class]);
        Sanctum::actingAs(Staff::with('role')->where('email', 'cashier@coffee.test')->firstOrFail());

        config([
            'pos.khr_per_usd' => 4100,
            'pos.shop_name' => 'Test Coffee',
            'pos.receipt_footer' => 'Thank you!',
            'pos.wifi_password' => 'wifi-pass',
            'services.bakong.token' => 'test-token',
            'services.bakong.account_id' => 'coffeeshop@test',
            'services.bakong.test_mode' => false,
            'services.bakong.qr_minutes' => 5,
        ]);

        Http::preventStrayRequests();
    }

    public function test_cash_payment_makes_a_receipt(): void
    {
        $order = $this->placeOrder();

        $this->postJson("/api/orders/{$order->order_id}/payments/cash", [
            'currency' => 'KHR',
            'received_amount' => 50000,
        ])->assertCreated();

        $this->getJson("/api/orders/{$order->order_id}/receipt")
            ->assertOk()
            ->assertJsonPath('receipt_number', 'R'.now()->format('Ymd').'-001')
            ->assertJsonPath('print_count', 0)
            ->assertJsonPath('shop.name', 'Test Coffee')
            ->assertJsonPath('shop.footer', 'Thank you!')
            ->assertJsonPath('shop.wifi_password', 'wifi-pass')
            ->assertJsonPath('cashier', 'Test Cashier')
            ->assertJsonPath('order.order_number', $order->order_number)
            ->assertJsonPath('order.items.0.item_name', 'Iced Latte')
            ->assertJsonPath('order.items.0.quantity', 2)
            ->assertJsonPath('order.items.0.line_total_cents', 600)
            ->assertJsonPath('payment.method', 'cash')
            ->assertJsonPath('payment.currency', 'KHR')
            ->assertJsonPath('payment.amount', 33800)
            ->assertJsonPath('payment.received_amount', 50000)
            ->assertJsonPath('payment.change_amount', 16200)
            ->assertJsonPath('total.USD', 825)
            ->assertJsonPath('total.KHR', 33800);
    }

    public function test_paid_khqr_makes_a_receipt_with_the_bakong_reference(): void
    {
        $order = $this->placeOrder();
        $transactionId = $this->postJson("/api/orders/{$order->order_id}/payments/khqr", ['currency' => 'USD'])
            ->json('transaction_id');

        // Not paid yet: no receipt
        $this->getJson("/api/orders/{$order->order_id}/receipt")->assertNotFound();

        Http::fake([self::BAKONG_URL => Http::response([
            'responseCode' => 0,
            'errorCode' => null,
            'data' => [
                'hash' => 'a1b2c3d4e5f6a7b8',
                'toAccountId' => 'coffeeshop@test',
                'currency' => 'USD',
                'amount' => 8.25,
            ],
        ])]);

        $this->getJson("/api/transactions/{$transactionId}")->assertJsonPath('status', 'paid');

        $this->getJson("/api/orders/{$order->order_id}/receipt")
            ->assertOk()
            ->assertJsonPath('payment.method', 'khqr')
            ->assertJsonPath('payment.amount', 825)
            ->assertJsonPath('payment.bakong_ref', 'a1b2c3d4')
            ->assertJsonPath('payment.change_amount', null);
    }

    public function test_checking_a_paid_khqr_again_does_not_make_a_second_receipt(): void
    {
        $order = $this->placeOrder();
        $transactionId = $this->postJson("/api/orders/{$order->order_id}/payments/khqr", ['currency' => 'USD'])
            ->json('transaction_id');
        Http::fake([self::BAKONG_URL => Http::response([
            'responseCode' => 0,
            'data' => ['hash' => 'h', 'toAccountId' => 'coffeeshop@test', 'currency' => 'USD', 'amount' => 8.25],
        ])]);

        $this->getJson("/api/transactions/{$transactionId}");
        $this->getJson("/api/transactions/{$transactionId}");

        $this->assertSame(1, Receipt::count());
    }

    public function test_unpaid_order_has_no_receipt(): void
    {
        $order = $this->placeOrder();

        $this->getJson("/api/orders/{$order->order_id}/receipt")
            ->assertNotFound()
            ->assertJsonPath('message', 'This order has no receipt yet. It is not paid.');
    }

    public function test_receipt_numbers_count_up_each_day(): void
    {
        $this->payCash($this->placeOrder());
        $this->payCash($this->placeOrder());

        $this->assertSame(
            ['R'.now()->format('Ymd').'-001', 'R'.now()->format('Ymd').'-002'],
            Receipt::orderBy('receipt_id')->pluck('receipt_number')->all(),
        );
    }

    public function test_printing_is_counted(): void
    {
        $order = $this->placeOrder();
        $this->payCash($order);
        $receipt = Receipt::first();

        $this->postJson("/api/receipts/{$receipt->receipt_id}/printed")
            ->assertOk()
            ->assertJsonPath('print_count', 1);

        $this->postJson("/api/receipts/{$receipt->receipt_id}/printed")
            ->assertJsonPath('print_count', 2);
    }

    public function test_receipt_keeps_the_old_price_and_rate(): void
    {
        $order = $this->placeOrder();
        $this->payCash($order);

        // The menu and exchange rate change later
        MenuItem::where('code', 'CF001')->update(['base_price' => 9.99]);
        config(['pos.khr_per_usd' => 5000]);

        $this->getJson("/api/orders/{$order->order_id}/receipt")
            ->assertJsonPath('order.items.0.unit_price_cents', 300)
            ->assertJsonPath('payment.exchange_rate', 4100)
            ->assertJsonPath('total.KHR', 33800);
    }

    public function test_guests_cannot_see_receipts(): void
    {
        $order = $this->placeOrder();
        $this->app['auth']->forgetGuards();

        $this->getJson("/api/orders/{$order->order_id}/receipt")->assertUnauthorized();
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

    private function payCash(Order $order): Transaction
    {
        $id = $this->postJson("/api/orders/{$order->order_id}/payments/cash", [
            'currency' => 'USD',
            'received_amount' => 1000,
        ])->assertCreated()->json('transaction_id');

        return Transaction::findOrFail($id);
    }
}
