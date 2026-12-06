<?php

/*
 * Titik masuk Vercel Serverless Function untuk Laravel.
 * Sistem berkas di Vercel bersifat read-only, sehingga cache dan hasil
 * kompilasi Blade diarahkan ke /tmp sebelum aplikasi dijalankan.
 */
foreach ([
    '/tmp/views',
    '/tmp/storage/framework/cache',
    '/tmp/storage/framework/sessions',
    '/tmp/storage/framework/views',
] as $dir) {
    if (! is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
}

require __DIR__.'/../public/index.php';
