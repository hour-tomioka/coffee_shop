<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            Category::orderBy('display_order')->orderBy('name')->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $category = Category::create($this->validated($request));

        return response()->json($category, 201);
    }

    public function update(Request $request, Category $category): JsonResponse
    {
        $category->update($this->validated($request, $category));

        return response()->json($category);
    }

    private function validated(Request $request, ?Category $category = null): array
    {
        $uniqueName = Rule::unique('categories', 'name');

        if ($category) {
            $uniqueName->ignore($category);
        }

        return $request->validate([
            'name' => ['required', 'string', 'max:100', $uniqueName],
            'display_order' => ['required', 'integer', 'min:0'],
            'is_active' => ['required', 'boolean'],
        ]);
    }
}