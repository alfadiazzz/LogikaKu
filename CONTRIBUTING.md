# Panduan Berkontribusi di LogikaKu

Terima kasih sudah tertarik berkontribusi pada **LogikaKu** — media belajar logika dan algoritma untuk siswa SMK kelas X TKJ dan RPL. Kontribusi sekecil apa pun sangat berarti, mulai dari perbaikan typo materi, penambahan soal latihan, hingga pengembangan fitur baru.

## Cara Memulai

1. **Fork** repository ini ke akun GitHub kamu.
2. **Clone** hasil fork ke komputer lokal:
   ```bash
   git clone https://github.com/<username-kamu>/LogikaKu.git
   cd LogikaKu
   ```
3. Siapkan lingkungan lokal (butuh PHP 8.3+, Composer, dan opsional Node.js untuk tes E2E):
   ```bash
   composer install
   cp .env.example .env
   php artisan key:generate
   ```
4. Untuk pengembangan cepat tanpa Supabase, ubah koneksi database di `.env` menjadi `DB_CONNECTION=sqlite`, lalu jalankan:
   ```bash
   php artisan migrate
   php artisan serve
   ```
5. Buat branch baru dari `main` sesuai jenis perubahan:
   ```bash
   git checkout -b feat/nama-fitur
   # atau: fix/perbaikan-bug, docs/update-materi
   ```

## Area Kontribusi Utama

- **Materi, Latihan, dan Kuis:** `public/data/contoh.js`
- **Tampilan & Layar (HTML/CSS/JS tanpa build step):** `public/js/layar/`, `public/js/`, dan `public/css/`
- **Backend & API Laravel:** `routes/web.php`, `app/Http/Controllers/Api/`, dan `app/Models/`
- **Token Desain:** `design/tokens.json` (regenerasi CSS via `tools/buat_tokens.py`)

## Menjalankan Pengujian

Sebelum membuka Pull Request, pastikan pengujian yang relevan berjalan lancar:

- **Tes API / Feature (PHPUnit / Laravel):**
  ```bash
  php artisan test
  ```
- **Penerjemah pseudocode di simulator** (Node 22, tanpa `npm install`):
  ```bash
  npm run test:js
  ```
- **Kecocokan token desain** (`public/css/tokens.css` harus sama dengan hasil skrip):
  ```bash
  python3 tools/buat_tokens.py --cek
  ```
- **Tes End-to-End (Playwright):**
  ```bash
  npm install
  CACHE_STORE=array GURU_KODE_UNDANGAN=kode-uji-lokal php artisan serve --port=8010   # di terminal lain
  npm run test:e2e
  ```
  `CACHE_STORE=array` mematikan batas 10 pendaftaran per menit, yang terlampaui karena tiap tes mendaftarkan siswa baru. `GURU_KODE_UNDANGAN` harus `kode-uji-lokal`, karena nilai itu yang diisi tes saat mendaftar sebagai guru.

## Alur Pull Request

1. Pastikan commit rapi dan pesan commit menjelaskan *apa* dan *mengapa* perubahan dilakukan.
2. Pastikan tidak ada file sensitif (seperti `.env`) yang ikut ter-commit.
3. Buka **Pull Request** ke branch `main` dan isi template PR yang tersedia dengan jelas.
4. Jika mengubah tampilan UI, sertakan *screenshot* sebelum dan sesudah (termasuk mode terang/gelap bila relevan).

## Melaporkan Bug atau Mengusulkan Materi

Gunakan tab **Issues** dan pilih template yang sesuai (**Laporan Bug** atau **Usulan Fitur / Materi**) agar diskusi lebih terstruktur.
