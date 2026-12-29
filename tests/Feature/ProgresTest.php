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
     * Memulai percobaan kuis baru dan mengembalikan id soal yang dipilih server.
     *
     * @return list<string>
     */
    private function mulaiKuis(int $modul): array
    {
        return $this->postJson("/api/progres/{$modul}/kuis/mulai")->assertOk()->json('soal');
    }

    /**
     * Membuat jawaban { id soal: indeks opsi } dengan jumlah jawaban benar tertentu.
     * Tanpa $soal, percobaan baru dimulai dulu.
     *
     * @param  list<string>|null  $soal
     * @return array<string, int>
     */
    private function buatJawaban(int $modul, int $jumlahBenar, ?array $soal = null): array
    {
        $kunci = config('kuis.kunci.'.$modul);
        $hasil = [];
        foreach ($soal ?? $this->mulaiKuis($modul) as $i => $id) {
            $hasil[$id] = $i < $jumlahBenar ? $kunci[$id] : ($kunci[$id] + 1) % 4;
        }

        return $hasil;
    }

    /** @return list<string> */
    private function sepuluhSoalPertama(int $modul): array
    {
        return array_slice(array_keys(config('kuis.kunci.'.$modul)), 0, 10);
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
        $soal = $this->mulaiKuis(1);
        $jawaban = $this->buatJawaban(1, 10, $soal);
        foreach ([$soal[2], $soal[8]] as $id) {
            $jawaban[$id] = ($jawaban[$id] + 1) % 4;
        }

        $this->postJson('/api/progres/1/kuis', ['jawaban' => $jawaban])->assertOk()->assertJsonPath('salah', [$soal[2], $soal[8]]);
    }

    public function test_kuis_modul_terkunci_ditolak_walau_semua_jawaban_benar(): void
    {
        $this->postJson('/api/progres/2/kuis', ['jawaban' => $this->buatJawaban(2, 10, $this->sepuluhSoalPertama(2))])->assertForbidden();
        $this->postJson('/api/progres/2/kuis/mulai')->assertForbidden();
        $this->postJson('/api/progres/10/kuis', ['jawaban' => $this->buatJawaban(10, 10, $this->sepuluhSoalPertama(10))])->assertForbidden();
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

    public function test_format_jawaban_tidak_valid_ditolak(): void
    {
        $sah = $this->buatJawaban(1, 10);
        $pertama = array_key_first($sah);

        $this->postJson('/api/progres/1/kuis', ['jawaban' => array_slice($sah, 1)])->assertStatus(422);
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $sah + ['1-99' => 0]])->assertStatus(422);
        $this->postJson('/api/progres/1/kuis', ['jawaban' => [$pertama => 4] + $sah])->assertStatus(422);
        $this->postJson('/api/progres/1/kuis', ['jawaban' => [$pertama => -1] + $sah])->assertStatus(422);
        $this->assertSame(0, $this->user->progres()->count());
    }

    public function test_mulai_kuis_memberi_sepuluh_soal_berbeda_dari_bank_modul_tanpa_kunci(): void
    {
        $jawab = $this->postJson('/api/progres/1/kuis/mulai')->assertOk();
        $soal = $jawab->json('soal');

        $this->assertSame(['soal'], array_keys($jawab->json()));
        $this->assertCount(10, array_unique($soal));
        $this->assertSame([], array_diff($soal, array_keys(config('kuis.kunci.1'))));
        $this->assertSame(0, $this->user->progres()->count(), 'Memulai kuis tidak boleh mengubah progres.');
    }

    public function test_percobaan_ulang_memberi_soal_yang_berbeda(): void
    {
        $semua = [];
        $susunan = [];
        for ($i = 0; $i < 12; $i++) {
            $soal = $this->mulaiKuis(1);
            $semua = array_unique([...$semua, ...$soal]);
            sort($soal);
            $susunan[] = implode(',', $soal);
        }

        /* Peluang dua percobaan sama persis 1 banding 184.756, dan peluang satu soal tidak pernah muncul 1 banding 4.096. */
        $this->assertGreaterThanOrEqual(11, count(array_unique($susunan)));
        $this->assertGreaterThanOrEqual(17, count($semua));
    }

    public function test_hanya_soal_pilihan_server_yang_dinilai(): void
    {
        $soal = $this->mulaiKuis(1);
        $lain = array_values(array_diff(array_keys(config('kuis.kunci.1')), $soal));

        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 10, $lain)])->assertConflict();
        $tertukar = [...array_slice($soal, 0, 9), $lain[0]];
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 10, $tertukar)])->assertConflict();
        $this->assertSame(0, $this->user->progres()->count());

        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 10, $soal)])->assertOk()->assertJsonPath('lulus', true);
    }

    public function test_kuis_yang_belum_dimulai_ditolak(): void
    {
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 10, $this->sepuluhSoalPertama(1))])->assertConflict();

        /* Percobaan siswa lain dan modul lain tidak ikut berlaku. */
        $soal = $this->mulaiKuis(1);
        $this->actingAs(User::factory()->create());
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 10, $soal)])->assertConflict();
    }

    public function test_percobaan_lama_tidak_berlaku_setelah_kuis_dimulai_ulang(): void
    {
        $lama = $this->mulaiKuis(1);
        do {
            $baru = $this->mulaiKuis(1);
        } while (array_diff($lama, $baru) === []);

        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 10, $lama)])->assertConflict();
    }

    public function test_percobaan_yang_sudah_dinilai_tidak_bisa_diperbaiki(): void
    {
        /* Kiriman ulang setelah koneksi putus mendapat hasil yang sama, bukan penilaian baru dengan kunci yang sudah terlihat. */
        $soal = $this->mulaiKuis(1);
        $hasil = $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 6, $soal)])->assertOk()->assertJsonPath('lulus', false)->json();

        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 10, $soal)])->assertOk()->assertExactJson($hasil);
        $this->assertDatabaseHas('progres', ['user_id' => $this->user->id, 'modul' => 1, 'langkah' => 2, 'terbaik' => 6]);
    }

    public function test_tampilan_lama_diminta_memuat_ulang(): void
    {
        /* Tampilan sebelum bank soal mengirim indeks angka. Untuk 419 tampilan itu menyuruh siswa memuat ulang halaman. */
        $this->postJson('/api/progres/1/kuis', ['jawaban' => array_fill(0, 10, 0)])->assertStatus(419);
        $this->postJson('/api/progres/1/kuis/periksa', ['soal' => 0, 'jawaban' => 0])->assertStatus(419)->assertJsonMissingPath('kunci');
    }

    public function test_progres_tidak_bercampur_antar_siswa(): void
    {
        $this->postJson('/api/progres/1/kuis', ['jawaban' => $this->buatJawaban(1, 10)])->assertOk();

        $lain = User::factory()->create();
        $this->actingAs($lain)->getJson('/api/saya')->assertOk()->assertExactJson([
            'nama' => $lain->name, 'email' => $lain->email, 'peran' => 'siswa', 'punyaSandi' => true, 'progres' => [], 'kelas' => [],
        ]);
    }

    public function test_periksa_soal_memberi_kunci_dan_alasan_setelah_dijawab(): void
    {
        $kunci = config('kuis.kunci.1.1-01');
        $alasan = config('kuis.alasan.1.1-01');
        $this->assertNotEmpty($alasan);

        $this->postJson('/api/progres/1/kuis/periksa', ['soal' => '1-01', 'jawaban' => $kunci])
            ->assertOk()->assertExactJson(['benar' => true, 'kunci' => $kunci, 'alasan' => $alasan]);
        $this->postJson('/api/progres/1/kuis/periksa', ['soal' => '1-01', 'jawaban' => ($kunci + 1) % 4])
            ->assertOk()->assertExactJson(['benar' => false, 'kunci' => $kunci, 'alasan' => $alasan]);

        $this->assertSame(0, $this->user->progres()->count(), 'Memeriksa satu soal tidak boleh mengubah progres.');
    }

    public function test_periksa_soal_menolak_permintaan_tanpa_jawaban_yang_sah(): void
    {
        foreach ([['soal' => '1-01'], ['jawaban' => 0], ['soal' => '1-21', 'jawaban' => 0], ['soal' => '2-01', 'jawaban' => 0], ['soal' => '1-01', 'jawaban' => 4]] as $isi) {
            $this->postJson('/api/progres/1/kuis/periksa', $isi)->assertStatus(422)->assertJsonMissingPath('kunci');
        }
    }

    public function test_periksa_soal_modul_terkunci_ditolak(): void
    {
        $this->postJson('/api/progres/2/kuis/periksa', ['soal' => '2-01', 'jawaban' => 0])->assertForbidden()->assertJsonMissingPath('kunci');
    }

    public function test_tamu_tidak_bisa_memeriksa_soal(): void
    {
        auth()->logout();
        $this->postJson('/api/progres/1/kuis/periksa', ['soal' => '1-01', 'jawaban' => 0])->assertUnauthorized();
    }

    public function test_periksa_soal_cukup_longgar_untuk_beberapa_kali_kuis_lalu_dibatasi(): void
    {
        for ($i = 0; $i < 60; $i++) {
            $this->postJson('/api/progres/1/kuis/periksa', ['soal' => sprintf('1-%02d', $i % 20 + 1), 'jawaban' => 0])->assertOk();
        }
        $this->postJson('/api/progres/1/kuis/periksa', ['soal' => '1-01', 'jawaban' => 0])->assertTooManyRequests();
    }

    public function test_setiap_soal_di_contoh_js_punya_kunci_dan_alasan_di_server(): void
    {
        $this->assertCount(10, config('kuis.kunci'));
        for ($modul = 1; $modul <= 10; $modul++) {
            $id = array_map(fn (int $no) => sprintf('%d-%02d', $modul, $no), range(1, 20));
            $this->assertSame($id, array_column($this->soalKuis($modul), 'id'), "Id soal modul {$modul}.");
            $this->assertSame($id, array_keys(config("kuis.kunci.{$modul}")));
            $this->assertSame($id, array_keys(array_filter(config("kuis.alasan.{$modul}"))));
        }
    }

    public function test_setiap_soal_bisa_berdiri_sendiri(): void
    {
        $teks = [];
        for ($modul = 1; $modul <= 10; $modul++) {
            preg_match_all('/^        judul: "(.*)",$/m', $this->blokModul('materi', $modul), $judul);
            foreach ($this->soalKuis($modul) as $soal) {
                $teks[] = $soal['soal'];
                $this->assertCount(4, array_unique($soal['opsi']), "Opsi soal {$soal['id']} harus empat dan berbeda.");
                $this->assertContains($soal['topik'], $judul[1], "Topik soal {$soal['id']} harus judul bagian materi modulnya.");
                $kunci = config("kuis.kunci.{$modul}.{$soal['id']}");
                $this->assertTrue(is_int($kunci) && $kunci >= 0 && $kunci <= 3, "Kunci soal {$soal['id']}.");
                /* Urutan soal dan opsi diacak, jadi teksnya tidak boleh menunjuk soal atau opsi lain. */
                $semua = implode(' ', [$soal['soal'], ...$soal['opsi'], config("kuis.alasan.{$modul}.{$soal['id']}")]);
                $this->assertDoesNotMatchRegularExpression('/soal (sebelumnya|berikutnya|nomor|di atas|tadi)|(semua|jawaban|pilihan|opsi) (di atas|[A-D]\b)/i', $semua, "Soal {$soal['id']}.");
            }
        }
        $this->assertCount(200, array_unique($teks), 'Tidak boleh ada teks soal yang sama.');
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
            $this->assertSame($kunci, array_map(fn (array $k) => $k['benar'], $data[$modul]));
            $this->assertSame(config("kuis.alasan.{$modul}"), array_map(fn (array $k) => $k['alasan'], $data[$modul]));
        }
        $this->assertStringContainsString('tools/kunci_demo.php >> _site/data/contoh.js', file_get_contents(base_path('.github/workflows/pages.yml')));
    }

    private function blokKuis(int $modul): string
    {
        return $this->blokModul('kuis', $modul);
    }

    private function blokModul(string $bagian, int $modul): string
    {
        $isi = file_get_contents(public_path('data/contoh.js'));
        $posisi = strpos($isi, "\n  {$bagian}: {");
        $this->assertNotFalse($posisi);
        $this->assertSame(1, preg_match('/\n    '.$modul.':\s*\[(.*?)\n    \]/s', substr($isi, $posisi), $cocok), "Blok {$bagian} modul {$modul} tidak ditemukan.");

        return $cocok[1];
    }

    /** @return list<array{id: string, soal: string, opsi: list<string>, topik: string}> */
    private function soalKuis(int $modul): array
    {
        $json = preg_replace('/([{,] )(id|soal|opsi|topik): /', '$1"$2": ', $this->blokKuis($modul));

        return json_decode('['.$json.']', true, 512, JSON_THROW_ON_ERROR);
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
