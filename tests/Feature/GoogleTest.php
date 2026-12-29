<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Testing\TestResponse;
use Laravel\Socialite\Socialite;
use Laravel\Socialite\Two\User as AkunGoogle;
use Tests\TestCase;

class GoogleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.google.client_id' => 'id-uji', 'services.google.client_secret' => 'rahasia-uji']);
    }

    private function kembaliDariGoogle(array $isi = []): TestResponse
    {
        Socialite::fake('google', AkunGoogle::fake($isi + [
            'id' => 'g-1', 'name' => 'Dimas Pratama', 'given_name' => 'Dimas', 'email' => 'dimas@contoh.id', 'email_verified' => true,
        ]));

        return $this->get('/auth/google/callback');
    }

    public function test_tombol_dan_rute_hanya_ada_kalau_kedua_kunci_terisi(): void
    {
        $this->get('/')->assertSee('name="lk-google"', false);

        foreach (['client_id', 'client_secret'] as $kunci) {
            $asli = config("services.google.$kunci");
            config(["services.google.$kunci" => '']);
            $this->get('/')->assertDontSee('name="lk-google"', false);
            $this->get('/auth/google')->assertNotFound();
            $this->get('/auth/google/callback')->assertNotFound();
            config(["services.google.$kunci" => $asli]);
        }
    }

    public function test_menuju_google_dengan_alamat_kembali_yang_terdaftar(): void
    {
        config(['app.url' => 'https://logikaku-zeta.vercel.app']);

        $tujuan = $this->get('/auth/google')->assertRedirect()->headers->get('Location');
        parse_str(parse_url($tujuan, PHP_URL_QUERY), $q);

        $this->assertStringStartsWith('https://accounts.google.com/', $tujuan);
        $this->assertSame('https://logikaku-zeta.vercel.app/auth/google/callback', $q['redirect_uri']);
        $this->assertSame('id-uji', $q['client_id']);
        $this->assertSame('select_account', $q['prompt'], 'komputer lab dipakai bergantian');
        $this->assertNotEmpty($q['state']);
        $this->assertStringNotContainsString('rahasia-uji', $tujuan);
    }

    public function test_akun_baru_dibuat_sebagai_siswa_dan_langsung_masuk(): void
    {
        $this->kembaliDariGoogle(['email' => 'Dimas@Contoh.ID', 'peran' => 'guru'])->assertRedirect('/#/beranda');

        $user = User::sole();
        $this->assertAuthenticatedAs($user);
        $this->assertSame(['Dimas', 'dimas@contoh.id', 'siswa'], [$user->name, $user->email, $user->peran]);
        $this->assertNotNull($user->email_verified_at);
        $this->getJson('/api/saya')->assertJsonPath('punyaSandi', false)->assertJsonMissingPath('google_id');
    }

    public function test_tetap_masuk_setelah_sesi_habis(): void
    {
        $nama = Auth::guard('web')->getRecallerName();
        $ingat = $this->kembaliDariGoogle()->getCookie($nama)->getValue();

        $this->flushSession();
        Auth::forgetGuards();
        $this->withCredentials()->withCookie($nama, $ingat)->getJson('/api/saya')->assertOk()->assertJsonPath('email', 'dimas@contoh.id');
    }

    public function test_nama_panjang_dipotong_di_batas_kata(): void
    {
        $this->kembaliDariGoogle(['given_name' => 'Muhammad Syahrial Alfadiaz']);
        $this->assertSame('Muhammad Syahrial', User::sole()->name);
    }

    public function test_masuk_kedua_memakai_id_google_walau_emailnya_berubah(): void
    {
        $user = User::factory()->create(['email' => 'lama@contoh.id', 'name' => 'Nama Pilihan']);
        $user->forceFill(['google_id' => 'g-1'])->save();

        $this->kembaliDariGoogle(['email' => 'baru@contoh.id'])->assertRedirect('/#/beranda');

        $this->assertAuthenticatedAs($user);
        $this->assertSame(['Nama Pilihan', 'lama@contoh.id'], [User::sole()->name, User::sole()->email]);
        $this->assertSame($user->password, User::sole()->password);
    }

    public function test_akun_lama_dengan_email_sama_tersambung_dan_progresnya_tetap(): void
    {
        $user = User::factory()->unverified()->create(['email' => 'dimas@contoh.id', 'peran' => 'guru']);
        $user->progres()->create(['modul' => 1, 'langkah' => 3, 'terakhir' => 9, 'terbaik' => 9, 'total' => 10]);

        $this->kembaliDariGoogle()->assertRedirect('/#/google-tersambung');

        $this->assertAuthenticatedAs($user);
        $this->assertSame('g-1', User::sole()->google_id);
        $this->getJson('/api/saya')->assertJsonPath('progres.1.terbaik', 9)->assertJsonPath('peran', 'guru');
    }

    /** Email akun lama tidak pernah diperiksa, jadi pembuatnya bisa saja bukan pemilik email. */
    public function test_pendaftar_lebih_dulu_kehilangan_akses_saat_pemilik_email_menyambungkan(): void
    {
        config(['session.driver' => 'database']);
        $user = User::factory()->unverified()->create(['email' => 'dimas@contoh.id', 'password' => 'sandi-penyusup', 'remember_token' => 'token-lama']);
        $lain = User::factory()->create();
        foreach (['sesi-penyusup' => $user->id, 'sesi-orang-lain' => $lain->id] as $id => $pemilik) {
            DB::table('sessions')->insert(['id' => $id, 'user_id' => $pemilik, 'payload' => '', 'last_activity' => time()]);
        }

        $this->kembaliDariGoogle();

        $this->assertDatabaseMissing('sessions', ['id' => 'sesi-penyusup']);
        $this->assertDatabaseHas('sessions', ['id' => 'sesi-orang-lain']);
        $this->assertNotSame('token-lama', $user->fresh()->remember_token);
        $this->postJson('/api/keluar');
        $this->postJson('/api/masuk', ['email' => 'dimas@contoh.id', 'sandi' => 'sandi-penyusup'])->assertStatus(422);
    }

    public function test_akun_yang_sudah_tersambung_ke_google_lain_tidak_diambil_alih(): void
    {
        $user = User::factory()->create(['email' => 'dimas@contoh.id']);
        $user->forceFill(['google_id' => 'g-lain'])->save();

        $this->kembaliDariGoogle()->assertRedirect('/#/masuk?google=lain');

        $this->assertGuest();
        $this->assertSame('g-lain', $user->fresh()->google_id);
    }

    public function test_email_google_yang_belum_terverifikasi_ditolak(): void
    {
        foreach ([['email_verified' => false], ['email_verified' => null], ['email' => null]] as $isi) {
            $this->kembaliDariGoogle($isi)->assertRedirect('/#/masuk?google=email');
        }
        $this->assertGuest();
        $this->assertDatabaseCount('users', 0);
    }

    public function test_dibatalkan_di_google_kembali_ke_masuk(): void
    {
        $this->get('/auth/google/callback?error=access_denied')->assertRedirect('/#/masuk?google=batal');
    }

    public function test_state_yang_tidak_cocok_ditolak(): void
    {
        $this->get('/auth/google/callback?code=curian&state=palsu')->assertRedirect('/#/masuk?google=gagal');
        $this->assertGuest();
    }

    public function test_akun_google_bisa_membuat_kata_sandi_lewat_email(): void
    {
        Notification::fake();
        $this->kembaliDariGoogle();
        $user = User::sole();

        $this->putJson('/api/sandi', ['lama' => 'apa saja', 'baru' => 'sandibaru123'])->assertStatus(422);
        $this->postJson('/api/lupa-sandi', ['email' => $user->email])->assertOk();

        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function ($n) use (&$token) {
            $token = $n->token;

            return true;
        });
        $this->postJson('/api/sandi-baru', ['token' => $token, 'email' => $user->email, 'sandi' => 'sandibaru123'])->assertOk();
        $this->postJson('/api/keluar');
        $this->postJson('/api/masuk', ['email' => $user->email, 'sandi' => 'sandibaru123'])->assertOk()->assertJsonPath('akun.punyaSandi', true);
    }

    public function test_ganti_email_mencabut_tanda_terverifikasi(): void
    {
        $user = User::factory()->create(['password' => 'rahasia123']);
        $this->actingAs($user);

        $this->putJson('/api/profil', ['nama' => 'Dimas', 'email' => $user->email])->assertOk();
        $this->assertNotNull($user->fresh()->email_verified_at);

        $this->putJson('/api/profil', ['nama' => 'Dimas', 'email' => 'orang-lain@contoh.id', 'sandi' => 'rahasia123'])->assertOk();
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_pesan_masuk_gagal_mengingatkan_tombol_google(): void
    {
        $this->postJson('/api/masuk', ['email' => 'tidak-ada@contoh.id', 'sandi' => 'rahasia123'])
            ->assertJsonPath('errors.sandi.0', 'Email atau kata sandi belum cocok. Kalau kamu pernah masuk dengan Google, pakai tombol Google.');
    }
}
