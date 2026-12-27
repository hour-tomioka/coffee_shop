<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class DashboardService
{
    public const PERIODS = ['today', '7d', '30d'];

    // Shop hours shown on the "today" chart, even when no sales yet
    private const OPEN_HOUR = 6;

    private const CLOSE_HOUR = 22;

    public function summary(string $period): array
    {
        [$from, $to] = $this->range($period);
        $length = $from->diffInSeconds($to);
        $previousFrom = $from->copy()->subSeconds((int) ceil($length));

        $orders = $this->salesQuery($from, $to)->with(['items', 'payment'])->get();
        $previous = $this->salesQuery($previousFrom, $from)->withSum('items', 'quantity')->get();

        return [
            'period' => $period,
            'from' => $from->toIso8601String(),
            'to' => $to->toIso8601String(),
            'kpis' => [
                ...$this->totals($orders->sum('total_cents'), $orders->count(), $this->itemsSold($orders)),
                'cancelled' => Order::whereBetween('created_at', [$from, $to])->where('status', 'cancelled')->count(),
                'previous' => $this->totals(
                    $previous->sum('total_cents'),
                    $previous->count(),
                    (int) $previous->sum('items_sum_quantity'),
                ),
            ],
            'sales' => $period === 'today'
                ? $this->salesByHour($orders, $from)
                : $this->salesByDay($orders, $from, $to),
            'payments' => $this->byPaymentMethod($orders),
            'order_types' => [
                'takeaway' => $orders->where('order_type', 'takeaway')->count(),
                'dine_in' => $orders->where('order_type', 'dine_in')->count(),
            ],
            'top_items' => $this->topItems($from, $to),
            'queue' => $this->queueNow(),
            'recent_orders' => $this->recentOrders(),
        ];
    }

    /** @return array{0: Carbon, 1: Carbon} */
    private function range(string $period): array
    {
        $to = now();

        return match ($period) {
            '7d' => [now()->subDays(6)->startOfDay(), $to],
            '30d' => [now()->subDays(29)->startOfDay(), $to],
            default => [now()->startOfDay(), $to],
        };
    }

    // Sales = paid orders that were not cancelled
    private function salesQuery(Carbon $from, Carbon $to): Builder
    {
        return Order::query()
            ->where('created_at', '>=', $from)
            ->where('created_at', '<', $to)
            ->where('status', '!=', 'cancelled')
            ->whereHas('transactions', fn (Builder $query) => $query->where('status', 'paid'));
    }

    private function totals(int $revenueCents, int $orders, int $itemsSold): array
    {
        return [
            'revenue_cents' => $revenueCents,
            'orders' => $orders,
            // Whole cents, rounded once
            'avg_order_cents' => $orders > 0 ? intdiv($revenueCents + intdiv($orders, 2), $orders) : 0,
            'items_sold' => $itemsSold,
        ];
    }

    private function itemsSold(Collection $orders): int
    {
        return (int) $orders->sum(fn (Order $order) => $order->items->sum('quantity'));
    }

    private function salesByHour(Collection $orders, Carbon $day): array
    {
        $byHour = $orders->groupBy(fn (Order $order) => (int) $order->created_at->format('G'));

        $hours = $byHour->keys()->all();
        $first = min([self::OPEN_HOUR, ...$hours]);
        $last = max([self::CLOSE_HOUR, ...$hours]);

        $buckets = [];
        for ($hour = $first; $hour <= $last; $hour++) {
            $group = $byHour->get($hour, collect());
            $buckets[] = [
                'label' => sprintf('%02d:00', $hour),
                'start' => $day->copy()->setTime($hour, 0)->toIso8601String(),
                'revenue_cents' => (int) $group->sum('total_cents'),
                'orders' => $group->count(),
            ];
        }

        return $buckets;
    }

    private function salesByDay(Collection $orders, Carbon $from, Carbon $to): array
    {
        $byDay = $orders->groupBy(fn (Order $order) => $order->created_at->toDateString());

        $buckets = [];
        for ($day = $from->copy(); $day->lte($to); $day->addDay()) {
            $group = $byDay->get($day->toDateString(), collect());
            $buckets[] = [
                'label' => $day->format('j M'),
                'start' => $day->toIso8601String(),
                'revenue_cents' => (int) $group->sum('total_cents'),
                'orders' => $group->count(),
            ];
        }

        return $buckets;
    }

    // Split by how the order was paid. Uses the order total in USD cents,
    // so cash in riel and KHQR in dollars add up the same way.
    private function byPaymentMethod(Collection $orders): array
    {
        $result = [];
        foreach (['cash', 'khqr'] as $method) {
            $group = $orders->filter(fn (Order $order) => $order->payment?->method === $method);
            $result[$method] = [
                'orders' => $group->count(),
                'revenue_cents' => (int) $group->sum('total_cents'),
                'usd' => $group->filter(fn (Order $order) => $order->payment->currency === 'USD')->count(),
                'khr' => $group->filter(fn (Order $order) => $order->payment->currency === 'KHR')->count(),
            ];
        }

        return $result;
    }

    private function topItems(Carbon $from, Carbon $to): array
    {
        return OrderItem::query()
            ->whereIn('order_id', $this->salesQuery($from, $to)->select('order_id'))
            ->selectRaw('item_name, SUM(quantity) as quantity, SUM(line_total_cents) as revenue_cents')
            ->groupBy('item_name')
            ->orderByDesc('quantity')
            ->orderByDesc('revenue_cents')
            ->limit(5)
            ->get()
            ->map(fn ($row) => [
                'item_name' => $row->item_name,
                'quantity' => (int) $row->quantity,
                'revenue_cents' => (int) $row->revenue_cents,
            ])
            ->all();
    }

    // Paid orders waiting in the queue right now, from any day
    private function queueNow(): array
    {
        $counts = Order::whereIn('status', Order::ACTIVE_STATUSES)
            ->whereHas('transactions', fn (Builder $query) => $query->where('status', 'paid'))
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return collect(Order::ACTIVE_STATUSES)
            ->mapWithKeys(fn (string $status) => [$status => (int) ($counts[$status] ?? 0)])
            ->all();
    }

    private function recentOrders(): array
    {
        return Order::with('payment')
            ->where(fn (Builder $query) => $query
                ->whereHas('transactions', fn (Builder $q) => $q->where('status', 'paid'))
                ->orWhere('status', 'cancelled'))
            ->latest('created_at')
            ->latest('order_id')
            ->limit(8)
            ->get()
            ->map(fn (Order $order) => [
                'order_id' => $order->order_id,
                'order_number' => $order->order_number,
                'order_type' => $order->order_type,
                'status' => $order->status,
                'total_cents' => $order->total_cents,
                'method' => $order->payment?->method,
                'created_at' => $order->created_at->toIso8601String(),
            ])
            ->all();
    }
}
