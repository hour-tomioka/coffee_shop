<?php

return [

    // Riel for 1 US dollar. Used to show and take payment in KHR.
    'khr_per_usd' => (int) env('POS_KHR_PER_USD', 4100),

    // Printed at the top and bottom of every receipt
    'shop_name' => env('POS_SHOP_NAME', 'Coffee Shop'),
    'receipt_footer' => env('POS_RECEIPT_FOOTER', 'Thank you! See you again.'),
    // Leave empty to hide the WiFi line
    'wifi_password' => env('POS_WIFI_PASSWORD'),

];
