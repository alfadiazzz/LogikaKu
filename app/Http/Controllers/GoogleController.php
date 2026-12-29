<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\Provider;
use Laravel\Socialite\Socialite;
use Throwable;

/*
 * Masuk dan daftar dengan Google. Akun baru selalu siswa: akun guru butuh kode undangan,
 * jadi hanya bisa dibuat lewat formulir Daftar.
 */
class GoogleController extends Controller
{
    public static function aktif(): bool
    {
        return filled(config('services.google.client_id')) && filled(config('services.google.client_secret'));
    }

    private function google(): Provider
    {
        config(['services.google.redirect' => rtrim((string) config('app.url'), '/').'/auth/google/callback']);

        return Socialite::driver('google');
    }

    public function menuju(): RedirectResponse
    {
        abort_unless(self::aktif(), 404);

        /* Selalu tanya akun mana, karena komputer lab dipakai bergantian. */
        return $this->google()->with(['prompt' => 'select_account'])->redirect();
    }

    public function kembali(Request $request): RedirectResponse
    {
        abort_unless(self::aktif(), 404);

        if ($request->query('error') === 'access_denied') {
            return redirect('/#/masuk?google=batal');
        }

        try {
            $google = $this->google()->user();
        } catch (Throwable $e) {
            Log::warning('Masuk dengan Google gagal: '.$e::class.' '.Str::limit($e->getMessage(), 300));

            return redirect('/#/masuk?google=gagal');
        }

        $id = (string) $google->getId();
        $email = strtolower(trim((string) $google->getEmail()));
        if ($id === '' || $email === '' || ($google->getRaw()['email_verified'] ?? null) !== true) {
            return redirect('/#/masuk?google=email');
        }

        $user = User::firstWhere('google_id', $id);
        $tujuan = '/#/beranda';

        if (! $user && ($user = User::firstWhere('email', $email))) {
            if ($user->google_id !== null) {
                return redirect('/#/masuk?google=lain');
            }
            $this->sambungkan($user, $id);
            $tujuan = '/#/google-tersambung';
        }

        $user ??= $this->buat($id, $email, $google->getRaw()['given_name'] ?? $google->getName());

        Auth::login($user, remember: true);
        $request->session()->regenerate();

        return redirect($tujuan === '/#/beranda' && $user->adalahGuru() ? '/#/guru' : $tujuan);
    }

    /*
     * Email akun lama tidak pernah diperiksa, jadi pembuatnya bisa saja bukan pemilik email.
     * Google sudah memastikan pemiliknya: progres tetap, tetapi kata sandi dan sesi lama dicabut.
     */
    private function sambungkan(User $user, string $id): void
    {
        DB::transaction(function () use ($user, $id) {
            $user->forceFill([
                'google_id' => $id,
                'email_verified_at' => now(),
                'password' => Str::random(64),
                'punya_sandi' => false,
                'remember_token' => Str::random(60),
            ])->save();

            if (config('session.driver') === 'database') {
                DB::table(config('session.table'))->where('user_id', $user->id)->delete();
            }
        });
    }

    private function buat(string $id, string $email, ?string $nama): User
    {
        $user = (new User)->forceFill([
            'name' => $this->namaPanggilan($nama),
            'email' => $email,
            'peran' => 'siswa',
            'google_id' => $id,
            'email_verified_at' => now(),
            'password' => Str::random(64),
            'punya_sandi' => false,
        ]);
        $user->save();

        return $user;
    }

    /** Nama panggilan paling panjang 20 karakter, dipotong di batas kata kalau bisa. */
    private function namaPanggilan(?string $nama): string
    {
        $nama = Str::squish((string) $nama);
        if (mb_strlen($nama) > 20) {
            $potong = mb_substr($nama, 0, 21);
            $spasi = mb_strrpos($potong, ' ');
            $nama = mb_substr($nama, 0, $spasi ?: 20);
        }

        return $nama === '' ? 'Siswa' : $nama;
    }
}
