<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

/*
 * Titik masuk Vercel Serverless Function untuk Laravel.
 * - Arahkan SCRIPT_NAME dan PHP_SELF ke /index.php agar prefiks /api tidak terpotong.
 * - Arahkan storage_path() dan cache Blade ke /tmp/storage karena filesystem Vercel read-only.
 */
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['PHP_SELF'] = '/index.php';

$storage = '/tmp/storage';
foreach ([
    $storage.'/framework/cache/data',
    $storage.'/framework/sessions',
    $storage.'/framework/views',
    $storage.'/logs',
    '/tmp/views',
] as $dir) {
    if (! is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
}

define('LARAVEL_START', microtime(true));

require __DIR__.'/../vendor/autoload.php';

/** @var Application $app */
$app = require_once __DIR__.'/../bootstrap/app.php';
$app->useStoragePath($storage);

$app->handleRequest(Request::capture());
