<?php

use App\Http\Controllers\Api\AkunController;
use App\Http\Controllers\Api\KelasController;
use App\Http\Controllers\Api\ProgresController;
use App\Http\Controllers\Api\SandiController;
use Illuminate\Support\Facades\Route;

/* Satu halaman: semua layar digambar oleh public/js lewat rute hash (#/beranda, #/masuk, ...). */
Route::view('/', 'app');

/* API untuk tampilan. Ada di grup "web" supaya memakai sesi cookie dan token CSRF. */
Route::prefix('api')->group(function () {
    Route::post('/daftar', [AkunController::class, 'daftar'])->middleware('throttle:daftar');
    Route::post('/masuk', [AkunController::class, 'masuk'])->middleware('throttle:masuk');
    Route::post('/keluar', [AkunController::class, 'keluar']);
    Route::post('/lupa-sandi', [SandiController::class, 'lupa'])->middleware('throttle:lupa-sandi');
    Route::post('/sandi-baru', [SandiController::class, 'baru'])->middleware('throttle:sandi-baru');

    Route::middleware('auth')->group(function () {
        Route::get('/saya', [AkunController::class, 'saya']);
        Route::put('/profil', [AkunController::class, 'ubahProfil'])->middleware('throttle:ubah-profil');
        Route::put('/sandi', [AkunController::class, 'gantiSandi'])->middleware('throttle:ganti-sandi');
        Route::post('/progres/{modul}/langkah', [ProgresController::class, 'langkah'])->whereNumber('modul')->middleware('throttle:progres');
        Route::post('/progres/{modul}/kuis', [ProgresController::class, 'kuis'])->whereNumber('modul')->middleware('throttle:kuis');
        Route::post('/progres/{modul}/kuis/mulai', [ProgresController::class, 'mulai'])->whereNumber('modul')->middleware('throttle:mulai-kuis');
        Route::post('/progres/{modul}/kuis/periksa', [ProgresController::class, 'periksa'])->whereNumber('modul')->middleware('throttle:periksa-kuis');
        Route::post('/kelas/gabung', [KelasController::class, 'gabung'])->middleware('throttle:progres');

        Route::prefix('guru')->group(function () {
            Route::get('/kelas', [KelasController::class, 'daftar']);
            Route::post('/kelas', [KelasController::class, 'buat'])->middleware('throttle:ubah-profil');
            Route::get('/kelas/{kelas}', [KelasController::class, 'detail'])->whereNumber('kelas');
            Route::get('/kelas/{kelas}/csv', [KelasController::class, 'eksporCsv'])->whereNumber('kelas');
        });
    });
});
