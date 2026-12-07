<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kelas;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/*
 * Pengelolaan kelas untuk Dasbor Guru dan gabung kelas untuk siswa.
 */
class KelasController extends Controller
{
    private function pastikanGuru(Request $request): User
    {
        $user = $request->user();
        abort_unless($user && $user->adalahGuru(), 403, 'Halaman ini khusus akun guru.');

        return $user;
    }

    private function pastikanPemilik(Request $request, Kelas $kelas): User
    {
        $guru = $this->pastikanGuru($request);
        abort_unless($kelas->guru_id === $guru->id, 403, 'Kamu tidak memiliki akses ke kelas ini.');

        return $guru;
    }

    /** Daftar kelas milik guru yang sedang masuk. */
    public function daftar(Request $request): JsonResponse
    {
        $guru = $this->pastikanGuru($request);
        $kelas = $guru->kelasDiajar()
            ->withCount('siswa')
            ->latest()
            ->get()
            ->map(fn (Kelas $k) => [
                'id' => $k->id,
                'nama' => $k->nama,
                'kode' => $k->kode,
                'jumlahSiswa' => $k->siswa_count,
            ]);

        return response()->json(['kelas' => $kelas]);
    }

    /** Membuat kelas baru dengan kode gabung unik. */
    public function buat(Request $request): JsonResponse
    {
        $guru = $this->pastikanGuru($request);
        $data = $request->validate([
            'nama' => ['required', 'string', 'max:80'],
        ], [
            'nama.required' => 'Nama kelas belum diisi.',
            'nama.max' => 'Nama kelas maksimal 80 karakter.',
        ]);

        $kelas = Kelas::create([
            'guru_id' => $guru->id,
            'nama' => trim($data['nama']),
            'kode' => Kelas::buatKodeUnik(),
        ]);

        return response()->json([
            'kelas' => [
                'id' => $kelas->id,
                'nama' => $kelas->nama,
                'kode' => $kelas->kode,
                'jumlahSiswa' => 0,
            ],
        ], 201);
    }

    /** Menyusun matriks progres 10 modul untuk seluruh siswa dalam satu kelas. */
    private function susunRekap(Kelas $kelas): array
    {
        $siswaList = $kelas->siswa()
            ->with('progres')
            ->orderBy('users.name')
            ->get();

        $baris = [];
        $lulusSemua = 0;
        $jumlahRata = 0;
        $jumlahPunyaSkor = 0;

        foreach ($siswaList as $s) {
            $peta = $s->progres->keyBy('modul');
            $modul = [];
            $lulus = 0;
            $totPersen = 0;
            $nSkor = 0;

            for ($m = 1; $m <= ProgresController::JUMLAH_MODUL; $m++) {
                $p = $peta->get($m);
                $langkah = $p ? (int) $p->langkah : 0;
                $terbaik = $p && $p->terbaik !== null ? (int) $p->terbaik : null;
                $total = $p && $p->total ? (int) $p->total : 10;
                $persen = $terbaik !== null ? (int) round(($terbaik / $total) * 100) : null;

                if ($langkah >= 3) {
                    $lulus++;
                }
                if ($persen !== null) {
                    $totPersen += $persen;
                    $nSkor++;
                }

                $modul[] = [
                    'modul' => $m,
                    'langkah' => $langkah,
                    'persen' => $persen,
                ];
            }

            $rata = $nSkor > 0 ? (int) round($totPersen / $nSkor) : null;
            if ($lulus >= ProgresController::JUMLAH_MODUL) {
                $lulusSemua++;
            }
            if ($rata !== null) {
                $jumlahRata += $rata;
                $jumlahPunyaSkor++;
            }

            $status = $lulus >= ProgresController::JUMLAH_MODUL
                ? 'selesai'
                : ($rata !== null && $rata < 70 ? 'perlu_bantu' : 'berjalan');

            $baris[] = [
                'id' => $s->id,
                'nama' => $s->name,
                'email' => $s->email,
                'modul' => $modul,
                'lulus' => $lulus,
                'rata' => $rata,
                'status' => $status,
            ];
        }

        return [
            'kelas' => [
                'id' => $kelas->id,
                'nama' => $kelas->nama,
                'kode' => $kelas->kode,
            ],
            'ringkasan' => [
                'jumlahSiswa' => count($baris),
                'lulusSemua' => $lulusSemua,
                'rataKelas' => $jumlahPunyaSkor > 0 ? (int) round($jumlahRata / $jumlahPunyaSkor) : null,
            ],
            'siswa' => $baris,
        ];
    }

    /** Detail kelas dan matriks 10 LED seluruh siswa. */
    public function detail(Request $request, Kelas $kelas): JsonResponse
    {
        $this->pastikanPemilik($request, $kelas);

        return response()->json($this->susunRekap($kelas));
    }

    /** Unduh rekap nilai kelas dalam format CSV (UTF-8 BOM agar rapi di Excel). */
    public function eksporCsv(Request $request, Kelas $kelas): Response
    {
        $this->pastikanPemilik($request, $kelas);
        $rekap = $this->susunRekap($kelas);

        $barisCsv = [];
        $barisCsv[] = ['Nama', 'Email', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'Modul Lulus', 'Rata-rata (%)'];

        foreach ($rekap['siswa'] as $s) {
            $row = [$s['nama'], $s['email']];
            foreach ($s['modul'] as $m) {
                $row[] = $m['persen'] === null ? '-' : (string) $m['persen'];
            }
            $row[] = $s['lulus'].'/10';
            $row[] = $s['rata'] === null ? '-' : (string) $s['rata'];
            $barisCsv[] = $row;
        }

        $stream = fopen('php://temp', 'r+');
        fwrite($stream, "\xEF\xBB\xBF");
        foreach ($barisCsv as $r) {
            fputcsv($stream, $r);
        }
        rewind($stream);
        $isi = stream_get_contents($stream);
        fclose($stream);

        $slug = Str::slug($kelas->nama) ?: 'kelas';

        return response($isi, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="Rekap-LogikaKu-'.$slug.'.csv"',
        ]);
    }

    /** Siswa bergabung ke kelas memakai kode dari guru. */
    public function gabung(Request $request): JsonResponse
    {
        $kode = Str::upper(trim((string) $request->input('kode', '')));
        $request->merge(['kode' => $kode]);
        $request->validate([
            'kode' => ['required', 'string', 'max:12'],
        ], [
            'kode.required' => 'Kode kelas belum diisi.',
        ]);

        $kelas = Kelas::with('guru:id,name')->where('kode', $kode)->first();
        if (! $kelas) {
            throw ValidationException::withMessages([
                'kode' => 'Kode kelas tidak ditemukan. Periksa kembali kode dari gurumu.',
            ]);
        }

        $user = $request->user();
        $user->kelasDiikuti()->syncWithoutDetaching([$kelas->id]);

        return response()->json([
            'kelas' => [
                'id' => $kelas->id,
                'nama' => $kelas->nama,
                'kode' => $kelas->kode,
                'guru' => $kelas->guru?->name ?? 'Guru',
            ],
            'akun' => $user->fresh()->untukTampilan(),
        ]);
    }
}
