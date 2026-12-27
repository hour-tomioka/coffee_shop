<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Receipt extends Model
{
    protected $primaryKey = 'receipt_id';

    protected $fillable = ['order_id', 'transaction_id', 'receipt_number', 'print_count'];

    protected function casts(): array
    {
        return [
            'order_id' => 'integer',
            'transaction_id' => 'integer',
            'print_count' => 'integer',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'order_id', 'order_id');
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class, 'transaction_id', 'transaction_id');
    }
}
