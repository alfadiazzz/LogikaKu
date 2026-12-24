<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HalamanTest extends TestCase
{
    use RefreshDatabase;

    public function test_halaman_utama_memuat_tampilan_dengan_mode_server(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertSee('<meta name="lk-api" content="/api">', false)
            ->assertSee('<meta name="csrf-token"', false)
            ->assertSee('js/status.js', false);
    }

    public function test_halaman_utama_punya_ikon_dan_pratinjau_tautan(): void
    {
        $this->get('/')
            ->assertSee('favicon.svg', false)
            ->assertSee('<meta property="og:image" content="'.url('/').'/og-image.png">', false);
        $this->assertFileExists(public_path('og-image.png'));
    }

    public function test_alamat_yang_tidak_ada_memakai_halaman_404_logikaku(): void
    {
        $this->get('/tidak-ada')
            ->assertNotFound()
            ->assertSee('Halaman tidak ditemukan')
            ->assertSee(url('/').'/#/beranda', false);
    }

    public function test_tamu_tidak_bisa_membaca_akun(): void
    {
        $this->getJson('/api/saya')->assertUnauthorized();
    }

    public function test_health_check_merespons_ok(): void
    {
        $this->get('/up')->assertOk();
    }

    public function test_health_check_gagal_saat_database_tidak_tersambung(): void
    {
        $asli = config('database.default');
        config(['app.debug' => false, 'database.default' => 'mati', 'database.connections.mati' => [
            'driver' => 'sqlite',
            'database' => '/tidak/ada/db.sqlite',
        ]]);

        $halaman = $this->get('/up');
        $json = $this->getJson('/up');
        /* RefreshDatabase membatalkan transaksi di database asli saat tes selesai. */
        config(['database.default' => $asli]);

        $halaman->assertStatus(500)->assertDontSee('/tidak/ada');
        $json->assertStatus(500)->assertExactJson(['status' => 'down']);
    }

    public function test_tokens_json_sinkron_dengan_palet_gelap_arang(): void
    {
        $tokens = json_decode(file_get_contents(base_path('design/tokens.json')), true, 512, JSON_THROW_ON_ERROR);
        $css = file_get_contents(public_path('css/tokens.css'));

        $this->assertSame('#111113', $tokens['color']['dark']['background']);
        $this->assertSame('#1A1A1E', $tokens['color']['dark']['surface']);
        $this->assertStringContainsString('--color-background: #111113;', $css);
        $this->assertStringContainsString('--color-surface: #1A1A1E;', $css);
    }

    public function test_berkas_pwa_manifest_dan_service_worker_siap(): void
    {
        $this->assertFileExists(public_path('sw.js'));
        $manifest = json_decode(file_get_contents(public_path('site.webmanifest')), true, 512, JSON_THROW_ON_ERROR);
        $this->assertSame('standalone', $manifest['display']);
    }

    public function test_deploy_vercel_mengirim_semua_alamat_ke_container(): void
    {
        $vercel = json_decode(file_get_contents(base_path('vercel.json')), true, 512, JSON_THROW_ON_ERROR);

        $this->assertSame('container', $vercel['services']['app']['runtime']);
        $this->assertFileExists(base_path($vercel['services']['app']['entrypoint']));
        $this->assertSame([['source' => '/(.*)', 'destination' => ['service' => 'app']]], $vercel['rewrites']);
    }
}
