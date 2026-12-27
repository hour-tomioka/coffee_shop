<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    public const METHODS = ['cash', 'khqr'];

    public const CURRENCIES = ['USD', 'KHR'];

    protected $primaryKey = 'transaction_id';

    protected $fillable = [
        'order_id',
        'staff_id',
        'method',
        'currency',
        'amount',
        'received_amount',
        'change_amount',
        'exchange_rate',
        'status',
        'khqr_md5',
        'bakong_hash',
        'paid_at',
    ];

    protected $appends = ['expires_at'];

    protected function casts(): array
    {
        return [
            'order_id' => 'integer',
            'staff_id' => 'integer',
            'amount' => 'integer',
            'received_amount' => 'integer',
            'change_amount' => 'integer',
            'exchange_rate' => 'integer',
            'paid_at' => 'datetime',
        ];
    }

    // When a KHQR stops being payable. Cash has no end time.
    protected function expiresAt(): Attribute
    {
        return Attribute::get(fn () => $this->method === 'khqr' && $this->created_at
            ? $this->created_at->copy()->addMinutes(config('services.bakong.qr_minutes'))
            : null);
    }

    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->isPast();
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'order_id', 'order_id');
    }
}
