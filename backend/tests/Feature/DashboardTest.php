<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Staff;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\MenuSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([DatabaseSeeder::class, MenuSeeder::class]);
        config(['app.timezone' => 'Asia/Phnom_Penh']);
        date_default_timezone_set('Asia/Phnom_Penh');
        Sanctum::actingAs(Staff::with('role')->where('email', 'admin@coffee.test')->firstOrFail());
    }

    public function test_only_admin_can_see_the_dashboard(): void
    {
        Sanctum::actingAs(Staff::with('role')->where('email', 'cashier@coffee.test')->firstOrFail());

        $this->getJson('/api/dashboard')->assertForbidden();
    }

    public function test_today_counts_only_paid_orders_from_today(): void
    {
        // Yesterday: not in "today"
        $this->orderAt('2026-12-26 20:00', [['CF001', 1]], 'cash');
        // Today
        $this->orderAt('2026-12-27 08:15', [['CF001', 2]], 'cash'); // $6.00
        $this->orderAt('2026-12-27 09:40', [['BK001', 1], ['CF002', 1]], 'khqr'); // $4.25
        // Today but not sales: unpaid, and cancelled
        $this->orderAt('2026-12-27 10:00', [['CF003', 1]], null);
        $this->orderAt('2026-12-27 10:05', [['CF003', 1]], 'cash', 'cancelled');

        $this->travelTo(Carbon::parse('2026-12-27 14:30'));

        $this->getJson('/api/dashboard?period=today')
            ->assertOk()
            ->assertJsonPath('kpis.revenue_cents', 1025)
            ->assertJsonPath('kpis.orders', 2)
            ->assertJsonPath('kpis.avg_order_cents', 513) // 512.5 rounded
            ->assertJsonPath('kpis.items_sold', 4)
            ->assertJsonPath('kpis.cancelled', 1)
            ->assertJsonPath('kpis.previous.revenue_cents', 300) // yesterday
            ->assertJsonPath('kpis.previous.orders', 1)
            ->assertJsonPath('payments.cash.orders', 1)
            ->assertJsonPath('payments.cash.revenue_cents', 600)
            ->assertJsonPath('payments.khqr.orders', 1)
            ->assertJsonPath('payments.khqr.revenue_cents', 425)
            ->assertJsonPath('order_types.takeaway', 2)
            ->assertJsonPath('top_items.0.item_name', 'Iced Latte')
            ->assertJsonPath('top_items.0.quantity', 2)
            ->assertJsonPath('top_items.0.revenue_cents', 600);
    }

    public function test_today_chart_has_one_bar_per_shop_hour(): void
    {
        $this->orderAt('2026-12-27 08:15', [['CF001', 1]], 'cash');
        $this->orderAt('2026-12-27 08:45', [['CF002', 1]], 'cash');
        $this->travelTo(Carbon::parse('2026-12-27 14:30'));

        $sales = $this->getJson('/api/dashboard')->json('sales');

        $this->assertCount(17, $sales); // 06:00 to 22:00
        $this->assertSame('06:00', $sales[0]['label']);
        $this->assertSame('22:00', $sales[16]['label']);
        $this->assertSame(['label' => '08:00', 'revenue' => 500, 'orders' => 2], [
            'label' => $sales[2]['label'],
            'revenue' => $sales[2]['revenue_cents'],
            'orders' => $sales[2]['orders'],
        ]);
    }

    public function test_seven_days_has_one_bar_per_day(): void
    {
        $this->orderAt('2026-12-21 09:00', [['CF001', 1]], 'cash'); // first day
        $this->orderAt('2026-12-20 23:59', [['CF001', 1]], 'cash'); // before the range
        $this->travelTo(Carbon::parse('2026-12-27 14:30'));

        $response = $this->getJson('/api/dashboard?period=7d')->assertOk();

        $sales = $response->json('sales');
        $this->assertCount(7, $sales);
        $this->assertSame('21 Dec', $sales[0]['label']);
        $this->assertSame(300, $sales[0]['revenue_cents']);
        $this->assertSame('27 Dec', $sales[6]['label']);
        $response->assertJsonPath('kpis.orders', 1);
    }

    public function test_queue_and_recent_orders(): void
    {
        $this->orderAt('2026-12-27 08:00', [['CF001', 1]], 'cash', 'preparing');
        $this->orderAt('2026-12-27 08:10', [['CF001', 1]], 'cash', 'ready');
        $this->orderAt('2026-12-27 08:20', [['CF001', 1]], 'khqr');
        $this->orderAt('2026-12-27 08:30', [['CF001', 1]], null); // unpaid: hidden
        $this->travelTo(Carbon::parse('2026-12-27 14:30'));

        $this->getJson('/api/dashboard')
            ->assertJsonPath('queue', ['new' => 1, 'preparing' => 1, 'ready' => 1])
            ->assertJsonCount(3, 'recent_orders')
            ->assertJsonPath('recent_orders.0.method', 'khqr')
            ->assertJsonPath('recent_orders.0.status', 'new');
    }

    public function test_period_must_be_valid(): void
    {
        $this->getJson('/api/dashboard?period=year')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['period']);
    }

    // ---- Helpers ----

    /**
     * @param  array<int, array{0: string, 1: int}>  $lines  [menu code, quantity]
     */
    private function orderAt(string $time, array $lines, ?string $method, string $status = 'new'): Order
    {
        $this->travelTo(Carbon::parse($time));

        $items = [];
        $total = 0;
        foreach ($lines as [$code, $quantity]) {
            $menuItem = MenuItem::where('code', $code)->firstOrFail();
            $unit = (int) round($menuItem->base_price * 100);
            $total += $unit * $quantity;
            $items[] = [
                'item_id' => $menuItem->item_id,
                'item_name' => $menuItem->name,
                'unit_price_cents' => $unit,
                'quantity' => $quantity,
                'line_total_cents' => $unit * $quantity,
            ];
        }

        $order = Order::create([
            'order_number' => now()->format('Ymd-His'),
            'staff_id' => Staff::where('email', 'cashier@coffee.test')->value('staff_id'),
            'order_type' => 'takeaway',
            'status' => $status,
            'total_cents' => $total,
        ]);
        $order->items()->createMany($items);

        if ($method) {
            $order->transactions()->create([
                'staff_id' => $order->staff_id,
                'method' => $method,
                'currency' => 'USD',
                'amount' => $total,
                'exchange_rate' => 4100,
                'status' => 'paid',
                'paid_at' => now(),
            ]);
        }

        return $order;
    }
}
