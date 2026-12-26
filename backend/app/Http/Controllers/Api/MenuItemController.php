<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MenuItemController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(MenuItem::orderBy('name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $menuItem = MenuItem::create($this->validated($request));

        return response()->json($menuItem, 201);
    }

    public function update(Request $request, MenuItem $menuItem): JsonResponse
    {
        $menuItem->update($this->validated($request, $menuItem));

        return response()->json($menuItem);
    }

    private function validated(Request $request, ?MenuItem $menuItem = null): array
    {
        $uniqueCode = Rule::unique('menu_items', 'code');

        if ($menuItem) {
            $uniqueCode->ignore($menuItem);
        }

        return $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,category_id'],
            'code' => ['required', 'string', 'max:20', $uniqueCode],
            'name' => ['required', 'string', 'max:100'],
            'picture_url' => ['nullable', 'url:http,https', 'max:255'],
            'base_price' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:9999.99'],
            'item_type' => ['required', Rule::in(['drink', 'food'])],
            'est_prep_time_minutes' => ['required', 'integer', 'min:0', 'max:120'],
            'is_available' => ['required', 'boolean'],
        ]);
    }
}