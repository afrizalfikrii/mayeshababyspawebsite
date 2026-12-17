<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Trusted Proxies
    |--------------------------------------------------------------------------
    |
    | Daftar IP atau rentang CIDR reverse proxy yang dipercaya untuk membaca
    | header X-Forwarded-* (IP asli klien). Pisahkan dengan koma jika >1.
    |
    */

    'proxies' => env('TRUSTED_PROXIES', '127.0.0.1'),

];
