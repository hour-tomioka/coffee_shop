<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    // KHQR payments. Get a token at https://api-bakong.nbc.gov.kh
    'bakong' => [
        'token' => env('BAKONG_TOKEN'),
        'account_id' => env('BAKONG_ACCOUNT_ID'), // like coffeeshop@aclb
        'merchant_name' => env('BAKONG_MERCHANT_NAME', 'Coffee Shop'),
        'merchant_city' => env('BAKONG_MERCHANT_CITY', 'Phnom Penh'),
        // true = Bakong's test server (sit-api-bakong.nbc.gov.kh)
        'test_mode' => (bool) env('BAKONG_TEST_MODE', false),
        // How long a QR can be paid before the cashier needs a new one
        'qr_minutes' => (int) env('BAKONG_QR_MINUTES', 5),
    ],

];
