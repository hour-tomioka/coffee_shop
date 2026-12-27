<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Transaction;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PaymentController extends Controller
{
    public function __construct(private PaymentService $payments) {}

    // received_amount: cents for USD, riel for KHR
    public function cash(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'currency' => ['required', Rule::in(Transaction::CURRENCIES)],
            'received_amount' => ['required', 'integer', 'min:1', 'max:1000000000'],
        ]);

        $transaction = $this->payments->payCash(
            $order,
            $request->user(),
            $data['currency'],
            $data['received_amount'],
        );

        return response()->json($transaction, 201);
    }

    public function khqr(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'currency' => ['required', Rule::in(Transaction::CURRENCIES)],
        ]);

        $result = $this->payments->startKhqr($order, $request->user(), $data['currency']);

        // The QR text is only sent here. It is not saved.
        return response()->json([...$result['transaction']->toArray(), 'qr' => $result['qr']], 201);
    }

    // The payment screen asks this every few seconds while the QR is shown
    public function show(Transaction $transaction): JsonResponse
    {
        return response()->json($this->payments->refreshKhqr($transaction));
    }
}
