<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

class SettingService
{
    private const CACHE_KEY = 'pos.settings';

    // Each setting and the config value it replaces. The rest of the app
    // keeps reading config(), so it does not need to know about settings.
    // The Bakong token and account ID stay in .env only: they control
    // where the money goes, so they are never changed from the app.
    public const KEYS = [
        'shop_name' => ['config' => 'pos.shop_name', 'type' => 'string'],
        'receipt_footer' => ['config' => 'pos.receipt_footer', 'type' => 'string'],
        'wifi_password' => ['config' => 'pos.wifi_password', 'type' => 'string'],
        'khr_per_usd' => ['config' => 'pos.khr_per_usd', 'type' => 'int'],
        'bakong_merchant_name' => ['config' => 'services.bakong.merchant_name', 'type' => 'string'],
        'bakong_merchant_city' => ['config' => 'services.bakong.merchant_city', 'type' => 'string'],
        'bakong_qr_minutes' => ['config' => 'services.bakong.qr_minutes', 'type' => 'int'],
    ];

    // Put saved settings over the .env defaults. Runs on every request.
    public function applyToConfig(): void
    {
        try {
            $saved = Cache::rememberForever(self::CACHE_KEY, fn () => Setting::pluck('value', 'setting_key')->all());
        } catch (Throwable) {
            return; // No settings table yet (before migrate): use .env
        }

        foreach ($saved as $key => $value) {
            if (isset(self::KEYS[$key])) {
                config([self::KEYS[$key]['config'] => $this->cast($key, $value)]);
            }
        }
    }

    // Current values, saved or from .env
    public function all(): array
    {
        $values = [];
        foreach (self::KEYS as $key => $info) {
            $values[$key] = config($info['config']);
        }

        return $values;
    }

    public function update(array $values): array
    {
        DB::transaction(function () use ($values) {
            foreach ($values as $key => $value) {
                if (! isset(self::KEYS[$key])) {
                    continue;
                }
                Setting::updateOrCreate(['setting_key' => $key], ['value' => $value === null ? null : (string) $value]);
                config([self::KEYS[$key]['config'] => $this->cast($key, $value)]);
            }
        });

        Cache::forget(self::CACHE_KEY);

        return $this->all();
    }

    private function cast(string $key, mixed $value): mixed
    {
        if ($value === null || $value === '') {
            return self::KEYS[$key]['type'] === 'int' ? null : $value;
        }

        return self::KEYS[$key]['type'] === 'int' ? (int) $value : (string) $value;
    }
}
