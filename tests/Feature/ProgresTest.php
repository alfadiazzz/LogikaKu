<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProgresTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->actingAs($this->user);
    }

    /**
     * Membuat daftar jawaban untuk satu modul dengan jumlah jawaban benar tertentu.
     *
     * @return list<int>
     */
    private function buatJawaban(int $modul, int $jumlahBenar): array
    {
        $kunci = config('kuis.kunci.'.$modul);
        $hasil = [];
        foreach ($kunci as $i => $benar) {
            $hasil[] = $i < $jumlahBenar ? $benar : ($benar + 1) % 4;
        }

        return $hasil;
    }

    /** Anggap semua modul sebelum $modul sudah lulus, supaya $modul terbuka. */
    private function bukaModul(int $modul): void
    {
        for ($n = 1; $n < $modul; $n++) {
            $this->user->progres()->create(['modul' => $n, 'langkah' => 3, 'terakhir' => 7, 'terbaik' => 7, 'total' => 10]);
        }
    }

    public function test_tamu_tidak_bisa_menyimpan_progres(): void
    {
        auth()->logout();
        $this->postJson('/api/progres/1/langkah', ['langkah' => 1])->assertUnauthorized();
    }

    public function test_langkah_hanya_naik(): void
    {
        $this->postJson('/api/progres/1/langkah', ['langkah' => 2])->assertOk()->assertJsonPath('progres.langkah', 2);
        $this->postJson('/api/progres/1/langkah', ['langkah' => 1])->assertOk()->assertJsonPath('progres.langkah', 2);
        $this->assertSame(1, $this->user->progres()->count());
    }

    public function test_langkah_tiga_hanya_dari_kuis(): void
    {
        $this->postJson('/api/progres/1/langkah', ['langkah' => 3])->assertStatus(422);
    }

    public function test_modul_di_luar_jangkauan_ditolak(): void
    {
        $this->postJson('/api/progres/11/langkah', ['langkah' => 1])->assertNotFound();
        $this->postJson('/api/progres/0/kuis', ['jawaban' => array_fill(0, 10, 0)])->assertNotFound();
    }

    public function test_kuis_dinilai_di_server_dan_menyimpan_nilai_terbaik(): void
    {
        $this->bukaModul(2);

        $this->postJson('/api/progres/2/kuis', ['jawaban' => $this->buatJawaban(2, 5)])
            ->assertOk()
            ->assertJson(['lulus' => false, 'baruLulus' => false, 'progres' => ['langkah' => 2, 'terakhir' => 5, 'terbaik' => 5, 'total' => 10]]);

        $this->postJson('/api/progres/2/kuis', ['jawaban' => $this->buatJawaban(2, 7)])
            ->assertOk()
            ->assertJson(['lulus' => true, 'baruLulus' => true, 'progres' => ['langkah' => 3, 'terakhir' => 7, 'terbaik' => 7, 'total' => 10]]);

        $this->postJson('/api/progres/2/kuis', ['jawaban' => $this->buatJawaban(2, 4)])
            ->assertOk()
            ->assertJson(['lulus' => false, 'baruLulus' => false, 'progres' => ['langkah' => 3, 'terakhir' => 4, 'terbaik' => 7, 'total' => 10]]);
    }

    public function test_kirim_skor_langsung_tanpa_jawaban_ditolak(): void
    {
        $this->postJson('/api/progres/1/kuis', ['benar' => 10, 'total' => 10])->assertStatus(422);
    }

    public function test_skor_palsu_yang_menyertai_jawaban_diabaikan(): void
    {
        $this->postJson('/api/progres/1/kuis', [
            'jawaban' => $this->buatJawaban(1, 3),
            'benar' => 10, 'total' => 10, 'lulus' => true, 'langkah' => 3, 'terbaik' => 10,
        ])->assertOk()->assertJson(['lulus' => false, 'progres' => ['langkah' => 2, 'terakhir' => 3, 'terbaik' => 3, 'total' => 10]]);

        $this->assertDatabaseHas('progres', ['user_id' => $this->user->id, 'modul' => 1, 'langkah' => 2, 'terbaik' => 3]);
    }

    public function test_batas_lulus_tujuh_dari_sepuluh(): void
    {
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 6)])->assertOk()->assertJsonPath('lulus', false);
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 7)])->assertOk()->assertJsonPath('lulus', true);
    }

    public function test_server_memberi_tahu_soal_mana_yang_salah(): void
    {
        $jawaban = config('kuis.kunci.1');
        $jawaban[2] = ($jawaban[2] + 1) % 4;
        $jawaban[8] = ($jawaban[8] + 1) % 4;

        $this->postJson('/api/progres/1/kuis', ['jawaban' => $jawaban])->assertOk()->assertJsonPath('salah', [2, 8]);
    }

    public function test_kuis_modul_terkunci_ditolak_walau_semua_jawaban_benar(): void
    {
        $this->postJson('/api/progres/2/kuis', ['jawaban' => $this->buatJawaban(2, 10)])->assertForbidden();
        $this->postJson('/api/progres/10/kuis', ['jawaban' => $this->buatJawaban(10, 10)])->assertForbidden();
        $this->assertSame(0, $this->user->progres()->count());
    }

    public function test_langkah_modul_terkunci_ditolak(): void
    {
        $this->postJson('/api/progres/2/langkah', ['langkah' => 2])->assertForbidden();
        $this->assertSame(0, $this->user->progres()->count());
    }

    public function test_modul_berikutnya_terbuka_hanya_setelah_modul_sebelumnya_lulus(): void
    {
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 6)])->assertOk();
        $this->postJson('/api/progres/2/langkah', ['langkah' => 1])->assertForbidden();

        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 7)])->assertOk();
        $this->postJson('/api/progres/2/langkah', ['langkah' => 1])->assertOk();
        $this->postJson('/api/progres/3/langkah', ['langkah' => 1])->assertForbidden();
    }

    public function test_modul_yang_sudah_lulus_tetap_bisa_diulang(): void
    {
        /* Akun lama bisa punya modul lulus yang modul sebelumnya belum lulus. Layarnya tetap terbuka, jadi server juga. */
        $this->user->progres()->create(['modul' => 4, 'langkah' => 3, 'terakhir' => 7, 'terbaik' => 7, 'total' => 10]);

        $this->postJson('/api/progres/4/kuis', ['jawaban' => $this->buatJawaban(4, 9)])->assertOk()->assertJsonPath('progres.terbaik', 9);
    }

    public function test_jawaban_berkunci_nama_ditolak(): void
    {
        $jawaban = [];
        foreach ($this->buatJawaban(1, 10) as $i => $nilai) {
            $jawaban['soal'.$i] = $nilai;
        }

        $this->postJson('/api/progres/1/kuis', ['jawaban' => $jawaban])->assertStatus(422);
    }

    public function test_format_jawaban_tidak_valid_ditolak(): void
    {
        $this->postJson('/api/progres/1/kuis', ['jawaban' => array_fill(0, 9, 0)])->assertStatus(422);
        $this->postJson('/api/progres/1/kuis', ['jawaban' => array_fill(0, 11, 0)])->assertStatus(422);

        $opsiSalah = $this->buatJawaban(1, 10);
        $opsiSalah[3] = 4;
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $opsiSalah])->assertStatus(422);

        $opsiNegatif = $this->buatJawaban(1, 10);
        $opsiNegatif[0] = -1;
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $opsiNegatif])->assertStatus(422);
    }

    public function test_progres_tidak_bercampur_antar_siswa(): void
    {
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 10)])->assertOk();

        $lain = User::factory()->create();
        $this->actingAs($lain)->getJson('/api/saya')->assertOk()->assertExactJson([
            'nama' => $lain->name, 'email' => $lain->email, 'peran' => 'siswa', 'progres' => [], 'kelas' => [],
        ]);
    }

    public function test_periksa_soal_memberi_kunci_dan_alasan_setelah_dijawab(): void
    {
        $kunci = config('kuis.kunci.1.0');
        $alasan = config('kuis.alasan.1.0');
        $this->assertNotEmpty($alasan);

        $this->postJson('/api/progres/1/kuis/periksa', ['soal' => 0, 'jawaban' => $kunci])
            ->assertOk()->assertExactJson(['benar' => true, 'kunci' => $kunci, 'alasan' => $alasan]);
        $this->postJson('/api/progres/1/kuis/periksa', ['soal' => 0, 'jawaban' => ($kunci + 1) % 4])
            ->assertOk()->assertExactJson(['benar' => false, 'kunci' => $kunci, 'alasan' => $alasan]);

        $this->assertSame(0, $this->user->progres()->count(), 'Memeriksa satu soal tidak boleh mengubah progres.');
    }

    public function test_periksa_soal_menolak_permintaan_tanpa_jawaban_yang_sah(): void
    {
        foreach ([['soal' => 0], ['jawaban' => 0], ['soal' => 10, 'jawaban' => 0], ['soal' => -1, 'jawaban' => 0], ['soal' => 0, 'jawaban' => 4]] as $isi) {
            $this->postJson('/api/progres/1/kuis/periksa', $isi)->assertStatus(422)->assertJsonMissingPath('kunci');
        }
    }

    public function test_periksa_soal_modul_terkunci_ditolak(): void
    {
        $this->postJson('/api/progres/2/kuis/periksa', ['soal' => 0, 'jawaban' => 0])->assertForbidden()->assertJsonMissingPath('kunci');
    }

    public function test_tamu_tidak_bisa_memeriksa_soal(): void
    {
        auth()->logout();
        $this->postJson('/api/progres/1/kuis/periksa', ['soal' => 0, 'jawaban' => 0])->assertUnauthorized();
    }

    public function test_periksa_soal_cukup_longgar_untuk_beberapa_kali_kuis_lalu_dibatasi(): void
    {
        for ($i = 0; $i < 60; $i++) {
            $this->postJson('/api/progres/1/kuis/periksa', ['soal' => $i % 10, 'jawaban' => 0])->assertOk();
        }
        $this->postJson('/api/progres/1/kuis/periksa', ['soal' => 0, 'jawaban' => 0])->assertTooManyRequests();
    }

    public function test_setiap_soal_di_contoh_js_punya_kunci_dan_alasan_di_server(): void
    {
        $this->assertCount(10, config('kuis.kunci'));
        for ($modul = 1; $modul <= 10; $modul++) {
            $jumlah = preg_match_all('/\{ soal: "/', $this->blokKuis($modul));
            $this->assertSame(10, $jumlah, "Jumlah soal modul {$modul}.");
            $this->assertCount($jumlah, config("kuis.kunci.{$modul}"));
            $this->assertCount($jumlah, array_filter(config("kuis.alasan.{$modul}")));
        }
    }

    public function test_berkas_yang_dikirim_ke_browser_tidak_memuat_kunci_kuis(): void
    {
        for ($modul = 1; $modul <= 10; $modul++) {
            $this->assertDoesNotMatchRegularExpression('/\b(benar|alasan|kunci|jawaban)"?\s*:/', $this->blokKuis($modul), "Modul {$modul}.");
        }
    }

    public function test_versi_demo_mendapat_kunci_dari_skrip_bangun(): void
    {
        $js = shell_exec(escapeshellarg(PHP_BINARY).' '.escapeshellarg(base_path('tools/kunci_demo.php')));
        $this->assertSame(1, preg_match('/^var KUNCI = (.*);$/m', (string) $js, $cocok));
        $data = json_decode($cocok[1], true, 512, JSON_THROW_ON_ERROR);

        $this->assertCount(10, $data);
        foreach (config('kuis.kunci') as $modul => $kunci) {
            $this->assertSame($kunci, array_column($data[$modul], 'benar'));
            $this->assertSame(config("kuis.alasan.{$modul}"), array_column($data[$modul], 'alasan'));
        }
        $this->assertStringContainsString('tools/kunci_demo.php >> _site/data/contoh.js', file_get_contents(base_path('.github/workflows/pages.yml')));
    }

    private function blokKuis(int $modul): string
    {
        $isi = file_get_contents(public_path('data/contoh.js'));
        $posisi = strpos($isi, 'kuis: {');
        $this->assertNotFalse($posisi);
        $this->assertSame(1, preg_match('/\n    '.$modul.':\s*\[(.*?)\n    \]/s', substr($isi, $posisi), $cocok), "Blok kuis modul {$modul} tidak ditemukan.");

        return $cocok[1];
    }

    public function test_kuis_dibatasi_bila_dikirim_terlalu_sering(): void
    {
        $jawaban = $this->buatJawaban(1, 7);
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/progres/1/kuis', ['jawaban' => $jawaban])->assertOk();
        }
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $jawaban])->assertTooManyRequests();
    }
}
