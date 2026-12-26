<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Category extends Model
{
    protected $primaryKey = 'category_id';

    protected $fillable = ['name', 'display_order', 'is_active'];

    // Default values, so the API returns them for a new category
    protected $attributes = ['display_order' => 0, 'is_active' => true];

    protected function casts(): array
    {
        return [
            'display_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    // Create the slug from the name. Khmer names use "category" instead.
    protected static function booted(): void
    {
        static::saving(function (Category $category) {
            if ($category->isDirty('name')) {
                $base = Str::slug($category->name) ?: 'category';
                $category->slug = $base.'-'.Str::lower(Str::random(6));
            }
        });
    }

    public function menuItems(): HasMany
    {
        return $this->hasMany(MenuItem::class, 'category_id', 'category_id');
    }
}