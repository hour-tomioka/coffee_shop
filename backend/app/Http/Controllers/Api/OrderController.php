<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function __construct(private OrderService $orders) {}

    // The queue: paid orders that are new, preparing or ready, oldest first
    public function index(): JsonResponse
    {
        return response()->json(
            Order::with(['items', 'payment'])
                ->whereIn('status', Order::ACTIVE_STATUSES)
                ->whereHas('transactions', fn ($query) => $query->where('status', 'paid'))
                ->orderBy('created_at')
                ->orderBy('order_id')
                ->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order_type' => ['required', Rule::in(Order::TYPES)],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.item_id' => ['required', 'integer', 'distinct', 'exists:menu_items,item_id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        $order = $this->orders->create($request->user(), $data['order_type'], $data['items']);

        return response()->json($order, 201);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(array_keys(Order::NEXT_STATUSES))],
        ]);

        return response()->json($this->orders->changeStatus($order, $data['status']));
    }
}
