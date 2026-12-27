<?php

namespace App\Services;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Staff;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    /**
     * Create an order. Prices come from the database, never from React.
     *
     * @param  array<int, array{item_id: int, quantity: int}>  $lines
     */
    public function create(Staff $staff, string $orderType, array $lines): Order
    {
        return DB::transaction(function () use ($staff, $orderType, $lines) {
            $menuItems = MenuItem::with('category')
                ->whereIn('item_id', array_column($lines, 'item_id'))
                ->lockForUpdate()
                ->get()
                ->keyBy('item_id');

            $orderItems = [];
            $totalCents = 0;

            foreach ($lines as $index => $line) {
                $menuItem = $menuItems[$line['item_id']];

                if (! $menuItem->is_available || ! $menuItem->category->is_active) {
                    throw ValidationException::withMessages([
                        "items.$index.item_id" => "{$menuItem->name} is sold out.",
                    ]);
                }

                $unitCents = $this->toCents($menuItem->base_price);
                $lineCents = $unitCents * $line['quantity'];
                $totalCents += $lineCents;

                $orderItems[] = [
                    'item_id' => $menuItem->item_id,
                    'item_name' => $menuItem->name,
                    'unit_price_cents' => $unitCents,
                    'quantity' => $line['quantity'],
                    'line_total_cents' => $lineCents,
                ];
            }

            $order = Order::create([
                'order_number' => $this->nextOrderNumber(),
                'staff_id' => $staff->staff_id,
                'order_type' => $orderType,
                'status' => 'new',
                'total_cents' => $totalCents,
            ]);

            $order->items()->createMany($orderItems);

            return $order->load(['items', 'payment']);
        });
    }

    public function changeStatus(Order $order, string $status): Order
    {
        if (! $order->canMoveTo($status)) {
            $message = $status === 'cancelled'
                ? 'Only a new order can be cancelled.'
                : "A {$order->status} order cannot be marked {$status}.";

            throw ValidationException::withMessages(['status' => $message]);
        }

        // Payment comes first, then the order goes to the queue
        if ($status === 'preparing' && ! $order->isPaid()) {
            throw ValidationException::withMessages(['status' => 'This order is not paid yet.']);
        }

        $order->update(['status' => $status]);

        return $order->load(['items', 'payment']);
    }

    // "3.50" -> 350. Works on the text, so no decimal rounding mistakes.
    private function toCents(string $price): int
    {
        [$dollars, $cents] = array_pad(explode('.', $price), 2, '0');

        return (int) $dollars * 100 + (int) str_pad(substr($cents, 0, 2), 2, '0');
    }

    // Numbers start again each day: 20261226-001, 20261226-002...
    private function nextOrderNumber(): string
    {
        $prefix = now()->format('Ymd').'-';

        $last = Order::where('order_number', 'like', $prefix.'%')
            ->lockForUpdate()
            ->max('order_number');

        $next = $last ? (int) substr($last, strlen($prefix)) + 1 : 1;

        return $prefix.str_pad((string) $next, 3, '0', STR_PAD_LEFT);
    }
}
