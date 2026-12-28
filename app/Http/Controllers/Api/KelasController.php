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

    private function pastikanBukanGuru(Request $request): User
    {
        $user = $request->user();
        abort_if($user->adalahGuru(), 403, 'Akun guru tidak bisa bergabung ke kelas. Pakai akun siswa.');

        return $user;
    }

    private function namaKelas(Request $request): string
    {
        return trim($request->validate([
            'nama' => ['required', 'string', 'max:80'],
        ], [
            'nama.required' => 'Nama kelas belum diisi.',
            'nama.max' => 'Nama kelas maksimal 80 karakter.',
        ])['nama']);
    }

    /** Baris kelas untuk daftar kelas guru. */
    private function barisKelas(Kelas $kelas): array
    {
        return [
            'id' => $kelas->id,
            'nama' => $kelas->nama,
            'kode' => $kelas->kode,
            'jumlahSiswa' => $kelas->siswa_count ?? $kelas->siswa()->count(),
        ];
    }

    /** Daftar kelas milik guru yang sedang masuk. */
    public function daftar(Request $request): JsonResponse
    {
        $guru = $this->pastikanGuru($request);
        $kelas = $guru->kelasDiajar()
            ->withCount('siswa')
            ->latest()
            ->get()
            ->map(fn (Kelas $k) => $this->barisKelas($k));

        return response()->json(['kelas' => $kelas]);
    }

    /** Membuat kelas baru dengan kode gabung unik. */
    public function buat(Request $request): JsonResponse
    {
        $guru = $this->pastikanGuru($request);
        $kelas = Kelas::create([
            'guru_id' => $guru->id,
            'nama' => $this->namaKelas($request),
            'kode' => Kelas::buatKodeUnik(),
        ]);

        return response()->json(['kelas' => $this->barisKelas($kelas)], 201);
    }

    public function ubahNama(Request $request, Kelas $kelas): JsonResponse
    {
        $this->pastikanPemilik($request, $kelas);
        $kelas->update(['nama' => $this->namaKelas($request)]);

        return response()->json(['kelas' => $this->barisKelas($kelas)]);
    }

    /** Kode lama langsung tidak berlaku. Siswa yang sudah bergabung tetap di kelas. */
    public function gantiKode(Request $request, Kelas $kelas): JsonResponse
    {
        $this->pastikanPemilik($request, $kelas);
        $kelas->update(['kode' => Kelas::buatKodeUnik()]);

        return response()->json(['kelas' => $this->barisKelas($kelas)]);
    }

    /** Akun dan progres siswa tidak ikut terhapus, hanya keanggotaannya. */
    public function keluarkanSiswa(Request $request, Kelas $kelas, int $siswa): JsonResponse
    {
        $this->pastikanPemilik($request, $kelas);
        abort_unless($kelas->siswa()->detach($siswa), 404, 'Siswa ini sudah tidak ada di kelas.');

        return response()->json($this->susunRekap($kelas));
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
        $sudahMulai = 0;
        $jumlahRata = 0;
        $jumlahPunyaSkor = 0;

        foreach ($siswaList as $s) {
            $peta = $s->progres->keyBy('modul');
            $modul = [];
            $lulus = 0;
            $totPersen = 0;
            $nSkor = 0;
            $mulai = false;
            $belumLulus = [];

            for ($m = 1; $m <= ProgresController::JUMLAH_MODUL; $m++) {
                $p = $peta->get($m);
                $langkah = $p ? (int) $p->langkah : 0;
                $terbaik = $p && $p->terbaik !== null ? (int) $p->terbaik : null;
                $total = $p && $p->total ? (int) $p->total : 10;
                $persen = $terbaik !== null ? (int) round(($terbaik / $total) * 100) : null;

                if ($langkah >= 3) {
                    $lulus++;
                } elseif ($persen !== null) {
                    $belumLulus[] = $m;
                }
                $mulai = $mulai || $langkah > 0 || $persen !== null;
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

            if ($mulai) {
                $sudahMulai++;
            }

            /* Dilihat per modul, bukan dari rata-rata: nilai lama yang bagus bisa menutupi modul yang macet. */
            $status = match (true) {
                $lulus >= ProgresController::JUMLAH_MODUL => 'selesai',
                $belumLulus !== [] => 'perlu_bantu',
                $mulai => 'berjalan',
                default => 'belum_mulai',
            };

            $baris[] = [
                'id' => $s->id,
                'nama' => $s->name,
                'email' => $s->email,
                'modul' => $modul,
                'lulus' => $lulus,
                'rata' => $rata,
                'status' => $status,
                'belumLulus' => $belumLulus,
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
                'sudahMulai' => $sudahMulai,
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

    /**
     * Nama dan email diisi siswa, jadi tidak boleh terbaca sebagai rumus di Excel atau LibreOffice.
     * Titik koma ikut diganti karena Excel berbahasa Indonesia memakainya sebagai pemisah kolom.
     */
    private function selAman(string $teks): string
    {
        $teks = trim(preg_replace('/[\t\r\n]+/', ' ', str_replace(';', ',', $teks)));

        return preg_match('/^[=+\-@＝＋－＠]/u', $teks) ? "'".$teks : $teks;
    }

    /** Unduh rekap nilai kelas dalam format CSV (UTF-8 BOM agar rapi di Excel). */
    public function eksporCsv(Request $request, Kelas $kelas): Response
    {
        $this->pastikanPemilik($request, $kelas);
        $rekap = $this->susunRekap($kelas);

        $barisCsv = [];
        $barisCsv[] = ['Nama', 'Email', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'Modul Lulus', 'Rata-rata (%)'];

        foreach ($rekap['siswa'] as $s) {
            $row = [$this->selAman($s['nama']), $this->selAman($s['email'])];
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
            /* escape kosong: tanpa ini, nama berisi \" bisa memecah sel. */
            fputcsv($stream, $r, escape: '');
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

    private function kelasDariKode(Request $request): Kelas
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

        return $kelas;
    }

    /** Nama kelas dan guru untuk diperiksa siswa. Belum mendaftarkan siapa pun. */
    public function pratinjau(Request $request): JsonResponse
    {
        $siswa = $this->pastikanBukanGuru($request);
        $kelas = $this->kelasDariKode($request);

        return response()->json(['kelas' => [
            'nama' => $kelas->nama,
            'guru' => $kelas->guru?->name ?? 'Guru',
            'sudahGabung' => $siswa->kelasDiikuti()->whereKey($kelas->id)->exists(),
        ]]);
    }

    /** Siswa bergabung memakai kode dari guru, setelah menyetujui data yang akan terlihat. */
    public function gabung(Request $request): JsonResponse
    {
        $siswa = $this->pastikanBukanGuru($request);
        $kelas = $this->kelasDariKode($request);
        $request->validate(['setuju' => ['accepted']], [
            'setuju.accepted' => 'Muat ulang halaman, lalu setujui data yang akan dilihat guru sebelum bergabung.',
        ]);

        $siswa->kelasDiikuti()->syncWithoutDetaching([$kelas->id]);

        return response()->json([
            'kelas' => [
                'id' => $kelas->id,
                'nama' => $kelas->nama,
                'kode' => $kelas->kode,
                'guru' => $kelas->guru?->name ?? 'Guru',
            ],
            'akun' => $siswa->fresh()->untukTampilan(),
        ]);
    }

    /** Siswa keluar dari kelas. Progresnya tetap di akun, tetapi guru kelas itu tidak bisa melihatnya lagi. */
    public function keluar(Request $request, Kelas $kelas): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->kelasDiikuti()->detach($kelas->id), 404, 'Kamu sudah tidak ada di kelas ini.');

        return response()->json(['akun' => $user->fresh()->untukTampilan()]);
    }
}
