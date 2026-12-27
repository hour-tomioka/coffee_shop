<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Receipt;
use App\Services\ReceiptService;
use Illuminate\Http\JsonResponse;

class ReceiptController extends Controller
{
    public function __construct(private ReceiptService $receipts) {}

    // The receipt of a paid order. 404 if the order is not paid yet.
    public function show(Order $order): JsonResponse
    {
        $receipt = Receipt::where('order_id', $order->order_id)->first();

        if (! $receipt) {
            return response()->json(['message' => 'This order has no receipt yet. It is not paid.'], 404);
        }

        return response()->json($this->receipts->present($receipt));
    }

    // Count prints, so a second print can say "Reprint"
    public function printed(Receipt $receipt): JsonResponse
    {
        return response()->json($this->receipts->present($this->receipts->markPrinted($receipt)));
    }
}
