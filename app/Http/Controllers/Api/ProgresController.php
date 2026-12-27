<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Progres;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/*
 * Menyimpan progres per modul. Aturannya sama dengan LK.setLangkah dan LK.catatKuis
 * di public/js/status.js: langkah tidak pernah turun, nilai terbaik yang disimpan,
 * nilai 70 ke atas meluluskan modul, dan modul terbuka berurutan (LK.statusModul).
 */
class ProgresController extends Controller
{
    public const JUMLAH_MODUL = 10;

    public const BATAS_LULUS = 0.7;

    private function baris(Request $request, int $modul): Progres
    {
        abort_if($modul < 1 || $modul > self::JUMLAH_MODUL, 404);

        $p = $request->user()->progres()->firstOrNew(['modul' => $modul], ['langkah' => 0]);
        abort_unless($p->langkah >= 3 || $this->terbuka($request, $modul), 403, 'Modul ini masih terkunci. Selesaikan modul sebelumnya.');

        return $p;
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

    /* Periksa satu soal yang sudah dijawab. Kunci dan penjelasannya baru dikirim di sini, dan progres tidak berubah. */
    public function periksa(Request $request, int $modul): JsonResponse
    {
        $this->baris($request, $modul);
        $kunci = config('kuis.kunci.'.$modul);
        abort_if(! is_array($kunci) || $kunci === [], 404);

        $data = $request->validate([
            'soal' => ['required', 'integer', 'between:0,'.(count($kunci) - 1)],
            'jawaban' => ['required', 'integer', 'between:0,'.((int) config('kuis.jumlah_opsi', 4) - 1)],
        ]);
        $soal = (int) $data['soal'];

        return response()->json([
            'benar' => (int) $data['jawaban'] === $kunci[$soal],
            'kunci' => $kunci[$soal],
            'alasan' => config("kuis.alasan.{$modul}.{$soal}"),
        ]);
    }

    public function kuis(Request $request, int $modul): JsonResponse
    {
        $p = $this->baris($request, $modul);
        $kunci = config('kuis.kunci.'.$modul);
        abort_if(! is_array($kunci) || $kunci === [], 404);

        $total = count($kunci);
        $maksOpsi = (int) config('kuis.jumlah_opsi', 4) - 1;
        $data = $request->validate([
            'jawaban' => ['required', 'list', 'size:'.$total],
            'jawaban.*' => ['required', 'integer', 'between:0,'.$maksOpsi],
        ]);

        $salah = [];
        foreach ($kunci as $i => $jawabanBenar) {
            if ((int) $data['jawaban'][$i] !== $jawabanBenar) {
                $salah[] = $i;
            }
        }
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

        return response()->json([
            'lulus' => $lulus,
            'baruLulus' => $lulus && ! $lulusSebelumnya,
            'salah' => $salah,
            'progres' => $p->only(['modul', 'langkah', 'terakhir', 'terbaik', 'total']),
        ]);
    }
}
