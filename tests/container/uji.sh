#!/usr/bin/env bash
# Uji singkat container yang sudah menyala: bash tests/container/uji.sh http://localhost:8080
set -euo pipefail
alamat="${1:?alamat container}"
kue="$(mktemp)"

harap() { # harap <kode> <keterangan> <argumen curl...>
  local kode="$1" ket="$2"; shift 2
  local dapat
  dapat="$(curl -sS -o /tmp/uji-isi -w '%{http_code}' -b "$kue" -c "$kue" "$@")"
  if [ "$dapat" != "$kode" ]; then echo "GAGAL $ket: $dapat, seharusnya $kode"; head -c 600 /tmp/uji-isi; exit 1; fi
  echo "ok    $ket ($dapat)"
}

harap 200 "health check" "$alamat/up"
harap 200 "stylesheet" "$alamat/css/tokens.css"
harap 200 "service worker" "$alamat/sw.js"
# ETag harus dari isi: berkas yang berganti tanpa berganti ukuran tetap harus diunduh ulang oleh browser.
sidik="$(sha256sum public/sw.js | cut -c1-32)"
curl -sSI "$alamat/sw.js" | grep -i '^etag:' | grep -q "\"$sidik\"" || { echo "GAGAL ETag sw.js bukan dari isi berkas"; exit 1; }
harap 304 "berkas yang sama tidak diunduh ulang" -H "If-None-Match: \"$sidik\"" "$alamat/sw.js"
harap 200 "berkas versi lama diunduh ulang" -H 'If-None-Match: "bp7gftbeanls-2df"' "$alamat/sw.js"
harap 404 "alamat tidak ada" "$alamat/tidak-ada"
harap 404 "file .env tidak terbuka" "$alamat/.env"
harap 200 "halaman utama" "$alamat/"
grep -q 'name="lk-api" content="/api"' /tmp/uji-isi
token="$(sed -n 's/.*name="csrf-token" content="\([^"]*\)".*/\1/p' /tmp/uji-isi)"

kepala=(-H "X-CSRF-TOKEN: $token" -H 'Accept: application/json' -H 'Content-Type: application/json')
harap 401 "tamu ditolak" -H 'Accept: application/json' "$alamat/api/saya"
harap 419 "tanpa token CSRF ditolak" -H 'Accept: application/json' -X POST "$alamat/api/daftar"
email="uji-$RANDOM$RANDOM@contoh.test"
harap 201 "daftar" "${kepala[@]}" -d "{\"nama\":\"Uji\",\"email\":\"$email\",\"sandi\":\"sandi-uji-123\"}" "$alamat/api/daftar"
harap 200 "sesi tersimpan" -H 'Accept: application/json' "$alamat/api/saya"
grep -q "$email" /tmp/uji-isi
echo "Semua uji container lulus."
