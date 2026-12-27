<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Staff;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\MenuSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([DatabaseSeeder::class, MenuSeeder::class]);
        $this->actingAsStaff('cashier@coffee.test');
    }

    // ---- Placing an order ----

    public function test_cashier_can_place_an_order(): void
    {
        $response = $this->postJson('/api/orders', [
            'order_type' => 'takeaway',
            'items' => [
                ['item_id' => $this->itemId('CF001'), 'quantity' => 2], // Iced Latte 3.00
                ['item_id' => $this->itemId('BK001'), 'quantity' => 1], // Croissant 2.25
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('status', 'new')
            ->assertJsonPath('order_type', 'takeaway')
            ->assertJsonPath('total_cents', 825)
            ->assertJsonPath('order_number', now()->format('Ymd').'-001')
            ->assertJsonCount(2, 'items')
            ->assertJsonPath('items.0.item_name', 'Iced Latte')
            ->assertJsonPath('items.0.unit_price_cents', 300)
            ->assertJsonPath('items.0.line_total_cents', 600);

        $this->assertDatabaseHas('orders', [
            'staff_id' => Staff::where('email', 'cashier@coffee.test')->value('staff_id'),
            'total_cents' => 825,
        ]);
    }

    public function test_prices_sent_by_the_browser_are_ignored(): void
    {
        $this->postJson('/api/orders', [
            'order_type' => 'dine_in',
            'items' => [
                ['item_id' => $this->itemId('CF002'), 'quantity' => 1, 'base_price' => '0.01'],
            ],
            'total_cents' => 1,
        ])->assertCreated()->assertJsonPath('total_cents', 200);
    }

    public function test_order_numbers_count_up_each_day(): void
    {
        $this->placeOrder();
        $this->placeOrder();

        $this->assertSame(
            [now()->format('Ymd').'-001', now()->format('Ymd').'-002'],
            Order::orderBy('order_id')->pluck('order_number')->all(),
        );

        $this->travel(1)->days();

        $this->assertSame(now()->format('Ymd').'-001', $this->placeOrder()->order_number);
    }

    public function test_old_orders_keep_their_price_after_a_menu_change(): void
    {
        $order = $this->placeOrder();

        MenuItem::where('code', 'CF002')->update(['base_price' => 9.99, 'name' => 'New Name']);

        $this->assertDatabaseHas('order_items', [
            'order_id' => $order->order_id,
            'item_name' => 'Americano',
            'unit_price_cents' => 200,
        ]);
    }

    public function test_sold_out_items_cannot_be_ordered(): void
    {
        MenuItem::where('code', 'CF002')->update(['is_available' => false]);

        $this->postJson('/api/orders', [
            'order_type' => 'takeaway',
            'items' => [['item_id' => $this->itemId('CF002'), 'quantity' => 1]],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.item_id' => 'Americano is sold out.']);

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_items_in_a_hidden_category_cannot_be_ordered(): void
    {
        Category::where('name', 'Coffee')->update(['is_active' => false]);

        $this->postJson('/api/orders', [
            'order_type' => 'takeaway',
            'items' => [['item_id' => $this->itemId('CF002'), 'quantity' => 1]],
        ])->assertUnprocessable();
    }

    public function test_order_requires_valid_input(): void
    {
        $this->postJson('/api/orders', ['order_type' => 'delivery', 'items' => []])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['order_type', 'items']);

        $this->postJson('/api/orders', [
            'order_type' => 'takeaway',
            'items' => [
                ['item_id' => 999, 'quantity' => 0],
                ['item_id' => $this->itemId('CF001'), 'quantity' => 100],
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.item_id', 'items.0.quantity', 'items.1.quantity']);
    }

    public function test_the_same_item_cannot_be_sent_twice(): void
    {
        $id = $this->itemId('CF001');

        $this->postJson('/api/orders', [
            'order_type' => 'takeaway',
            'items' => [['item_id' => $id, 'quantity' => 1], ['item_id' => $id, 'quantity' => 2]],
        ])->assertUnprocessable()->assertJsonValidationErrors(['items.0.item_id']);
    }

    // ---- Queue ----

    public function test_queue_shows_only_paid_active_orders_oldest_first(): void
    {
        $first = $this->markPaid($this->placeOrder());
        $this->placeOrder(); // Not paid yet, so not in the queue
        $second = $this->markPaid($this->placeOrder());
        $cancelled = $this->markPaid($this->placeOrder());
        $cancelled->update(['status' => 'cancelled']);
        $done = $this->markPaid($this->placeOrder());
        $done->update(['status' => 'completed']);

        $this->getJson('/api/orders')
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonPath('0.order_id', $first->order_id)
            ->assertJsonPath('1.order_id', $second->order_id)
            ->assertJsonPath('0.items.0.item_name', 'Americano')
            ->assertJsonPath('0.payment.method', 'cash');
    }

    public function test_unpaid_order_cannot_be_started(): void
    {
        $order = $this->placeOrder();

        $this->patchJson("/api/orders/{$order->order_id}/status", ['status' => 'preparing'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'This order is not paid yet.');
    }

    public function test_new_order_shows_the_amount_due_in_both_currencies(): void
    {
        config(['pos.khr_per_usd' => 4100]);

        $this->postJson('/api/orders', [
            'order_type' => 'takeaway',
            'items' => [
                ['item_id' => $this->itemId('CF001'), 'quantity' => 2],
                ['item_id' => $this->itemId('BK001'), 'quantity' => 1],
            ],
        ])->assertCreated()
            ->assertJsonPath('amount_due.USD', 825)
            ->assertJsonPath('amount_due.KHR', 33800) // 33,825 rounded to 100 riel
            ->assertJsonPath('amount_due.khr_per_usd', 4100)
            ->assertJsonPath('payment', null);
    }

    public function test_guests_cannot_use_orders(): void
    {
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/orders')->assertUnauthorized();
        $this->postJson('/api/orders', [])->assertUnauthorized();
    }

    // ---- Status changes ----

    public function test_order_moves_through_every_status(): void
    {
        $order = $this->markPaid($this->placeOrder());

        foreach (['preparing', 'ready', 'completed'] as $status) {
            $this->patchJson("/api/orders/{$order->order_id}/status", ['status' => $status])
                ->assertOk()
                ->assertJsonPath('status', $status);
        }
    }

    public function test_new_order_can_be_cancelled(): void
    {
        $order = $this->placeOrder();

        $this->patchJson("/api/orders/{$order->order_id}/status", ['status' => 'cancelled'])
            ->assertOk()
            ->assertJsonPath('status', 'cancelled');
    }

    public function test_only_new_orders_can_be_cancelled(): void
    {
        $order = $this->placeOrder();
        $order->update(['status' => 'preparing']);

        $this->patchJson("/api/orders/{$order->order_id}/status", ['status' => 'cancelled'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Only a new order can be cancelled.');
    }

    public function test_status_cannot_skip_steps_or_go_back(): void
    {
        $order = $this->placeOrder();

        $this->patchJson("/api/orders/{$order->order_id}/status", ['status' => 'completed'])
            ->assertUnprocessable();

        $order->update(['status' => 'ready']);

        $this->patchJson("/api/orders/{$order->order_id}/status", ['status' => 'preparing'])
            ->assertUnprocessable();

        $this->patchJson("/api/orders/{$order->order_id}/status", ['status' => 'sleeping'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);
    }

    // ---- Helpers ----

    private function actingAsStaff(string $email): void
    {
        Sanctum::actingAs(Staff::with('role')->where('email', $email)->firstOrFail());
    }

    private function itemId(string $code): int
    {
        return MenuItem::where('code', $code)->value('item_id');
    }

    private function markPaid(Order $order): Order
    {
        $order->transactions()->create([
            'staff_id' => $order->staff_id,
            'method' => 'cash',
            'currency' => 'USD',
            'amount' => $order->total_cents,
            'received_amount' => $order->total_cents,
            'change_amount' => 0,
            'exchange_rate' => 4100,
            'status' => 'paid',
            'paid_at' => now(),
        ]);

        return $order;
    }

    private function placeOrder(): Order
    {
        $id = $this->postJson('/api/orders', [
            'order_type' => 'takeaway',
            'items' => [['item_id' => $this->itemId('CF002'), 'quantity' => 1]],
        ])->assertCreated()->json('order_id');

        return Order::findOrFail($id);
    }
}
