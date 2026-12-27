<?php

namespace App\Services;

use App\Models\Receipt;
use App\Models\Transaction;

class ReceiptService
{
    // Make the receipt for a paid transaction. Call it inside the same
    // database transaction that marks the payment as paid.
    public function issueFor(Transaction $transaction): Receipt
    {
        return Receipt::firstOrCreate(
            ['order_id' => $transaction->order_id],
            [
                'transaction_id' => $transaction->transaction_id,
                'receipt_number' => $this->nextReceiptNumber(),
            ],
        );
    }

    // Everything the receipt page needs to show and print
    public function present(Receipt $receipt): array
    {
        $receipt->loadMissing(['order.items', 'order.staff', 'transaction']);
        $order = $receipt->order;
        $payment = $receipt->transaction;

        return [
            'receipt_id' => $receipt->receipt_id,
            'receipt_number' => $receipt->receipt_number,
            'print_count' => $receipt->print_count,
            'issued_at' => $receipt->created_at,
            'shop' => [
                'name' => config('pos.shop_name'),
                'footer' => config('pos.receipt_footer'),
                'wifi_password' => config('pos.wifi_password'),
            ],
            'cashier' => $order->staff?->full_name,
            'order' => [
                'order_id' => $order->order_id,
                'order_number' => $order->order_number,
                'order_type' => $order->order_type,
                'total_cents' => $order->total_cents,
                'items' => $order->items->map(fn ($line) => [
                    'item_name' => $line->item_name,
                    'quantity' => $line->quantity,
                    'unit_price_cents' => $line->unit_price_cents,
                    'line_total_cents' => $line->line_total_cents,
                ])->all(),
            ],
            'payment' => [
                'method' => $payment->method,
                'currency' => $payment->currency,
                'amount' => $payment->amount,
                'received_amount' => $payment->received_amount,
                'change_amount' => $payment->change_amount,
                'exchange_rate' => $payment->exchange_rate,
                // Bakong reference, so a customer's bank app can be matched
                'bakong_ref' => $payment->bakong_hash ? substr($payment->bakong_hash, 0, 8) : null,
                'paid_at' => $payment->paid_at,
            ],
            // Both amounts, at the rate used for this payment
            'total' => [
                'USD' => $order->total_cents,
                'KHR' => Currency::centsToRiel($order->total_cents, $payment->exchange_rate),
            ],
        ];
    }

    public function markPrinted(Receipt $receipt): Receipt
    {
        $receipt->increment('print_count');

        return $receipt;
    }

    // Numbers start again each day: R20261227-001, R20261227-002...
    private function nextReceiptNumber(): string
    {
        $prefix = 'R'.now()->format('Ymd').'-';

        $last = Receipt::where('receipt_number', 'like', $prefix.'%')
            ->lockForUpdate()
            ->max('receipt_number');

        $next = $last ? (int) substr($last, strlen($prefix)) + 1 : 1;

        return $prefix.str_pad((string) $next, 3, '0', STR_PAD_LEFT);
    }
}
