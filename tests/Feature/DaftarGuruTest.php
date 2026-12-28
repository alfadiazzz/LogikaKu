<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class DaftarGuruTest extends TestCase
{
    use RefreshDatabase;

    private const KODE = 'kode-uji-hanya-untuk-tes';

    private function daftar(array $isi): TestResponse
    {
        return $this->postJson('/api/daftar', $isi + ['nama' => 'Bu Sari', 'email' => 'sari@guru.logikaku.test', 'sandi' => 'sandiguru123']);
    }

    public function test_kode_undangan_yang_benar_membuat_akun_guru(): void
    {
        config(['guru.kode_undangan' => self::KODE]);

        $this->daftar(['peran' => 'guru', 'kode_guru' => ' '.self::KODE.' '])
            ->assertCreated()->assertJsonPath('akun.peran', 'guru');
    }

    public function test_kode_undangan_kosong_atau_salah_tidak_membuat_akun(): void
    {
        config(['guru.kode_undangan' => self::KODE]);

        foreach ([[], ['kode_guru' => ''], ['kode_guru' => 'salah'], ['kode_guru' => [self::KODE]]] as $isi) {
            $this->daftar(['peran' => 'guru'] + $isi)->assertStatus(422)->assertJsonValidationErrors(['kode_guru']);
        }

        $this->assertDatabaseCount('users', 0);
        $this->assertGuest();
    }

    public function test_pendaftaran_guru_tertutup_kalau_kode_belum_diatur_di_server(): void
    {
        foreach ([null, '', '  '] as $kosong) {
            config(['guru.kode_undangan' => $kosong]);
            foreach (['', '  ', 'apa saja'] as $kode) {
                $this->daftar(['peran' => 'guru', 'kode_guru' => $kode])->assertStatus(422)->assertJsonValidationErrors(['kode_guru']);
            }
        }

        $this->assertDatabaseCount('users', 0);
    }

    public function test_siswa_mendaftar_tanpa_kode_dan_tidak_menjadi_guru_walau_mengirim_kode(): void
    {
        config(['guru.kode_undangan' => self::KODE]);

        $this->daftar(['kode_guru' => self::KODE])->assertCreated()->assertJsonPath('akun.peran', 'siswa');
    }

    public function test_guru_lama_tetap_bisa_masuk_tanpa_kode(): void
    {
        config(['guru.kode_undangan' => self::KODE]);
        $guru = User::factory()->create(['peran' => 'guru', 'password' => 'sandiguru123']);

        $this->postJson('/api/masuk', ['email' => $guru->email, 'sandi' => 'sandiguru123'])
            ->assertOk()->assertJsonPath('akun.peran', 'guru');
    }
}
