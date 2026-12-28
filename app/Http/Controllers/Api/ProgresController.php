<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Progres;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;

/*
 * Menyimpan progres per modul. Aturannya sama dengan LK.setLangkah dan LK.catatKuis
 * di public/js/status.js: langkah tidak pernah turun, nilai terbaik yang disimpan,
 * nilai 70 ke atas meluluskan modul, dan modul terbuka berurutan (LK.statusModul).
 */
class ProgresController extends Controller
{
    public const JUMLAH_MODUL = 10;

    public const BATAS_LULUS = 0.7;

    /* Tampilan versi lama (dari cache browser) mengirim indeks soal, bukan id. Untuk status 419 tampilan itu
     * menyuruh siswa memuat ulang halaman, yang sekaligus mengambil versi baru. */
    private const TAMPILAN_LAMA = 'Halaman ini versi lama. Muat ulang halaman, lalu kerjakan kuisnya lagi.';

    private function baris(Request $request, int $modul): Progres
    {
        abort_if($modul < 1 || $modul > self::JUMLAH_MODUL, 404);

        $p = $request->user()->progres()->firstOrNew(['modul' => $modul], ['langkah' => 0]);
        abort_unless($p->langkah >= 3 || $this->terbuka($request, $modul), 403, 'Modul ini masih terkunci. Selesaikan modul sebelumnya.');

        return $p;
    }

    /** @return array<string, int> */
    private function kunci(int $modul): array
    {
        $kunci = config('kuis.kunci.'.$modul);
        abort_if(! is_array($kunci) || $kunci === [], 404);

        return $kunci;
    }

    /* Percobaan disimpan di tabel cache, bukan sesi: permintaan lain yang selesai bersamaan (misalnya kirim
     * langkah) menulis ulang seluruh isi sesi dan bisa menghapusnya. Store-nya selalu "database", karena
     * store "array" tidak bertahan sampai permintaan berikutnya. */
    private function kunciPercobaan(Request $request, int $modul): string
    {
        return 'kuis-percobaan|'.$request->user()->id.'|'.$modul;
    }

    /** @return array{soal: list<string>, hasil: array<string, mixed>|null}|null */
    private function percobaan(Request $request, int $modul): ?array
    {
        return Cache::store('database')->get($this->kunciPercobaan($request, $modul));
    }

    /** @param  array{soal: list<string>, hasil: array<string, mixed>|null}  $isi */
    private function simpanPercobaan(Request $request, int $modul, array $isi): void
    {
        Cache::store('database')->put($this->kunciPercobaan($request, $modul), $isi, now()->addDay());
    }

    private function terbuka(Request $request, int $modul): bool
    {
        return $modul === 1
            || $request->user()->progres()->where('modul', $modul - 1)->where('langkah', '>=', 3)->exists();
    }

    public function langkah(Request $request, int $modul): JsonResponse
    {
        $data = $request->validate(['langkah' => ['required', 'integer', 'in:1,2']]);
        $p = $this->baris($request, $modul);

        if ($data['langkah'] > $p->langkah) {
            $p->langkah = $data['langkah'];
            $p->save();
        }

        return response()->json(['progres' => $p->only(['modul', 'langkah', 'terakhir', 'terbaik', 'total'])]);
    }

    /* Mulai percobaan baru: pilih soal acak dari bank modul. Percobaan sebelumnya di modul ini langsung tidak berlaku. */
    public function mulai(Request $request, int $modul): JsonResponse
    {
        $this->baris($request, $modul);
        $soal = array_slice(Arr::shuffle(array_keys($this->kunci($modul))), 0, (int) config('kuis.soal_per_percobaan'));
        $this->simpanPercobaan($request, $modul, ['soal' => $soal, 'hasil' => null]);

        return response()->json(['soal' => $soal]);
    }

    /* Periksa satu soal yang sudah dijawab. Kunci dan penjelasannya baru dikirim di sini, dan progres tidak berubah.
     * Tidak terikat percobaan yang sedang berjalan, supaya soal lama juga bisa dilatih lagi. */
    public function periksa(Request $request, int $modul): JsonResponse
    {
        $this->baris($request, $modul);
        $kunci = $this->kunci($modul);
        abort_if(is_int($request->input('soal')), 419, self::TAMPILAN_LAMA);

        $data = $request->validate([
            'soal' => ['required', 'string', Rule::in(array_keys($kunci))],
            'jawaban' => ['required', 'integer', 'between:0,'.((int) config('kuis.jumlah_opsi') - 1)],
        ]);
        $soal = $data['soal'];

        return response()->json([
            'benar' => (int) $data['jawaban'] === $kunci[$soal],
            'kunci' => $kunci[$soal],
            'alasan' => config("kuis.alasan.{$modul}.{$soal}"),
        ]);
    }

    /* Nilai satu percobaan. Jawabannya { id soal: indeks opsi } dan harus tepat berisi soal yang dipilih mulai(). */
    public function kuis(Request $request, int $modul): JsonResponse
    {
        $p = $this->baris($request, $modul);
        $kunci = $this->kunci($modul);
        $total = (int) config('kuis.soal_per_percobaan');
        $jawaban = $request->input('jawaban');
        abort_if(is_array($jawaban) && $jawaban !== [] && array_is_list($jawaban), 419, self::TAMPILAN_LAMA);

        $data = $request->validate([
            'jawaban' => ['required', 'array', 'size:'.$total],
            'jawaban.*' => ['required', 'integer', 'between:0,'.((int) config('kuis.jumlah_opsi') - 1)],
        ]);

        $percobaan = $this->percobaan($request, $modul);
        abort_if(
            $percobaan === null || array_diff($percobaan['soal'], array_keys($data['jawaban'])) !== [],
            409,
            'Percobaan kuis ini sudah tidak berlaku. Mulai kuisnya lagi.',
        );
        /* Kiriman ulang mendapat hasil yang sama. Kuncinya sudah terlihat, jadi tidak dinilai lagi. */
        if ($percobaan['hasil'] !== null) {
            return response()->json($percobaan['hasil']);
        }

        $salah = array_values(array_filter($percobaan['soal'], fn (string $id) => (int) $data['jawaban'][$id] !== $kunci[$id]));
        $benar = $total - count($salah);

        $lulusSebelumnya = $p->langkah >= 3;
        $lulus = $benar / $total >= self::BATAS_LULUS;

        if ($p->terbaik === null || $benar / $total > $p->terbaik / ($p->total ?: $total)) {
            $p->terbaik = $benar;
        }
        $p->terakhir = $benar;
        $p->total = $total;
        if ($lulus) {
            $p->langkah = 3;
        } elseif ($p->langkah < 2) {
            $p->langkah = 2;
        }
        $p->save();

        $hasil = [
            'lulus' => $lulus,
            'baruLulus' => $lulus && ! $lulusSebelumnya,
            'salah' => $salah,
            'progres' => $p->only(['modul', 'langkah', 'terakhir', 'terbaik', 'total']),
        ];
        $this->simpanPercobaan($request, $modul, ['soal' => $percobaan['soal'], 'hasil' => $hasil]);

        return response()->json($hasil);
    }
}
