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
            ->postJson('/api/kelas/gabung', ['kode' => strtolower($kode), 'setuju' => true])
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
            ->postJson('/api/kelas/gabung', ['kode' => 'TIDAK-ADA', 'setuju' => true])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['kode']);
    }

    private function kelas(array $isi = []): Kelas
    {
        $guru = User::factory()->create(['name' => 'Pak Budi', 'peran' => 'guru']);

        return Kelas::create($isi + ['guru_id' => $guru->id, 'nama' => 'X TKJ 1', 'kode' => Kelas::buatKodeUnik()]);
    }

    private function anggota(Kelas $kelas, array $isi = []): User
    {
        $siswa = User::factory()->create($isi + ['peran' => 'siswa']);
        $siswa->kelasDiikuti()->attach($kelas->id);

        return $siswa;
    }

    /* ---------- Pratinjau dan persetujuan sebelum bergabung ---------- */

    public function test_pratinjau_menampilkan_kelas_dan_guru_tanpa_mendaftarkan_siswa(): void
    {
        $kelas = $this->kelas();
        $siswa = User::factory()->create(['peran' => 'siswa']);

        $this->actingAs($siswa)->postJson('/api/kelas/pratinjau', ['kode' => strtolower($kelas->kode)])
            ->assertOk()
            ->assertExactJson(['kelas' => ['nama' => 'X TKJ 1', 'guru' => 'Pak Budi', 'sudahGabung' => false]]);

        $this->assertDatabaseCount('anggota_kelas', 0);
    }

    public function test_pratinjau_memberi_tahu_kalau_siswa_sudah_bergabung(): void
    {
        $kelas = $this->kelas();
        $this->actingAs($this->anggota($kelas))->postJson('/api/kelas/pratinjau', ['kode' => $kelas->kode])
            ->assertOk()->assertJsonPath('kelas.sudahGabung', true);
    }

    public function test_pratinjau_kode_salah_ditolak_422(): void
    {
        $this->actingAs(User::factory()->create(['peran' => 'siswa']))
            ->postJson('/api/kelas/pratinjau', ['kode' => 'LK-SALAH'])
            ->assertStatus(422)->assertJsonValidationErrors(['kode']);
    }

    public function test_gabung_tanpa_persetujuan_ditolak(): void
    {
        $kelas = $this->kelas();
        $siswa = User::factory()->create(['peran' => 'siswa']);

        $this->actingAs($siswa)->postJson('/api/kelas/gabung', ['kode' => $kelas->kode])
            ->assertStatus(422)->assertJsonValidationErrors(['setuju']);

        $this->assertDatabaseCount('anggota_kelas', 0);
    }

    public function test_guru_tidak_bisa_menjadi_anggota_kelas(): void
    {
        $kelas = $this->kelas();
        $guruLain = User::factory()->create(['peran' => 'guru']);

        foreach ([$kelas->guru, $guruLain] as $guru) {
            $this->actingAs($guru)->postJson('/api/kelas/pratinjau', ['kode' => $kelas->kode])->assertForbidden();
            $this->actingAs($guru)->postJson('/api/kelas/gabung', ['kode' => $kelas->kode, 'setuju' => true])->assertForbidden();
        }

        $this->assertDatabaseCount('anggota_kelas', 0);
    }

    public function test_guru_yang_terlanjur_menjadi_anggota_tidak_dihitung_sebagai_siswa(): void
    {
        $kelas = $this->kelas();
        $this->anggota($kelas, ['name' => 'Alya']);
        $this->anggota($kelas, ['name' => 'Guru Lain', 'peran' => 'guru']);

        $this->actingAs($kelas->guru)->getJson("/api/guru/kelas/{$kelas->id}")
            ->assertJsonPath('ringkasan.jumlahSiswa', 1)
            ->assertJsonPath('siswa.0.nama', 'Alya');
        $this->actingAs($kelas->guru)->getJson('/api/guru/kelas')->assertJsonPath('kelas.0.jumlahSiswa', 1);
    }

    /* ---------- Keluar dan mengeluarkan ---------- */

    public function test_siswa_keluar_kelas_dan_guru_tidak_lagi_melihat_datanya(): void
    {
        $kelas = $this->kelas();
        $siswa = $this->anggota($kelas);
        $siswa->progres()->create(['modul' => 1, 'langkah' => 3, 'terakhir' => 9, 'terbaik' => 9, 'total' => 10]);
        $teman = $this->anggota($kelas, ['name' => 'Teman']);

        $this->actingAs($siswa)->deleteJson("/api/kelas/{$kelas->id}/keanggotaan")
            ->assertOk()
            ->assertJsonPath('akun.kelas', [])
            ->assertJsonPath('akun.progres.1.terbaik', 9);

        $this->actingAs($kelas->guru)->getJson("/api/guru/kelas/{$kelas->id}")
            ->assertJsonCount(1, 'siswa')
            ->assertJsonPath('siswa.0.id', $teman->id);
    }

    public function test_keluar_dari_kelas_yang_tidak_diikuti_ditolak_404(): void
    {
        $kelas = $this->kelas();
        $this->anggota($kelas);

        $this->actingAs(User::factory()->create(['peran' => 'siswa']))
            ->deleteJson("/api/kelas/{$kelas->id}/keanggotaan")->assertNotFound();

        $this->assertDatabaseCount('anggota_kelas', 1);
    }

    public function test_guru_mengeluarkan_satu_siswa_dan_mendapat_rekap_terbaru(): void
    {
        $kelas = $this->kelas();
        $siswa = $this->anggota($kelas);
        $teman = $this->anggota($kelas);

        $this->actingAs($kelas->guru)->deleteJson("/api/guru/kelas/{$kelas->id}/siswa/{$siswa->id}")
            ->assertOk()
            ->assertJsonPath('ringkasan.jumlahSiswa', 1)
            ->assertJsonPath('siswa.0.id', $teman->id);

        $this->assertDatabaseHas('users', ['id' => $siswa->id]);
    }

    public function test_guru_mengeluarkan_siswa_kelas_lain_ditolak_404(): void
    {
        $kelas = $this->kelas();
        $kelasLain = $this->kelas();
        $siswaLain = $this->anggota($kelasLain);

        $this->actingAs($kelas->guru)->deleteJson("/api/guru/kelas/{$kelas->id}/siswa/{$siswaLain->id}")->assertNotFound();

        $this->assertDatabaseCount('anggota_kelas', 1);
    }

    /* ---------- Ganti nama dan kode ---------- */

    public function test_guru_mengganti_nama_kelas(): void
    {
        $kelas = $this->kelas();

        $this->actingAs($kelas->guru)->putJson("/api/guru/kelas/{$kelas->id}", ['nama' => ' X RPL 2 '])
            ->assertOk()->assertJsonPath('kelas.nama', 'X RPL 2')->assertJsonPath('kelas.kode', $kelas->kode);

        $this->assertSame('X RPL 2', $kelas->fresh()->nama);
    }

    public function test_nama_kelas_kosong_atau_terlalu_panjang_ditolak(): void
    {
        $kelas = $this->kelas();

        foreach (['', '   ', str_repeat('a', 81)] as $nama) {
            $this->actingAs($kelas->guru)->putJson("/api/guru/kelas/{$kelas->id}", ['nama' => $nama])
                ->assertStatus(422)->assertJsonValidationErrors(['nama']);
        }

        $this->assertSame('X TKJ 1', $kelas->fresh()->nama);
    }

    public function test_ganti_kode_mematikan_kode_lama_tanpa_mengeluarkan_siswa(): void
    {
        $kelas = $this->kelas();
        $lama = $kelas->kode;
        $this->anggota($kelas);

        $baru = $this->actingAs($kelas->guru)->postJson("/api/guru/kelas/{$kelas->id}/kode")
            ->assertOk()->assertJsonPath('kelas.jumlahSiswa', 1)->json('kelas.kode');

        $this->assertNotSame($lama, $baru);
        $siswa = User::factory()->create(['peran' => 'siswa']);
        $this->actingAs($siswa)->postJson('/api/kelas/gabung', ['kode' => $lama, 'setuju' => true])->assertStatus(422);
        $this->actingAs($siswa)->postJson('/api/kelas/gabung', ['kode' => $baru, 'setuju' => true])->assertOk();
    }

    /* ---------- Hak akses pengelolaan kelas ---------- */

    public function test_siswa_guru_lain_dan_tamu_tidak_bisa_mengelola_kelas(): void
    {
        $kelas = $this->kelas();
        $siswa = $this->anggota($kelas);
        $kode = $kelas->kode;
        $aksi = [
            ['putJson', "/api/guru/kelas/{$kelas->id}", ['nama' => 'Dibajak']],
            ['postJson', "/api/guru/kelas/{$kelas->id}/kode", []],
            ['deleteJson', "/api/guru/kelas/{$kelas->id}/siswa/{$siswa->id}", []],
        ];

        foreach ($aksi as [$metode, $alamat, $isi]) {
            $this->$metode($alamat, $isi)->assertUnauthorized();
        }
        $this->deleteJson("/api/kelas/{$kelas->id}/keanggotaan")->assertUnauthorized();
        $this->postJson('/api/kelas/pratinjau', ['kode' => $kode])->assertUnauthorized();

        foreach ([$siswa, User::factory()->create(['peran' => 'guru'])] as $orang) {
            foreach ($aksi as [$metode, $alamat, $isi]) {
                $this->actingAs($orang)->$metode($alamat, $isi)->assertForbidden();
            }
        }

        $this->assertSame(['X TKJ 1', $kode], [$kelas->fresh()->nama, $kelas->fresh()->kode]);
        $this->assertDatabaseCount('anggota_kelas', 1);
    }

    /* ---------- Status siswa ---------- */

    public function test_status_siswa_membedakan_belum_mulai_berjalan_perlu_bantu_dan_selesai(): void
    {
        $kelas = $this->kelas();
        $this->anggota($kelas, ['name' => 'A Belum']);
        $this->anggota($kelas, ['name' => 'B Materi'])->progres()->create(['modul' => 1, 'langkah' => 1]);
        $macet = $this->anggota($kelas, ['name' => 'C Macet']);
        foreach ([1 => [3, 9], 2 => [3, 8], 3 => [2, 4]] as $modul => [$langkah, $benar]) {
            $macet->progres()->create(['modul' => $modul, 'langkah' => $langkah, 'terakhir' => $benar, 'terbaik' => $benar, 'total' => 10]);
        }
        /* Kuis ulang yang jelek di modul yang sudah lulus bukan tanda butuh bantuan. */
        $this->anggota($kelas, ['name' => 'D Ulang'])->progres()->create(['modul' => 1, 'langkah' => 3, 'terakhir' => 3, 'terbaik' => 9, 'total' => 10]);
        $tamat = $this->anggota($kelas, ['name' => 'E Tamat']);
        foreach (range(1, 10) as $modul) {
            $tamat->progres()->create(['modul' => $modul, 'langkah' => 3, 'terakhir' => 8, 'terbaik' => 8, 'total' => 10]);
        }

        $j = $this->actingAs($kelas->guru)->getJson("/api/guru/kelas/{$kelas->id}")->assertOk();

        $this->assertSame(
            ['A Belum' => 'belum_mulai', 'B Materi' => 'berjalan', 'C Macet' => 'perlu_bantu', 'D Ulang' => 'berjalan', 'E Tamat' => 'selesai'],
            array_column($j->json('siswa'), 'status', 'nama'),
        );
        $j->assertJsonPath('siswa.2.belumLulus', [3])
            ->assertJsonPath('ringkasan.jumlahSiswa', 5)
            ->assertJsonPath('ringkasan.sudahMulai', 4);
    }

    /* ---------- CSV ---------- */

    public function test_csv_tidak_memuat_rumus_dari_nama_atau_email(): void
    {
        $kelas = $this->kelas();
        $jahat = ['=1+1', '+1+1', '-1+1', '@SUM(1)', '  =1+1', "\t=1+1", '＝1+1', 'a\\",=1+1', 'a;=1+1', "a\n=1+1"];
        foreach ($jahat as $i => $nama) {
            $this->anggota($kelas, ['name' => $nama, 'email' => "=1+{$i}@siswa.test"]);
        }

        $isi = $this->actingAs($kelas->guru)->get("/api/guru/kelas/{$kelas->id}/csv")->assertOk()->getContent();

        /* Dibaca seperti aplikasi lembar kerja (RFC 4180), dengan pemisah koma maupun titik koma. */
        foreach ([',', ';'] as $pemisah) {
            $berkas = fopen('php://temp', 'r+');
            fwrite($berkas, substr($isi, 3));
            rewind($berkas);
            $baris = 0;
            while (($sel = fgetcsv($berkas, null, $pemisah, '"', '')) !== false) {
                $baris++;
                if ($pemisah === ',') {
                    $this->assertCount(14, $sel);
                }
                foreach ($sel as $teks) {
                    $this->assertDoesNotMatchRegularExpression('/^\s*([=+@＝＋－＠]|-.)/u', $teks);
                }
            }
            $this->assertSame(count($jahat) + 1, $baris);
        }
    }

    public function test_csv_tidak_mengubah_nama_biasa(): void
    {
        $kelas = $this->kelas();
        $this->anggota($kelas, ['name' => "Nur'aini Al-Fath", 'email' => 'nur+x@siswa.test']);

        $this->assertStringContainsString(
            "\"Nur'aini Al-Fath\",nur+x@siswa.test,-",
            $this->actingAs($kelas->guru)->get("/api/guru/kelas/{$kelas->id}/csv")->getContent(),
        );
    }
}
