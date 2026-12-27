<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\BakongClient;
use App\Services\SettingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function __construct(
        private SettingService $settings,
        private BakongClient $bakong,
    ) {}

    public function show(): JsonResponse
    {
        return response()->json($this->withKhqrStatus($this->settings->all()));
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'shop_name' => ['sometimes', 'required', 'string', 'max:60'],
            'receipt_footer' => ['sometimes', 'nullable', 'string', 'max:120'],
            'wifi_password' => ['sometimes', 'nullable', 'string', 'max:63'],
            'khr_per_usd' => ['sometimes', 'required', 'integer', 'min:1000', 'max:10000'],
            // KHQR limits: merchant name 25, city 15 characters
            'bakong_merchant_name' => ['sometimes', 'required', 'string', 'max:25'],
            'bakong_merchant_city' => ['sometimes', 'required', 'string', 'max:15'],
            'bakong_qr_minutes' => ['sometimes', 'required', 'integer', 'min:1', 'max:30'],
        ]);

        return response()->json($this->withKhqrStatus($this->settings->update($data)));
    }

    public function testBakong(): JsonResponse
    {
        return response()->json($this->bakong->testConnection());
    }

    // Shows if KHQR is set up, without the token or the full account ID
    private function withKhqrStatus(array $values): array
    {
        $account = (string) config('services.bakong.account_id');

        return [
            ...$values,
            'khqr' => [
                'configured' => $this->bakong->isConfigured(),
                'account_hint' => $account !== '' && str_contains($account, '@')
                    ? '…@'.substr(strrchr($account, '@'), 1)
                    : null,
                'test_mode' => (bool) config('services.bakong.test_mode'),
            ],
        ];
    }
}
