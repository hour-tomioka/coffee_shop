<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MenuItem extends Model
{
    protected $primaryKey = 'item_id';

    protected $fillable = [
        'category_id',
        'code',
        'name',
        'picture_url',
        'base_price',
        'item_type',
        'est_prep_time_minutes',
        'is_available',
    ];

    protected function casts(): array
    {
        return [
            'category_id' => 'integer',
            'base_price' => 'decimal:2',
            'est_prep_time_minutes' => 'integer',
            'is_available' => 'boolean',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id', 'category_id');
    }
}