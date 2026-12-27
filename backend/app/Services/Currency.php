<?php

namespace App\Services;

class Currency
{
    public static function khrPerUsd(): int
    {
        return (int) config('pos.khr_per_usd');
    }

    // USD cents -> riel, rounded to the nearest 100 riel (the smallest note)
    public static function centsToRiel(int $cents, ?int $rate = null): int
    {
        $riel = intdiv($cents * ($rate ?? self::khrPerUsd()) + 50, 100);

        return intdiv($riel + 50, 100) * 100;
    }

    // The amount to pay in a currency: cents for USD, riel for KHR
    public static function amountIn(string $currency, int $cents, ?int $rate = null): int
    {
        return $currency === 'KHR' ? self::centsToRiel($cents, $rate) : $cents;
    }
}
