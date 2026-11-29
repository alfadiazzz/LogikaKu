<?php

namespace Tests\Feature;

use App\Http\Controllers\Api\ProgresController;
use App\Models\User;
use Database\Seeders\SiswaContohSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SiswaContohTest extends TestCase
{
    use RefreshDatabase;

    public function test_data_contoh_mengikuti_aturan_progres(): void
    {
        foreach (SiswaContohSeeder::SISWA as [$nama, $modul]) {
            $this->assertLessThanOrEqual(ProgresController::JUMLAH_MODUL, count($modul), $nama);
            foreach ($modul as $i => [$langkah, $terakhir, $terbaik]) {
                $sebelumnyaLulus = $i === 0 || $modul[$i - 1][0] === 3;
                $this->assertTrue($sebelumnyaLulus, "$nama: modul ".($i + 1).' terbuka padahal modul sebelumnya belum lulus');
                $this->assertContains($langkah, [1, 2, 3], $nama);
                if ($terakhir === null) {
                    $this->assertNull($terbaik, $nama);
                    $this->assertNotSame(3, $langkah, "$nama: lulus tanpa nilai kuis");
                    continue;
                }
                $this->assertGreaterThanOrEqual($terakhir, $terbaik, "$nama modul ".($i + 1));
                $this->assertSame($terbaik >= 7, $langkah === 3, "$nama modul ".($i + 1).': status lulus tidak cocok dengan nilai terbaik');
            }
        }
    }

    public function test_seeder_bisa_dijalankan_berulang_dan_akun_bisa_masuk(): void
    {
        $seeder = new SiswaContohSeeder;
        $seeder->sandi = 'coba-sandi-123';
        $this->app->instance(SiswaContohSeeder::class, $seeder);
        $this->seed(SiswaContohSeeder::class);
        $this->seed(SiswaContohSeeder::class);

        $this->assertSame(15, User::where('email', 'like', '%@'.SiswaContohSeeder::DOMAIN)->count());
        $this->assertSame(10, User::firstWhere('email', 'rafi@'.SiswaContohSeeder::DOMAIN)->progres()->count());

        $this->postJson('/api/masuk', ['email' => 'nadia@siswa.logikaku.test', 'sandi' => 'coba-sandi-123'])
            ->assertOk()
            ->assertJsonPath('akun.progres.6.langkah', 3)
            ->assertJsonPath('akun.progres.7.terakhir', 5);
    }
}
