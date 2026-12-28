/* Layar 23 Dasbor Guru (Gaya A: Panel Ringkas + Matriks 10 LED).
 * Berjalan di mode server (API Laravel + Supabase) maupun mode demo (?demo=kelas / !LK.server). */
(function () {
  var I = LK.ikon, esc = LK.esc, K = LK.k;

  var DATA_DEMO = {
    daftar: [{ id: 1, nama: "X TKJ 1", kode: "LK-TKJ1A", jumlahSiswa: 6 }],
    detail: {
      kelas: { id: 1, nama: "X TKJ 1", kode: "LK-TKJ1A" },
      ringkasan: { jumlahSiswa: 6, sudahMulai: 5, lulusSemua: 2, rataKelas: 82 },
      siswa: [
        { id: 1, nama: "Alya Rahmawati", email: "alya@siswa.logikaku.test", lulus: 10, rata: 92, status: "selesai", modul: [90, 90, 100, 90, 80, 90, 100, 90, 90, 100].map(function (p, i) { return { modul: i + 1, langkah: 3, persen: p }; }) },
        { id: 2, nama: "Dimas Pratama", email: "dimas@siswa.logikaku.test", lulus: 7, rata: 81, status: "berjalan", modul: [90, 80, 90, 80, 70, 80, 80, null, null, null].map(function (p, i) { return { modul: i + 1, langkah: p === null ? 0 : p >= 70 ? 3 : 2, persen: p }; }) },
        { id: 3, nama: "Bagas Saputra", email: "bagas@siswa.logikaku.test", lulus: 5, rata: 74, status: "berjalan", modul: [80, 70, 80, 70, 70, null, null, null, null, null].map(function (p, i) { return { modul: i + 1, langkah: p === null ? 0 : p >= 70 ? 3 : 2, persen: p }; }) },
        { id: 4, nama: "Nadia Putri", email: "nadia@siswa.logikaku.test", lulus: 3, rata: 68, status: "perlu_bantu", belumLulus: [4], modul: [80, 70, 70, 50, null, null, null, null, null, null].map(function (p, i) { return { modul: i + 1, langkah: p === null ? 0 : p >= 70 ? 3 : 2, persen: p }; }) },
        { id: 5, nama: "Rafi Kurniawan", email: "rafi@siswa.logikaku.test", lulus: 0, rata: null, status: "belum_mulai", modul: [null, null, null, null, null, null, null, null, null, null].map(function (p, i) { return { modul: i + 1, langkah: p === null ? 0 : p >= 70 ? 3 : 2, persen: p }; }) },
        { id: 6, nama: "Siti Nurhaliza", email: "siti@siswa.logikaku.test", lulus: 10, rata: 95, status: "selesai", modul: [100, 90, 100, 90, 90, 100, 90, 100, 90, 100].map(function (p, i) { return { modul: i + 1, langkah: 3, persen: p }; }) }
      ]
    }
  };

  function statusChip(s) {
    if (s.status === "selesai") return K.chip("success", "Selesai");
    if (s.status === "perlu_bantu") return K.chip("error", "Perlu bantu") + '<span class="g-email">Modul ' + s.belumLulus.join(", ") + " belum lulus</span>";
    if (s.status === "belum_mulai") return K.chip("muted", "Belum mulai");
    return K.chip("accent", "Berjalan");
  }

  function matriksLed(modulList) {
    /* Label membacakan status tiap modul, karena warna LED tidak terdengar oleh pembaca layar. */
    var grup = [["Lulus", function (m) { return m.langkah >= 3; }], ["Sedang belajar", function (m) { return m.langkah > 0 && m.langkah < 3; }], ["Belum", function (m) { return !(m.langkah > 0); }]];
    var label = grup.map(function (g) {
      var no = modulList.filter(g[1]).map(function (m) { return m.modul; });
      return no.length ? g[0] + ": modul " + no.join(", ") + "." : "";
    }).filter(Boolean).join(" ");
    return '<div class="g-leds" role="img" aria-label="' + label + '">' + modulList.map(function (m) {
      var cls = m.langkah >= 3 ? "ok" : m.langkah > 0 ? "run" : "off";
      var tip = "Modul " + m.modul + ": " + (m.persen !== null ? m.persen + "%" : m.langkah > 0 ? "sedang belajar" : "belum");
      return '<span class="g-led ' + cls + '" title="' + esc(tip) + '">' + m.modul + "</span>";
    }).join("") + "</div>";
  }

  /* Sama dengan selAman() di KelasController: nama atau email tidak boleh terbaca sebagai rumus. */
  function selAman(teks) {
    var t = teks.replace(/;/g, ",").replace(/[\t\r\n]+/g, " ").trim();
    return /^[=+\-@＝＋－＠]/.test(t) ? "'" + t : t;
  }

  function unduhCsvDemo(detail) {
    var baris = [["Nama", "Email", "M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10", "Modul Lulus", "Rata-rata (%)"]];
    detail.siswa.forEach(function (s) {
      var r = [selAman(s.nama), selAman(s.email)];
      s.modul.forEach(function (m) { r.push(m.persen === null ? "-" : String(m.persen)); });
      r.push(s.lulus + "/10", s.rata === null ? "-" : String(s.rata));
      baris.push(r);
    });
    var csv = "\uFEFF" + baris.map(function (r) {
      return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Rekap-LogikaKu-" + detail.kelas.nama.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
  }

  LK.rute("/guru", function (ctx) {
    var demo = ctx.q.demo === "kelas" || !LK.server;
    var tb = { judul: "Dasbor Guru", kembali: "#/beranda" };
    if (!demo && (!LK.sesi || LK.sesi.peran !== "guru")) {
      return {
        judul: "Khusus akun guru", aktif: "guru", topbar: tb,
        html: '<div class="guru-halaman"><div class="p-panel keadaan r-kosong">' +
          '<span class="petak-ikon" aria-hidden="true">' + I("lock", "ikon-lg") + '</span>' +
          '<h1>Halaman ini khusus akun guru</h1>' +
          '<p class="redup">Untuk memantau kelas dan mengunduh rekap nilai siswa, daftar atau masuk memakai akun dengan peran Guru.</p>' +
          K.tombol({ label: "Kembali ke Beranda", href: "#/beranda" }) + "</div></div>"
      };
    }

    return {
      judul: "Dasbor Guru", aktif: "guru", topbar: tb,
      html: '<div class="guru-halaman" id="dasbor-guru"><div class="p-panel keadaan"><p class="redup">Memuat data kelas...</p></div></div>',
      pasang: function (el) {
        var wadah = el.querySelector("#dasbor-guru");
        var st = { daftar: [], aktifId: null, detail: null, cari: "", kabar: "" };
        /* Data contoh disalin per kelas supaya perubahan di mode demo tidak menempel di DATA_DEMO. */
        var contoh = demo ? JSON.parse(JSON.stringify(DATA_DEMO)) : null, detailContoh = demo ? { 1: contoh.detail } : null;

        /* Kabar hasil tindakan: tampil di dasbor sekaligus dibacakan. */
        function kabari(teks) { st.kabar = teks; gambar(); LK.umumkan(teks); }
        function kirim(metode, jalur, isi, saatDemo) {
          return demo ? Promise.resolve({ ok: true, data: saatDemo() }) : LK.api.kirim(metode, "/guru/kelas/" + st.detail.kelas.id + jalur, isi);
        }
        function perbaruiKelas(baru) {
          st.daftar = st.daftar.map(function (k) { return k.id === baru.id ? baru : k; });
          st.detail.kelas = { id: baru.id, nama: baru.nama, kode: baru.kode };
        }
        function kelasDemo(ubah) { return Object.assign({ jumlahSiswa: st.detail.siswa.length }, st.detail.kelas, ubah); }
        function fokus(pilihan) { var x = wadah.querySelector(pilihan); if (x) x.focus(); }

        function modalKelola() {
          var k = st.detail.kelas;
          LK.modal({
            labelId: "kelola-judul",
            html: '<h2 id="kelola-judul">Kelola kelas</h2>' +
              '<form class="tumpuk" novalidate>' + K.kolom({ id: "nama-kelas", label: "Nama kelas", nilai: k.nama, maxlength: 80 }) +
              '<div class="deret-tombol">' + K.tombol({ label: "Simpan nama", type: "submit" }) + "</div></form>" +
              '<section class="g-kelola-kode tumpuk-sm" aria-labelledby="kelola-kode"><h3 id="kelola-kode">Kode gabung: <span class="mono">' + esc(k.kode) + "</span></h3>" +
              '<p class="redup">Ganti kalau kodenya tersebar ke orang di luar kelas.</p>' +
              '<div class="deret-tombol">' + K.tombol({ label: "Ganti kode", varian: "secondary", aksi: "ganti-kode" }) + "</div></section>",
            fokus: "#nama-kelas",
            pasang: function (md, tutup) {
              md.querySelector('[data-aksi="ganti-kode"]').addEventListener("click", function () { tutup(konfirmasiKode); });
              LK.form(md.querySelector("form"), {
                judulGalat: "Nama kelas belum disimpan",
                aturan: { "nama-kelas": function (v) { return v.trim() ? null : "Nama kelas belum diisi."; } },
                kirim: function (v, a) {
                  var nama = v["nama-kelas"].trim();
                  kirim("PUT", "", { nama: nama }, function () { return { kelas: kelasDemo({ nama: nama }) }; }).then(function (j) {
                    if (j.ok && j.data) {
                      tutup(function () { perbaruiKelas(j.data.kelas); kabari("Nama kelas diganti menjadi " + j.data.kelas.nama + "."); fokus('[data-aksi="kelola"]'); });
                      return;
                    }
                    LK.galatServer(j, a, { label: "Simpan nama", judul: "Nama kelas belum disimpan", fokus: "nama-kelas", petaKolom: { nama: "nama-kelas" } });
                  });
                }
              });
            }
          });
        }

        function konfirmasiKode() {
          var lama = st.detail.kelas.kode;
          LK.konfirmasi({
            judul: "Ganti kode kelas?", label: "Ganti kode", judulGalat: "Kode belum diganti",
            isi: '<p>Kode <strong class="mono">' + esc(lama) + '</strong> langsung tidak berlaku. Bagikan kode baru ke siswa yang belum bergabung.</p><p class="redup">Siswa yang sudah bergabung tetap di kelas.</p>',
            kirim: function () { return kirim("POST", "/kode", null, function () { return { kelas: kelasDemo({ kode: "LK-BARU" + Math.floor(Math.random() * 10) }) }; }); },
            sukses: function (j) { perbaruiKelas(j.data.kelas); kabari("Kode kelas diganti menjadi " + j.data.kelas.kode + "."); fokus('[data-aksi="kelola"]'); }
          });
        }

        function konfirmasiKeluarkan(s) {
          LK.konfirmasi({
            judul: "Keluarkan " + s.nama + "?", label: "Keluarkan", varian: "bahaya", judulGalat: "Siswa belum dikeluarkan",
            isi: "<p>" + esc(s.nama) + " (" + esc(s.email) + ") hilang dari kelas " + esc(st.detail.kelas.nama) + '. Akun dan progres belajarnya tidak terhapus.</p><p class="redup">Siswa ini masih bisa bergabung lagi dengan kode yang sekarang. Ganti kode kelas kalau tidak ingin itu terjadi.</p>',
            kirim: function () {
              return kirim("DELETE", "/siswa/" + s.id, null, function () {
                var sisa = st.detail.siswa.filter(function (x) { return x.id !== s.id; });
                var skor = sisa.filter(function (x) { return x.rata !== null; });
                var jumlah = skor.reduce(function (n, x) { return n + x.rata; }, 0);
                return {
                  kelas: st.detail.kelas, siswa: sisa,
                  ringkasan: {
                    jumlahSiswa: sisa.length, sudahMulai: sisa.filter(function (x) { return x.status !== "belum_mulai"; }).length,
                    lulusSemua: sisa.filter(function (x) { return x.status === "selesai"; }).length, rataKelas: skor.length ? Math.round(jumlah / skor.length) : null
                  }
                };
              });
            },
            sukses: function (j) {
              st.detail = j.data;
              if (demo) detailContoh[j.data.kelas.id] = j.data;
              perbaruiKelas(Object.assign({ jumlahSiswa: j.data.ringkasan.jumlahSiswa }, j.data.kelas));
              kabari(s.nama + " dikeluarkan dari kelas."); fokus("#judul-tabel-siswa");
            }
          });
        }


        function modalBuatKelas() {
          LK.modal({
            labelId: "buat-kelas-judul", deskId: "buat-kelas-desk",
            html: '<h2 id="buat-kelas-judul">Buat kelas baru</h2>' +
              '<p id="buat-kelas-desk" class="redup">Kode gabung otomatis dibuat setelah kelas tersimpan.</p>' +
              '<form class="tumpuk" novalidate>' +
              K.kolom({ id: "nama-kelas", label: "Nama kelas", placeholder: "Misalnya X TKJ 1", maxlength: 80 }) +
              '<div class="deret-tombol">' + K.tombol({ label: "Batal", varian: "secondary", aksi: "batal" }) +
              K.tombol({ label: "Buat kelas", type: "submit" }) + "</div></form>",
            fokus: "#nama-kelas",
            pasang: function (md, tutup) {
              md.querySelector('[data-aksi="batal"]').addEventListener("click", function () { tutup(); });
              var form = md.querySelector("form");
              LK.form(form, {
                aturan: { "nama-kelas": function (v) { return v.trim() ? null : "Nama kelas belum diisi."; } },
                kirim: function (v, a) {
                  var nama = v["nama-kelas"].trim();
                  if (demo) {
                    var baru = { id: Date.now(), nama: nama, kode: "LK-DEMO" + (st.daftar.length + 1), jumlahSiswa: 0 };
                    st.daftar.unshift(baru); st.aktifId = baru.id;
                    st.detail = detailContoh[baru.id] = { kelas: baru, ringkasan: { jumlahSiswa: 0, sudahMulai: 0, lulusSemua: 0, rataKelas: null }, siswa: [] };
                    tutup(function () { gambar(); LK.umumkan("Kelas " + nama + " dibuat."); });
                    return;
                  }
                  LK.api.kirim("POST", "/guru/kelas", { nama: nama }).then(function (j) {
                    if (j.ok && j.data && j.data.kelas) {
                      tutup(function () { muatDaftar(j.data.kelas.id); LK.umumkan("Kelas " + nama + " dibuat."); });
                      return;
                    }
                    LK.galatServer(j, a, { label: "Buat kelas", judul: "Kelas belum bisa dibuat", fokus: "nama-kelas", petaKolom: { nama: "nama-kelas" } });
                  });
                }
              });
            }
          });
        }

        function gambar() {
          if (!st.daftar.length) {
            wadah.innerHTML = '<div class="p-panel keadaan r-kosong">' +
              '<span class="petak-ikon" aria-hidden="true">' + I("award", "ikon-lg") + '</span>' +
              '<h1>Belum ada kelas</h1>' +
              '<p class="redup">Buat kelas pertamamu untuk mendapatkan kode gabung siswa dan memantau nyala 10 LED tiap siswa.</p>' +
              K.tombol({ label: "Buat kelas pertama", aksi: "buat-kelas" }) + "</div>";
            wadah.querySelector('[data-aksi="buat-kelas"]').addEventListener("click", modalBuatKelas);
            return;
          }
          var d = st.detail;
          if (!d) { wadah.innerHTML = '<div class="p-panel keadaan"><p class="redup">Memuat rekap siswa...</p></div>'; return; }
          var q = st.cari.trim().toLowerCase();
          var tampil = d.siswa.filter(function (s) {
            return !q || s.nama.toLowerCase().indexOf(q) >= 0 || s.email.toLowerCase().indexOf(q) >= 0;
          });
          var pilihKelas = st.daftar.length > 1
            ? '<label class="sr-only" for="pilih-kelas">Pilih kelas</label><select id="pilih-kelas" class="g-select">' +
              st.daftar.map(function (k) { return '<option value="' + k.id + '"' + (k.id === d.kelas.id ? " selected" : "") + ">" + esc(k.nama) + " (" + k.jumlahSiswa + ")</option>"; }).join("") + "</select>"
            : "";

          var barisTabel = tampil.length
            ? tampil.map(function (s) {
              return '<tr><td><strong>' + esc(s.nama) + '</strong><span class="g-email">' + esc(s.email) + "</span></td>" +
                "<td>" + matriksLed(s.modul) + "</td>" +
                '<td class="mono"><strong>' + s.lulus + "/10</strong></td>" +
                '<td class="mono"><strong>' + (s.rata === null ? "–" : s.rata + "%") + "</strong></td>" +
                "<td>" + statusChip(s) + "</td>" +
                "<td>" + K.tombol({ label: "Keluarkan", varian: "ghost", aksi: "keluarkan", attr: ' data-id="' + s.id + '" aria-label="Keluarkan ' + esc(s.nama) + ' dari kelas"' }) + "</td></tr>";
            }).join("")
            : '<tr><td colspan="6" class="g-kosong">' + (d.siswa.length ? "Tidak ada siswa yang cocok dengan pencarian." : 'Belum ada siswa di kelas ini. Bagikan kode <strong>' + esc(d.kelas.kode) + '</strong> agar siswa bisa bergabung dari halaman Profil.') + "</td></tr>";

          wadah.innerHTML =
            '<section class="p-panel g-atas" aria-labelledby="judul-kelas">' +
            '<div class="g-kepala"><div><p class="caption">Dasbor Guru</p>' +
            '<div class="g-judul-baris"><h1 id="judul-kelas" class="judul-display">' + esc(d.kelas.nama) + "</h1>" +
            '<button type="button" class="g-kode" data-aksi="salin-kode" title="Salin kode kelas">Kode: ' + esc(d.kelas.kode) + "</button></div>" +
            '<p class="redup">Pantau nyala 10 LED modul tiap siswa secara sekilas.</p></div>' +
            '<div class="g-aksi">' + pilihKelas +
            K.tombol({ label: "Kelola kelas", varian: "secondary", aksi: "kelola" }) +
            K.tombol({ label: "Ekspor CSV", varian: "secondary", aksi: "ekspor-csv" }) +
            K.tombol({ label: "+ Buat Kelas", aksi: "buat-kelas" }) + "</div></div>" +
            (st.kabar ? '<p class="g-kabar">' + I("check-circle", "ikon-sm") + "<span>" + esc(st.kabar) + "</span></p>" : "") +
            '<div class="ringkasan g-ringkasan">' +
            '<div class="kotak-angka"><strong>' + d.ringkasan.sudahMulai + "/" + d.ringkasan.jumlahSiswa + '</strong><span>Siswa sudah mulai</span></div>' +
            '<div class="kotak-angka"><strong>' + d.ringkasan.lulusSemua + "/" + d.ringkasan.jumlahSiswa + '</strong><span>Lulus semua 10 modul</span></div>' +
            '<div class="kotak-angka"><strong>' + (d.ringkasan.rataKelas === null ? "–" : d.ringkasan.rataKelas + "%") + '</strong><span>Rata-rata kuis kelas</span></div>' +
            "</div></section>" +
            '<section class="p-panel g-bawah" aria-labelledby="judul-tabel-siswa">' +
            '<div class="g-kepala-tabel"><div><h2 id="judul-tabel-siswa" tabindex="-1">Progres Rangkaian Siswa</h2>' +
            '<p class="caption">Hijau = Lulus · Kuning = Sedang belajar · Putus-putus = Belum</p></div>' +
            '<div class="g-cari-bungkus"><label class="sr-only" for="cari-siswa">Cari siswa</label>' +
            '<input id="cari-siswa" type="search" class="g-cari" placeholder="Cari nama atau email..." value="' + esc(st.cari) + '"></div></div>' +
            '<div class="g-tabel-bungkus" role="region" aria-label="Tabel progres siswa, bisa digulir ke samping" tabindex="0"><table class="g-tabel"><thead><tr><th>Siswa</th><th>Rangkaian 10 LED (Modul 1–10)</th><th>Lulus</th><th>Rata-rata</th><th>Status</th><th><span class="sr-only">Aksi</span></th></tr></thead>' +
            "<tbody>" + barisTabel + "</tbody></table></div></section>";

          wadah.querySelector('[data-aksi="buat-kelas"]').addEventListener("click", modalBuatKelas);
          wadah.querySelector('[data-aksi="kelola"]').addEventListener("click", modalKelola);
          wadah.querySelectorAll('[data-aksi="keluarkan"]').forEach(function (b) {
            b.addEventListener("click", function () {
              konfirmasiKeluarkan(d.siswa.filter(function (s) { return String(s.id) === b.getAttribute("data-id"); })[0]);
            });
          });
          wadah.querySelector('[data-aksi="salin-kode"]').addEventListener("click", function () {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(d.kelas.kode).then(function () { LK.umumkan("Kode kelas " + d.kelas.kode + " disalin."); });
            } else { LK.umumkan("Kode kelas: " + d.kelas.kode); }
          });
          wadah.querySelector('[data-aksi="ekspor-csv"]').addEventListener("click", function () {
            if (demo) { unduhCsvDemo(d); LK.umumkan("Rekap CSV diunduh."); return; }
            window.location.assign(LK.api.dasar + "/guru/kelas/" + d.kelas.id + "/csv");
          });
          var sel = wadah.querySelector("#pilih-kelas");
          if (sel) sel.addEventListener("change", function () { muatDetail(parseInt(sel.value, 10)); });
          var inpCari = wadah.querySelector("#cari-siswa");
          if (inpCari) inpCari.addEventListener("input", function () {
            st.cari = inpCari.value;
            var pos = inpCari.selectionStart;
            gambar();
            var baru = wadah.querySelector("#cari-siswa");
            if (baru) { baru.focus(); try { baru.setSelectionRange(pos, pos); } catch (e) {} }
          });
        }

        function muatDetail(id) {
          st.aktifId = id; st.kabar = "";
          if (demo) { st.detail = detailContoh[id]; gambar(); return; }
          LK.api.kirim("GET", "/guru/kelas/" + id).then(function (j) {
            if (j.ok && j.data) { st.detail = j.data; gambar(); }
            else wadah.innerHTML = '<div class="p-panel keadaan"><p class="redup">Gagal memuat data kelas. Coba muat ulang.</p></div>';
          });
        }

        function muatDaftar(pilihId) {
          if (demo) {
            st.daftar = contoh.daftar;
            muatDetail(st.daftar[0].id);
            return;
          }
          LK.api.kirim("GET", "/guru/kelas").then(function (j) {
            if (!j.ok || !j.data) { wadah.innerHTML = '<div class="p-panel keadaan"><p class="redup">Gagal memuat daftar kelas.</p></div>'; return; }
            st.daftar = j.data.kelas || [];
            if (!st.daftar.length) { st.detail = null; gambar(); return; }
            muatDetail(pilihId || st.daftar[0].id);
          });
        }

        muatDaftar();
      }
    };
  });
})();
