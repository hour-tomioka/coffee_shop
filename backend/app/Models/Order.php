<?php

namespace App\Models;

use App\Services\Currency;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    public const TYPES = ['takeaway', 'dine_in'];

    // Orders the queue shows. Cancelled and completed orders are done.
    public const ACTIVE_STATUSES = ['new', 'preparing', 'ready'];

    // new -> preparing -> ready -> completed. Only a new order can be cancelled.
    public const NEXT_STATUSES = [
        'new' => ['preparing', 'cancelled'],
        'preparing' => ['ready'],
        'ready' => ['completed'],
        'completed' => [],
        'cancelled' => [],
    ];

    protected $primaryKey = 'order_id';

    protected $fillable = ['order_number', 'staff_id', 'order_type', 'status', 'total_cents'];

    protected $appends = ['amount_due'];

    protected function casts(): array
    {
        return [
            'staff_id' => 'integer',
            'total_cents' => 'integer',
        ];
    }

    public function canMoveTo(string $status): bool
    {
        return in_array($status, self::NEXT_STATUSES[$this->status] ?? [], true);
    }

    // What the customer must pay, in both currencies
    protected function amountDue(): Attribute
    {
        return Attribute::get(fn () => [
            'USD' => $this->total_cents,
            'KHR' => Currency::centsToRiel($this->total_cents),
            'khr_per_usd' => Currency::khrPerUsd(),
        ]);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class, 'order_id', 'order_id');
    }

    // The payment that paid this order, or null if it is not paid yet
    public function payment(): HasOne
    {
        return $this->hasOne(Transaction::class, 'order_id', 'order_id')
            ->where('status', 'paid')
            ->latestOfMany('transaction_id');
    }

    public function isPaid(): bool
    {
        return $this->transactions()->where('status', 'paid')->exists();
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class, 'order_id', 'order_id');
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'staff_id', 'staff_id');
    }
}
