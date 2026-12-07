<?php

namespace Tests\Feature;

use App\Models\Kelas;
use App\Models\Progres;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KelasTest extends TestCase
{
    use RefreshDatabase;

    public function test_siswa_tidak_bisa_mengakses_api_guru(): void
    {
        $siswa = User::factory()->create(['peran' => 'siswa']);
        $this->actingAs($siswa)->getJson('/api/guru/kelas')->assertForbidden();
        $this->actingAs($siswa)->postJson('/api/guru/kelas', ['nama' => 'X TKJ 1'])->assertForbidden();
    }

    public function test_guru_membuat_kelas_siswa_gabung_dan_rekap_csv_tersedia(): void
    {
        $guru = User::factory()->create(['name' => 'Pak Budi', 'peran' => 'guru']);
        $buat = $this->actingAs($guru)
            ->postJson('/api/guru/kelas', ['nama' => 'X TKJ 1'])
            ->assertCreated();

        $kelasId = $buat->json('kelas.id');
        $kode = $buat->json('kelas.kode');
        $this->assertStringStartsWith('LK-', $kode);

        /* Siswa bergabung memakai kode huruf kecil (case-insensitive). */
        $siswa = User::factory()->create(['name' => 'Alya', 'email' => 'alya@siswa.logikaku.test', 'peran' => 'siswa']);
        $siswa->progres()->create(['modul' => 1, 'langkah' => 3, 'terakhir' => 9, 'terbaik' => 9, 'total' => 10]);

        $this->actingAs($siswa)
            ->postJson('/api/kelas/gabung', ['kode' => strtolower($kode)])
            ->assertOk()
            ->assertJsonPath('kelas.nama', 'X TKJ 1')
            ->assertJsonPath('akun.kelas.0.kode', $kode);

        /* Guru melihat detail kelas berisi Alya dan progres Modul 1 = 90%. */
        $this->actingAs($guru)
            ->getJson("/api/guru/kelas/{$kelasId}")
            ->assertOk()
            ->assertJsonPath('ringkasan.jumlahSiswa', 1)
            ->assertJsonPath('siswa.0.nama', 'Alya')
            ->assertJsonPath('siswa.0.lulus', 1)
            ->assertJsonPath('siswa.0.modul.0.persen', 90);

        /* Guru mengunduh CSV berisi header dan baris Alya. */
        $csv = $this->actingAs($guru)->get("/api/guru/kelas/{$kelasId}/csv");
        $csv->assertOk();
        $this->assertStringContainsString('text/csv', (string) $csv->headers->get('Content-Type'));
        $this->assertStringContainsString('Alya,alya@siswa.logikaku.test,90', $csv->getContent());
    }

    public function test_guru_lain_tidak_bisa_melihat_atau_ekspor_kelas_orang_lain(): void
    {
        $guru1 = User::factory()->create(['peran' => 'guru']);
        $guru2 = User::factory()->create(['peran' => 'guru']);
        $kelas = Kelas::create(['guru_id' => $guru1->id, 'nama' => 'X RPL 1', 'kode' => Kelas::buatKodeUnik()]);

        $this->actingAs($guru2)->getJson("/api/guru/kelas/{$kelas->id}")->assertForbidden();
        $this->actingAs($guru2)->get("/api/guru/kelas/{$kelas->id}/csv")->assertForbidden();
    }

    public function test_gabung_dengan_kode_salah_ditolak_422(): void
    {
        $siswa = User::factory()->create(['peran' => 'siswa']);
        $this->actingAs($siswa)
            ->postJson('/api/kelas/gabung', ['kode' => 'TIDAK-ADA'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['kode']);
    }
}
