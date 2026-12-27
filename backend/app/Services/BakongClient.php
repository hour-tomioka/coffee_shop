<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use KHQR\BakongKHQR;
use KHQR\Config\Constants;
use KHQR\Exceptions\KHQRException;
use KHQR\Helpers\KHQRData;
use KHQR\Models\IndividualInfo;
use Symfony\Component\HttpKernel\Exception\HttpException;

class BakongClient
{
    public function isConfigured(): bool
    {
        return filled(config('services.bakong.token')) && filled(config('services.bakong.account_id'));
    }

    /**
     * Make a KHQR for one payment.
     *
     * @param  int  $amount  cents for USD, riel for KHR
     * @return array{qr: string, md5: string}
     */
    public function makeQr(int $amount, string $currency, string $billNumber, Carbon $expiresAt): array
    {
        try {
            $info = new IndividualInfo(
                bakongAccountID: config('services.bakong.account_id'),
                merchantName: config('services.bakong.merchant_name'),
                merchantCity: config('services.bakong.merchant_city'),
                currency: $currency === 'USD' ? KHQRData::CURRENCY_USD : KHQRData::CURRENCY_KHR,
                amount: $currency === 'USD' ? $amount / 100 : $amount,
                billNumber: $billNumber,
                expirationTimestamp: (string) $expiresAt->getTimestampMs(),
            );

            $data = BakongKHQR::generateIndividual($info)->data;
        } catch (KHQRException $e) {
            Log::warning('KHQR could not be made', ['error' => $e->getMessage()]);

            throw new HttpException(422, 'The KHQR could not be made. Check the BAKONG_ settings in .env.');
        }

        return ['qr' => $data['qr'], 'md5' => $data['md5']];
    }

    /**
     * Ask Bakong if a KHQR was paid.
     *
     * @return array{status: 'paid'|'pending'|'failed', hash?: string, amount?: float, currency?: string, to?: string}
     */
    public function checkPayment(string $md5): array
    {
        $base = config('services.bakong.test_mode')
            ? Constants::BAKONG_API_SIT_BASE_URL
            : Constants::BAKONG_API_BASE_URL;

        try {
            $response = Http::withToken(config('services.bakong.token'))
                ->acceptJson()
                ->timeout(10)
                ->post($base.'/v1/check_transaction_by_md5', ['md5' => $md5]);
        } catch (ConnectionException) {
            throw new HttpException(502, 'Cannot reach Bakong. Check the internet connection.');
        }

        if ($response->failed()) {
            // Save Bakong's answer (never the token) to find problems later
            Log::warning('Bakong check failed', [
                'http_status' => $response->status(),
                'error_code' => $response->json('errorCode'),
                'message' => $response->json('responseMessage'),
            ]);
        }

        if ($response->status() === 401 || $response->status() === 403) {
            throw new HttpException(502, 'Bakong refused the token. It may have expired: renew it at api-bakong.nbc.gov.kh.');
        }

        // Bakong's own server is down (error code 20). Not a problem in this app.
        if ($response->status() === 503 || $response->json('errorCode') === 20) {
            throw new HttpException(503, 'Bakong is down right now, so the payment cannot be confirmed yet. '
                .'If the customer already paid, keep this screen open: it will confirm when Bakong is back. '
                .'Otherwise take cash.');
        }

        if ($response->failed()) {
            throw new HttpException(502, 'Bakong is not answering right now. Please try again.');
        }

        $data = $response->json('data');

        if ($response->json('responseCode') === 0 && is_array($data)) {
            return [
                'status' => 'paid',
                'hash' => (string) ($data['hash'] ?? ''),
                'amount' => (float) ($data['amount'] ?? 0),
                'currency' => (string) ($data['currency'] ?? ''),
                'to' => (string) ($data['toAccountId'] ?? ''),
            ];
        }

        // Error code 3 means the payment was tried but failed
        if ($response->json('errorCode') === 3) {
            return ['status' => 'failed'];
        }

        // Not found yet: the customer has not paid
        return ['status' => 'pending'];
    }
}
