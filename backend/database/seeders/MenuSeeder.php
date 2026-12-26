<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\MenuItem;
use Illuminate\Database\Seeder;

class MenuSeeder extends Seeder
{
    public function run(): void
    {
        // Sample menu for development. Change the names and prices to match your shop.
        $menu = [
            'Coffee' => [
                ['CF001', 'Iced Latte', 3.00, 'drink', 5],
                ['CF002', 'Americano', 2.00, 'drink', 4],
                ['CF003', 'Cappuccino', 2.75, 'drink', 5],
            ],
            'Tea' => [
                ['TE001', 'Green Tea Latte', 3.00, 'drink', 5],
                ['TE002', 'Lemon Tea', 1.75, 'drink', 4],
            ],
            'Bakery' => [
                ['BK001', 'Butter Croissant', 2.25, 'food', 2],
            ],
        ];

        $order = 1;

        foreach ($menu as $categoryName => $items) {
            $category = Category::updateOrCreate(
                ['name' => $categoryName],
                ['display_order' => $order++, 'is_active' => true],
            );

            foreach ($items as [$code, $name, $price, $type, $minutes]) {
                MenuItem::updateOrCreate(['code' => $code], [
                    'category_id' => $category->category_id,
                    'name' => $name,
                    'base_price' => $price,
                    'item_type' => $type,
                    'est_prep_time_minutes' => $minutes,
                    'is_available' => true,
                ]);
            }
        }
    }
}