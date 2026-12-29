# LogikaKu

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2ea44f?style=for-the-badge&logo=githubpages&logoColor=white)](https://alfadiazzz.github.io/LogikaKu/)
[![Tes API](https://github.com/alfadiazzz/LogikaKu/actions/workflows/tes.yml/badge.svg)](https://github.com/alfadiazzz/LogikaKu/actions/workflows/tes.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Laravel 13](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![PHP 8.3+](https://img.shields.io/badge/PHP-8.3%2B-777BB4?logo=php&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)

Media belajar **logika dan algoritma** interaktif untuk siswa SMK kelas X TKJ dan RPL — mencakup materi, latihan interaktif, kuis, flowchart, dan rekap progres.

🔗 **[Coba Demo Langsung](https://alfadiazzz.github.io/LogikaKu/)** · **[Lihat Semua 39 Layar](https://alfadiazzz.github.io/LogikaKu/#/layar)** · **[Panduan Berkontribusi](CONTRIBUTING.md)**

---

## Tampilan Aplikasi

| Halaman Utama (Landing) | Beranda (Dashboard Belajar) |
| :---: | :---: |
| ![Halaman Utama LogikaKu](docs/screenshots/landing.png) | ![Beranda Dashboard LogikaKu](docs/screenshots/beranda.png) |

## Fitur Utama

- **10 Modul Terstruktur:** Materi logika dan algoritma yang disusun khusus untuk siswa SMK kelas X TKJ & RPL.
- **Latihan Interaktif:** Tabel kebenaran, gerbang logika, proposisi, flowchart, dan penelusur pseudocode (mendukung ketuk dan pintasan keyboard penuh).
- **Simulator Pseudocode (Modul 8 sampai 10):** Ubah kodenya lalu jalankan baris demi baris. Kabel alur, isi variabel, dan keluaran bergerak mengikuti programnya. Semuanya berjalan di browser, dan perulangan tanpa henti diputus di langkah 1.000.
- **Kuis & Rekap Progres:** Bank 20 soal per modul, 10 soal acak tiap percobaan. Penilaian dilakukan di server (`config/kuis.php`), lengkap dengan syarat kelulusan dan penyimpanan nilai terbaik per modul.
- **Autentikasi & Keamanan:** Daftar, masuk, lupa/ganti kata sandi (Laravel 13 + Supabase Postgres dengan RLS aktif).
- **Zero Build Step Frontend:** HTML, CSS, dan JavaScript murni di `public/` yang ringan, plus dukungan mode terang/gelap dan *reduced motion*.
- **Dua Mode Jalan:** Bisa dijalankan sebagai **mode demo statis** (GitHub Pages + `localStorage`) atau **mode server penuh** (Laravel + Supabase/SQLite, siap deploy ke Vercel).

> **Tahap 2:** LogikaKu sekarang berjalan di **Laravel 13** dengan database **Supabase** (Postgres). Siswa bisa daftar, masuk, keluar, lupa dan ganti kata sandi, dan progres belajar (langkah modul dan nilai kuis) tersimpan di akun. Tampilannya tetap HTML, CSS, dan JavaScript biasa di `public/`, tanpa langkah build. Laravel menyajikan halaman itu dan menyediakan API kecil di `/api`.

## Menjalankan di laptop

Butuh PHP 8.3 atau lebih baru (dengan ekstensi `pdo_pgsql`, atau `pdo_sqlite` untuk mencoba tanpa Supabase) dan Composer.

```bash
composer install
cp .env.example .env
php artisan key:generate
```

Lalu isi koneksi database di `.env`:

- **Supabase:** proyek `logikaku` (region Singapura) sudah dibuat dan tabelnya sudah ada. Buka proyek itu di Supabase, klik **Connect**, pilih **Session pooler**, lalu cocokkan `DB_HOST` dengan host di sana. Isi `DB_PASSWORD` dengan kata sandi database (kalau lupa, buat baru di **Project Settings > Database > Reset database password**). `DB_SSLMODE=require` biarkan.
- **Tanpa Supabase (coba cepat):** ganti blok database dengan `DB_CONNECTION=sqlite` saja. Laravel memakai `database/database.sqlite`.

Kemudian:

```bash
php artisan migrate   # di Supabase akan menjawab "Nothing to migrate" karena tabelnya sudah ada
php artisan serve
```

Buka <http://localhost:8000>. File `.env` berisi kredensial dan tidak ikut di-commit.

Email lupa kata sandi di lokal memakai `MAIL_MAILER=log` (tautan ditulis ke `storage/logs/laravel.log`). Di produksi, email dikirim lewat SMTP **Brevo** (gratis 300 email/hari). Tanpa domain sendiri email tetap terkirim, tetapi Brevo mengganti alamat pengirimnya dan email lebih mudah masuk spam:

```env
MAIL_MAILER=smtp
MAIL_SCHEME=smtp
MAIL_HOST=smtp-relay.brevo.com
MAIL_PORT=587
MAIL_USERNAME=   # "Login" di Brevo > SMTP & API > SMTP
MAIL_PASSWORD=   # SMTP key dari halaman yang sama
MAIL_FROM_ADDRESS=   # alamat pengirim yang sudah diverifikasi di Brevo > Senders
MAIL_FROM_NAME=LogikaKu
```

Driver Resend (`resend/resend-php`) juga sudah terpasang kalau nanti punya domain sendiri: cukup ganti `MAIL_MAILER=resend` dan isi `RESEND_API_KEY`.

### Deploy ke Vercel (Gratis, tanpa kartu kredit)

Vercel membangun `Dockerfile` di repo ini dan menjalankannya sebagai container (PHP 8.3 dengan FrankenPHP, region **Singapore / `sin1`**). `vercel.json` mengirim semua alamat ke container itu. [Container Runtime](https://vercel.com/docs/functions/runtimes/container) Vercel masih beta tetapi tersedia di semua paket, dan paket Hobby hanya untuk pemakaian nonkomersial.

Langkah deploy:
1. Buka <https://vercel.com>, masuk memakai akun GitHub, lalu impor repo `LogikaKu`.
2. Di bagian **Environment Variables**, isi variabel rahasia berikut:
   - `APP_URL`: alamat proyek Vercel (misalnya `https://logikaku-zeta.vercel.app`).
   - `APP_KEY`: hasil `php artisan key:generate --show`.
   - `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`: dari Supabase > **Connect** > **Session pooler**.
   - `MAIL_*`: pengaturan SMTP Brevo seperti di atas.
   - `GURU_KODE_UNDANGAN`: kode yang wajib diisi saat mendaftar sebagai guru. Pakai teks acak yang panjang (misalnya hasil `openssl rand -hex 8`) dan bagikan hanya ke guru. Kosong berarti pendaftaran guru ditutup. Kalau bocor, ganti nilainya lalu deploy ulang. Akun guru yang sudah ada tidak terpengaruh.
   - `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` (opsional): untuk tombol Google, lihat bagian berikutnya.
3. Klik **Deploy**. Variabel produksi bawaan lainnya (misalnya `DB_CONNECTION=pgsql` dan `SESSION_DRIVER=database`) sudah diatur di `Dockerfile`. Rahasia tidak pernah ditulis di sana.

### Masuk dengan Google

1. Di [Google Auth Platform](https://console.cloud.google.com/auth/overview), buat OAuth client jenis **Web application**.
2. Isi **Authorized redirect URIs** dengan `APP_URL` ditambah `/auth/google/callback`, misalnya `https://logikaku-zeta.vercel.app/auth/google/callback`. Harus sama persis.
3. Isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` di server, lalu deploy ulang. Tombolnya hanya tampil kalau keduanya terisi.
4. Tekan **Publish app** di bagian Audience. Sebelum itu hanya akun di daftar penguji yang bisa masuk.

Kolom database-nya dibuat oleh migrasi `2026_12_29_000001_tambah_masuk_dengan_google`. Jalankan migrasi itu sebelum kodenya di-deploy.

### Mencoba container di laptop

Butuh Docker. Isi `APP_KEY`, `DB_HOST`, `DB_USERNAME`, dan `DB_PASSWORD` di `.env` dulu.

```bash
docker build -t logikaku .
docker run --rm -p 8080:80 --env-file .env -e SESSION_SECURE_COOKIE=false logikaku
```

Buka <http://localhost:8080>. Workflow `.github/workflows/container.yml` membangun image yang sama di setiap PR dan mencobanya dengan Postgres (`tests/container/uji.sh`).

### Tes

```bash
php artisan test
npm run test:js   # penerjemah pseudocode, tanpa npm install
```

Tes memakai SQLite di memori, jadi tidak menyentuh Supabase. Workflow `.github/workflows/tes.yml` menjalankannya di setiap PR.

### Pemantauan situs

Workflow `.github/workflows/pantau.yml` memeriksa <https://logikaku-zeta.vercel.app> setiap jam lewat `tools/cek_situs.sh`: `/up` (menjawab 500 kalau database tidak tersambung) dan halaman utama. Kalau tiga percobaan berturut-turut galat, run-nya gagal dengan pesan penyebab dan GitHub mengirim email ke pemilik jadwal, yaitu orang yang terakhir mengubah baris `cron`. Pemeriksaan ini tidak memakai rahasia.

- Emailnya butuh notifikasi Actions menyala di <https://github.com/settings/notifications>.
- GitHub mematikan jadwal di repo publik yang 60 hari tanpa aktivitas. Nyalakan lagi di tab **Actions** > **pantau**.
- Untuk mencoba sendiri: `bash tools/cek_situs.sh https://logikaku-zeta.vercel.app`, atau **Run workflow** di tab Actions.

## Keamanan data

- Kata sandi disimpan sebagai hash bcrypt oleh Laravel, tidak pernah di browser.
- Masuk dibatasi 6 percobaan per menit, lupa kata sandi 3 per menit.
- Jawaban "lupa kata sandi" selalu sama, ada atau tidak akunnya.
- Supabase membuka tabel di skema `public` lewat API REST-nya. Migrasi `kunci_tabel_dari_api_supabase` menyalakan Row Level Security tanpa policy di semua tabel, jadi kunci `anon` Supabase tidak bisa membaca data siswa. Laravel tetap bisa karena tersambung sebagai pemilik tabel.
- Jawaban kuis dikirim ke server dan dinilai satu per satu terhadap kunci jawaban di `config/kuis.php` (klien tidak bisa mengirim skor langsung). Lulus butuh 70% (7 dari 10).
- Modul terbuka berurutan di server juga: progres dan kuis Modul 2 dan seterusnya ditolak (403) sebelum modul sebelumnya lulus.
- Kunci dan penjelasan kuis tidak ada di `public/`. Server mengirimnya per soal lewat `/api/progres/{modul}/kuis/periksa` setelah siswa menjawab soal itu, dan hanya untuk modul yang sudah terbuka.
- Mendaftar sebagai guru butuh kode undangan (`GURU_KODE_UNDANGAN`), supaya siswa tidak bisa menyamar sebagai guru.
- Akun baru lewat Google selalu siswa. Akun guru tetap dibuat lewat formulir dengan kode undangan, lalu boleh masuk dengan Google kalau emailnya sama.
- Akun lama yang emailnya sama dengan akun Google disambungkan, dan progresnya tetap. Email akun lama tidak pernah diperiksa, jadi orang lain bisa saja sudah mendaftar memakai email itu. Karena itu kata sandi dan sesi lamanya dicabut saat disambungkan. Pemiliknya bisa membuat kata sandi baru dari Profil.
- Guru hanya melihat nama, email, progres, dan nilai siswa di kelasnya sendiri. Siswa melihat nama guru dan daftar data itu, lalu menyetujuinya sebelum bergabung, dan bisa keluar kapan saja.
- Nama dan email di CSV diberi tanda `'` di depan kalau diawali `=`, `+`, `-`, atau `@`, supaya tidak dijalankan sebagai rumus.
- Setiap percobaan memakai 10 soal yang dipilih acak oleh server dari bank 20 soal. Pilihannya disimpan di tabel `cache` selama 24 jam, dan hanya soal itu yang dinilai. Membuka kuis lagi membatalkan percobaan sebelumnya, dan percobaan yang sudah dinilai tidak bisa dinilai ulang.
- Latihan ulang (`#/modul/N/ulang`) hanya berisi soal yang jawaban terakhirnya salah. Soalnya diperiksa lewat `/kuis/periksa`, jadi nilai dan modul yang terbuka tidak berubah. Id soal yang salah disimpan di `localStorage` perangkat itu, terpisah per akun dan tanpa kunci, jadi tidak ikut pindah ke perangkat lain.
- Batasnya: dua percobaan rata-rata berbagi 5 soal, jadi siswa yang mengulang berkali-kali tetap bisa menghafal banknya. Siswa yang memanggil API langsung juga bisa memeriksa soal dulu sebelum mengirim jawaban. Kunci juga tetap terbaca di versi demo GitHub Pages (tidak punya server) dan di `config/kuis.php` selama repo ini publik.

## API

Semua rute di grup `web` (sesi cookie dan token CSRF dari `<meta name="csrf-token">`).

| Rute | Guna |
|---|---|
| `POST /api/daftar` | `nama`, `email`, `sandi`, dan `peran` (`siswa` atau `guru`). Guru juga wajib mengirim `kode_guru`. Membuat akun lalu langsung masuk. |
| `POST /api/masuk` | `email`, `sandi`. |
| `POST /api/keluar` | Mengakhiri sesi. |
| `POST /api/lupa-sandi` | `email`. Mengirim tautan ke `#/sandi-baru?token=...&email=...`, berlaku 30 menit. |
| `POST /api/sandi-baru` | `token`, `email`, `sandi`. |
| `GET /api/saya` | Nama, email, dan progres per modul. Butuh masuk. |
| `PUT /api/sandi` | `lama`, `baru`. Butuh masuk. |
| `POST /api/progres/{modul}/langkah` | `langkah` 1 (materi) atau 2 (latihan). Tidak pernah turun. 403 kalau modul masih terkunci. |
| `POST /api/progres/{modul}/kuis/mulai` | Memulai percobaan baru. Menjawab `soal`, yaitu 10 id soal acak seperti `"4-07"`. Paling banyak 20 kali per menit. 403 kalau modul masih terkunci. |
| `POST /api/progres/{modul}/kuis/periksa` | `soal` (id soal) dan `jawaban` (indeks opsi 0–3). Menjawab `benar`, `kunci`, dan `alasan` untuk soal itu saja, tanpa mengubah progres. Paling banyak 60 kali per menit. 403 kalau modul masih terkunci. |
| `POST /api/progres/{modul}/kuis` | `jawaban` (objek `{ id soal: indeks opsi 0–3 }`, tepat 10 soal dari percobaan yang berjalan). Server menghitung skor; nilai 70 ke atas meluluskan modul dan nilai terbaik disimpan. Jawabannya berisi `lulus`, `baruLulus`, `salah` (id soal yang salah), dan `progres`. 409 kalau soalnya bukan dari percobaan yang berjalan. 403 kalau modul masih terkunci. |
| `POST /api/kelas/pratinjau` | `kode`. Menjawab nama kelas, nama guru, dan `sudahGabung`, tanpa mendaftarkan siswa. 403 untuk akun guru. |
| `POST /api/kelas/gabung` | `kode` dan `setuju: true`. Tanpa persetujuan ditolak (422). 403 untuk akun guru. |
| `DELETE /api/kelas/{kelas}/keanggotaan` | Siswa keluar dari kelas. Progresnya tetap di akun. |
| `GET /api/guru/kelas`, `POST /api/guru/kelas` | Daftar kelas guru, dan membuat kelas (`nama`). Khusus akun guru. |
| `GET /api/guru/kelas/{kelas}`, `GET .../csv` | Rekap siswa dan unduhan CSV. Khusus pemilik kelas, begitu juga tiga rute di bawah. |
| `PUT /api/guru/kelas/{kelas}` | `nama`. Mengganti nama kelas. |
| `POST /api/guru/kelas/{kelas}/kode` | Membuat kode baru. Kode lama langsung tidak berlaku, anggota tetap. |
| `DELETE /api/guru/kelas/{kelas}/siswa/{siswa}` | Mengeluarkan siswa. Akun dan progresnya tidak terhapus. |

## Mode demo dan GitHub Pages

GitHub Pages tidak bisa menjalankan PHP. Workflow `.github/workflows/pages.yml` menerbitkan **mode demo**: tampilan yang sama tanpa dua baris bertanda `mode-server` di `resources/views/app.blade.php`. Karena tidak ada server yang memeriksa jawaban, workflow itu juga menempelkan kunci kuis ke `data/contoh.js` versi demo dengan `tools/kunci_demo.php`. Tanpa baris itu, `public/js/status.js` memakai data contoh siswa **Dimas** dan menyimpan progres di `localStorage`, seperti prototype tahap 1. Syarat terbit: repo publik dan **Settings > Pages > Source** diisi **GitHub Actions**.

Versi Laravel siap dideploy ke **Vercel** menggunakan `vercel.json` dan `api/index.php` (lihat bagian *Deploy ke Vercel* di atas).

## Daftar semua layar

Buka `#/layar`. Halaman ini berisi tautan ke 39 layar dari desain, termasuk state khusus seperti `?gagal`, `?kosong`, `?offline`, `?memuat`, dan `?demo=...`. Halaman ini hanya ada di mode demo (misalnya GitHub Pages); di mode server alamatnya menampilkan 404. Di mode server, `?demo` pada kuis, hasil, dan sertifikat diabaikan, layar contoh tidak mengubah akun sungguhan, dan layar selain Landing, Masuk, Daftar, dan lupa kata sandi meminta masuk dulu.

## Struktur

| Bagian | Isi |
|---|---|
| `resources/views/app.blade.php` | Satu halaman; rute memakai hash (`#/beranda`, `#/modul/4/kuis`, dan seterusnya). |
| `routes/web.php` | Halaman utama dan rute `/api`. |
| `app/Http/Controllers/Api/` | `AkunController` (daftar, masuk, keluar, ganti sandi), `SandiController` (lupa sandi), `ProgresController`. |
| `app/Models/` | `User` dan `Progres` (satu baris per siswa per modul). |
| `database/migrations/` | Tabel bawaan Laravel, `progres`, dan penguncian RLS untuk Supabase. |
| `tests/Feature/` | Tes API. |
| `public/css/tokens.css` | Variabel warna, ukuran, jarak, dan gerak. **Dibuat otomatis**, jangan diedit langsung. |
| `public/css/dasar.css`, `komponen.css`, `layar.css` | Tata letak dasar, komponen, dan gaya per layar. Semua nilai memakai token, tanpa kode HEX. |
| `public/css/gerak.css` | Animasi tambahan, termasuk gerak Landing (judul muncul dari blur, kartu menyebar, isi muncul saat digulir, panel Cara belajar, kabel kaki halaman; diatur `LK.gerakLanding` di `js/layar/auth.js`). Mati otomatis dengan "Kurangi animasi". |
| `config/kuis.php` | Kunci jawaban dan penjelasan kuis, dihubungkan ke soal di `public/data/contoh.js` lewat id soal. Id tidak boleh diubah atau dipakai ulang. |
| `tools/kunci_demo.php` | Mencetak kunci kuis sebagai JavaScript, hanya untuk versi demo. |
| `public/data/contoh.js` | Isi belajar: 10 modul, materi, latihan, soal kuis (tanpa kunci), dan data contoh Dimas untuk mode demo. |
| `public/js/status.js` | Pengaturan tampilan, sesi, progres, dan `LK.api` untuk bicara dengan Laravel. |
| `public/js/komponen.js`, `ikon.js` | Pembuat komponen dan ikon Lucide. |
| `public/js/lencana.js` | Gambar SVG 10 lencana, siluetnya, dan versi 3D untuk modal lencana. |
| `public/js/app.js` | Router, kerangka aplikasi, modal, dan pengumuman pembaca layar. |
| `public/js/pindah.js` | Transisi antarlayar (View Transitions): arah, kartu yang menyambung ke kepala modul, dan ketukan selama animasi. |
| `public/js/layar/*.js` | Isi tiap layar. |
| `design/tokens.json` | Token dari handoff desain. |
| `tools/cek_situs.sh` | Memeriksa situs dan databasenya; dijalankan tiap jam oleh `pantau.yml`. |
| `tools/buat_tokens.py` | Membuat ulang `public/css/tokens.css` dari `design/tokens.json`. Tambahkan `--cek` untuk memeriksa tanpa menulis; CI menjalankannya di setiap push dan PR. |

## Yang disimpan di browser

`localStorage` hanya menyimpan `logikaku-pengaturan` (tema, ukuran teks, kurangi animasi). Di mode server ada juga `logikaku-antrean` (langkah belajar yang belum terkirim, dikelompokkan per email akun dan dihapus setelah terkirim). Di mode demo ada juga `logikaku-sesi` (progres contoh). Kata sandi tidak pernah disimpan di browser.

## Aksesibilitas

- Mode terang, gelap, dan otomatis; ukuran teks Normal atau Besar. Tombol bulan/matahari di top bar, sidebar, landing, dan halaman akun langsung berganti terang atau gelap.
- Sidebar desktop tetap di tempat saat halaman digulir, dan guliran di sidebar berhenti di ujungnya tanpa ikut menggulir halaman.
- `prefers-reduced-motion` dan saklar "Kurangi animasi" di Profil mematikan animasi arus.
- Latihan proposisi dan flowchart bisa diselesaikan hanya dengan ketuk (tanpa seret) dan dengan keyboard.
- Pintasan keyboard: T/F dan panah di tabel kebenaran, A sampai D di kuis, 1 sampai 3 untuk memilih gerbang, panah di penelusur pseudocode, Esc menutup modal.

## Berkontribusi

Masukan, laporan bug, dan tambahan materi/soal latihan sangat diterima! Silakan baca [CONTRIBUTING.md](CONTRIBUTING.md) sebelum membuka Issue atau Pull Request.

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE).
