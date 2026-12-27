<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DashboardController extends Controller
{
    public function __construct(private DashboardService $dashboard) {}

    // ?period=today (default), 7d or 30d
    public function show(Request $request): JsonResponse
    {
        $data = $request->validate([
            'period' => ['nullable', Rule::in(DashboardService::PERIODS)],
        ]);

        return response()->json($this->dashboard->summary($data['period'] ?? 'today'));
    }
}
