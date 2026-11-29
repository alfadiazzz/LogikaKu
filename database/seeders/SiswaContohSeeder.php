<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/*
 * Data contoh siswa untuk mencoba LogikaKu di database (lokal maupun Supabase).
 *
 *   php artisan db:seed --class=SiswaContohSeeder
 *
 * - 15 siswa fiktif dengan email berakhiran @siswa.logikaku.test (domain .test tidak pernah dipakai sungguhan).
 * - Progres mengikuti aturan aplikasi: modul terbuka berurutan, nilai 7 dari 10 ke atas meluluskan modul,
 *   "terbaik" tidak pernah lebih kecil dari "terakhir" pada skala yang sama.
 * - Kata sandi semua akun contoh diambil dari SANDI_SISWA_CONTOH di .env. Kalau kosong, dibuat acak
 *   dan ditampilkan sekali di terminal. Kata sandi tidak pernah ditulis di repo.
 * - Aman dijalankan berulang: akun dicari berdasarkan email, progres berdasarkan modul.
 */
class SiswaContohSeeder extends Seeder
{
    public const DOMAIN = 'siswa.logikaku.test';

    /*
     * Tiap siswa: nama, lalu daftar modul berurutan mulai Modul 1.
     * [langkah, terakhir, terbaik]  langkah: 1 materi, 2 latihan, 3 lulus kuis. Nilai dari 10 soal, null = belum kuis.
     */
    public const SISWA = [
        ['Rafi', [[3, 9, 9], [3, 8, 8], [3, 10, 10], [3, 7, 9], [3, 8, 8], [3, 9, 9], [3, 8, 9], [3, 10, 10], [3, 9, 9], [3, 8, 8]]],
        ['Nadia', [[3, 10, 10], [3, 9, 9], [3, 9, 10], [3, 8, 8], [3, 9, 9], [3, 7, 8], [2, 5, 5]]],
        ['Bagas', [[3, 8, 8], [3, 7, 7], [3, 8, 9], [2, null, null]]],
        ['Citra', [[3, 9, 9], [3, 10, 10], [3, 9, 9], [3, 9, 9], [3, 8, 9], [1, null, null]]],
        ['Fajar', [[3, 7, 7], [2, 4, 6]]],
        ['Ayu', [[3, 10, 10], [3, 10, 10], [3, 9, 10], [3, 10, 10], [3, 9, 9], [3, 10, 10], [3, 9, 9], [3, 8, 9]]],
        ['Galih', [[1, null, null]]],
        ['Salsa', [[3, 8, 9], [3, 7, 8], [3, 9, 9], [2, 6, 6]]],
        ['Yoga', [[3, 9, 9], [3, 8, 8], [2, null, null]]],
        ['Putri', [[3, 9, 10], [3, 9, 9], [3, 8, 8], [3, 9, 9], [3, 7, 7], [3, 8, 8], [3, 9, 9], [3, 7, 8], [3, 8, 8], [2, 6, 6]]],
        ['Arya', [[2, 5, 5]]],
        ['Laras', [[3, 8, 8], [3, 9, 9], [3, 7, 8], [3, 8, 8], [1, null, null]]],
        ['Bima', [[3, 7, 7], [3, 8, 8], [3, 6, 7], [3, 7, 7], [3, 8, 8], [3, 7, 7], [2, null, null]]],
        ['Intan', [[3, 10, 10], [3, 9, 9]]],
        ['Reza', []],
    ];

    /** Bisa diisi langsung (misalnya dari tes); kalau kosong dibaca dari SANDI_SISWA_CONTOH. */
    public ?string $sandi = null;

    public function run(): void
    {
        $sandi = $this->sandi ?: env('SANDI_SISWA_CONTOH');
        if (! $sandi) {
            $sandi = Str::password(12, symbols: false);
            $this->command?->warn('SANDI_SISWA_CONTOH kosong. Kata sandi acak untuk semua akun contoh: '.$sandi);
        }

        foreach (self::SISWA as [$nama, $modul]) {
            $user = User::updateOrCreate(
                ['email' => strtolower($nama).'@'.self::DOMAIN],
                ['name' => $nama, 'password' => $sandi],
            );

            $user->progres()->whereNotIn('modul', range(1, max(1, count($modul))))->delete();
            foreach ($modul as $i => [$langkah, $terakhir, $terbaik]) {
                $user->progres()->updateOrCreate(['modul' => $i + 1], [
                    'langkah' => $langkah,
                    'terakhir' => $terakhir,
                    'terbaik' => $terbaik,
                    'total' => $terakhir === null ? null : 10,
                ]);
            }
            if (! $modul) {
                $user->progres()->delete();
            }
        }

        $this->command?->info(count(self::SISWA).' siswa contoh siap (@'.self::DOMAIN.').');
    }
}
