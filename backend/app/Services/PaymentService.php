<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Staff;
use App\Models\Transaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class PaymentService
{
    public function __construct(
        private BakongClient $bakong,
        private ReceiptService $receipts,
    ) {}

    /**
     * Take cash. $received is in cents for USD and riel for KHR.
     */
    public function payCash(Order $order, Staff $staff, string $currency, int $received): Transaction
    {
        return DB::transaction(function () use ($order, $staff, $currency, $received) {
            $order = $this->lockPayableOrder($order);

            $rate = Currency::khrPerUsd();
            $amount = Currency::amountIn($currency, $order->total_cents, $rate);

            if ($received < $amount) {
                throw ValidationException::withMessages([
                    'received_amount' => 'The cash received is less than the total.',
                ]);
            }

            // A QR shown before is no longer needed
            $this->expirePendingQrs($order);

            $transaction = $order->transactions()->create([
                'staff_id' => $staff->staff_id,
                'method' => 'cash',
                'currency' => $currency,
                'amount' => $amount,
                'received_amount' => $received,
                'change_amount' => $received - $amount,
                'exchange_rate' => $rate,
                'status' => 'paid',
                'paid_at' => now(),
            ]);

            $this->receipts->issueFor($transaction);

            return $transaction;
        });
    }

    /**
     * Make a KHQR for the order. Returns the transaction and the QR text.
     *
     * @return array{transaction: Transaction, qr: string}
     */
    public function startKhqr(Order $order, Staff $staff, string $currency): array
    {
        if (! $this->bakong->isConfigured()) {
            throw ValidationException::withMessages([
                'method' => 'KHQR is not set up yet. Add BAKONG_TOKEN and BAKONG_ACCOUNT_ID to the backend .env file.',
            ]);
        }

        return DB::transaction(function () use ($order, $staff, $currency) {
            $order = $this->lockPayableOrder($order);

            // Only one QR works at a time for an order
            $this->expirePendingQrs($order);

            $rate = Currency::khrPerUsd();
            $amount = Currency::amountIn($currency, $order->total_cents, $rate);
            $expiresAt = now()->addMinutes(config('services.bakong.qr_minutes'));

            $qr = $this->bakong->makeQr($amount, $currency, $order->order_number, $expiresAt);

            $transaction = $order->transactions()->create([
                'staff_id' => $staff->staff_id,
                'method' => 'khqr',
                'currency' => $currency,
                'amount' => $amount,
                'exchange_rate' => $rate,
                'status' => 'pending',
                'khqr_md5' => $qr['md5'],
            ]);

            return ['transaction' => $transaction, 'qr' => $qr['qr']];
        });
    }

    /**
     * Ask Bakong about a waiting KHQR and save the answer.
     */
    public function refreshKhqr(Transaction $transaction): Transaction
    {
        if ($transaction->method !== 'khqr' || $transaction->status !== 'pending') {
            return $transaction;
        }

        // Ask Bakong first, even after the end time, in case the
        // customer paid in the last second
        $result = $this->bakong->checkPayment($transaction->khqr_md5);

        return DB::transaction(function () use ($transaction, $result) {
            $transaction = Transaction::lockForUpdate()->findOrFail($transaction->transaction_id);

            if ($transaction->status !== 'pending') {
                return $transaction; // Another request already saved it
            }

            if ($result['status'] === 'paid') {
                if (! $this->matchesTransaction($transaction, $result)) {
                    Log::warning('KHQR payment does not match the order', [
                        'transaction_id' => $transaction->transaction_id,
                        'bakong' => $result,
                    ]);
                    $transaction->update(['status' => 'failed']);

                    return $transaction;
                }

                $transaction->update([
                    'status' => 'paid',
                    'bakong_hash' => $result['hash'],
                    'paid_at' => now(),
                ]);

                $this->receipts->issueFor($transaction);
            } elseif ($result['status'] === 'failed') {
                $transaction->update(['status' => 'failed']);
            } elseif ($transaction->isExpired()) {
                $transaction->update(['status' => 'expired']);
            }

            return $transaction;
        });
    }

    // Bakong must report the same amount, currency and shop account
    private function matchesTransaction(Transaction $transaction, array $result): bool
    {
        $paid = $transaction->currency === 'USD'
            ? (int) round($result['amount'] * 100)
            : (int) round($result['amount']);

        $account = config('services.bakong.account_id');

        return $paid === $transaction->amount
            && strtoupper($result['currency']) === $transaction->currency
            && ($result['to'] === '' || strcasecmp($result['to'], $account) === 0);
    }

    private function lockPayableOrder(Order $order): Order
    {
        $order = Order::lockForUpdate()->findOrFail($order->order_id);

        if ($order->status === 'cancelled') {
            throw ValidationException::withMessages(['order' => 'This order was cancelled.']);
        }

        if ($order->isPaid()) {
            throw ValidationException::withMessages(['order' => 'This order is already paid.']);
        }

        return $order;
    }

    private function expirePendingQrs(Order $order): void
    {
        $order->transactions()
            ->where('method', 'khqr')
            ->where('status', 'pending')
            ->update(['status' => 'expired']);
    }
}
