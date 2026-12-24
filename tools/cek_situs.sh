#!/usr/bin/env bash
# Memeriksa situs dan databasenya: bash tools/cek_situs.sh https://logikaku-zeta.vercel.app
# Keluar 0 kalau sehat, 1 kalau galat. Hanya membuka halaman publik, tanpa rahasia.
# COBA dan JEDA mengatur jumlah percobaan dan detik di antaranya, supaya gangguan sesaat tidak dilaporkan.
set -uo pipefail
alamat="${1:?alamat situs}"
alamat="${alamat%/}"
isi="$(mktemp)"
trap 'rm -f "$isi"' EXIT

buka() { # buka <jalur> <argumen curl...>; mengisi $kode dan $isi
  local jalur="$1"; shift
  : > "$isi"
  kode="$(curl -sS -m 30 -o "$isi" -w '%{http_code}' "$@" "$alamat$jalur")" || kode="000"
}

periksa() { # mengisi $pesan kalau galat
  buka /up -H 'Accept: application/json'
  if [ "$kode" = 000 ]; then pesan="Situs tidak bisa dihubungi atau tidak menjawab dalam 30 detik. Periksa deploy di Vercel."; return 1; fi
  if [ "$kode" = 500 ] && grep -q '"status":"down"' "$isi"; then
    pesan="Database tidak tersambung (/up menjawab 500). Buka proyek logikaku di Supabase, lalu Restart project kalau databasenya mati."; return 1
  fi
  if [ "$kode" != 200 ]; then pesan="/up menjawab $kode, seharusnya 200. Periksa log aplikasi di Vercel."; return 1; fi

  # Halaman utama membuka sesi di database, jadi ikut gagal kalau tabelnya tidak bisa dipakai.
  buka /
  if [ "$kode" != 200 ]; then pesan="Halaman utama menjawab $kode, seharusnya 200. Periksa database di Supabase, lalu log aplikasi di Vercel."; return 1; fi
  if ! grep -q 'name="lk-api" content="/api"' "$isi"; then pesan="Halaman utama terbuka tetapi isinya bukan LogikaKu."; return 1; fi
}

coba="${COBA:-3}"
for ((i = 1; i <= coba; i++)); do
  if periksa; then
    echo "Sehat: $alamat terbuka dan databasenya tersambung."
    exit 0
  fi
  echo "Percobaan $i dari $coba: $pesan"
  if ((i < coba)); then sleep "${JEDA:-20}"; fi
done

echo "::error title=LogikaKu galat::$pesan"
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then printf '## LogikaKu galat\n\n%s\n\nAlamat: %s\n' "$pesan" "$alamat" >> "$GITHUB_STEP_SUMMARY"; fi
exit 1
