/* Layar 05a/05b/05c Kuis, 05d/05e Hasil, 06 Modal lencana. */
(function () {
  var I = LK.ikon, esc = LK.esc, K = LK.k;
  var HURUF = "ABCD";
  /* Banyak soal per percobaan. Sama dengan soal_per_percobaan di config/kuis.php. */
  var JUMLAH_SOAL = 10;
  var hasilTerakhir = {};
  /* Hasil kuis di memori hanya untuk akun yang mengerjakannya, karena keluar akun tidak memuat ulang halaman. */
  function hasilAkun(n) { var h = hasilTerakhir[n]; return h && h.akun === LK.sesi.email ? h : null; }

  function bankSoal(n) { return LK.data.kuis[n] || []; }
  /* Soal untuk layar contoh (?demo): selalu yang pertama di bank, supaya tampilannya tetap. */
  function soalContoh(n) { return bankSoal(n).slice(0, JUMLAH_SOAL); }
  function acakBebas(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  /* Tempelkan kunci (indeks opsi asli) ke satu soal. Salinan, supaya LK.data tetap tanpa kunci. */
  function pasangKunci(item, kunci, alasan) {
    item.q = Object.assign({}, item.q, { benar: kunci, alasan: alasan });
    item.benar = item.opsiUrut.indexOf(kunci);
    item.alasan = alasan;
  }
  /* Susun soal yang akan dikerjakan. Selain layar contoh (?demo=...), urutan opsi diacak sambil menyimpan
   * indeks aslinya agar cocok dengan config/kuis.php.
   * Di mode server `benar` dan `alasan` kosong sampai soalnya diperiksa (LK.periksaKuis). */
  function susunSoal(daftar, acak) {
    return daftar.map(function (q) {
      var urutOpsi = q.opsi.map(function (_, k) { return k; });
      if (acak) urutOpsi = acakBebas(urutOpsi);
      return {
        id: q.id, q: q, opsiUrut: urutOpsi,
        opsi: urutOpsi.map(function (idx) { return q.opsi[idx]; }),
        benar: urutOpsi.indexOf(q.benar),
        soal: q.soal, alasan: q.alasan, topik: q.topik
      };
    });
  }
  /* Tautan ke bagian materi yang judulnya sama dengan topik soal, atau ke awal materi. */
  var tautanTopik = LK.tautanTopik = function (n, topik) {
    var i = (LK.data.materi[n] || []).map(function (x) { return x.judul; }).indexOf(topik);
    return "#/modul/" + n + "/materi" + (i > 0 ? "?bagian=" + (i + 1) : "");
  };

  /* ---------- Kartu soal ----------
   * Dipakai kuis dan latihan ulang. `s` = { i, pilih, dicek, memeriksa, mengirim, galat }, `teks` = { progres, akhir }. */
  function gambarSoal(n, soal, s, teks) {
    var q = soal[s.i], benar = s.pilih === q.benar, total = soal.length;
    var opsi = q.opsi.map(function (o, k) {
      var kelas = s.dicek ? (k === q.benar ? (k === s.pilih ? "benar" : "ditunjukkan") : k === s.pilih ? "salah" : "") : k === s.pilih ? "dipilih" : "";
      var status = kelas === "benar" ? I("check-circle", "ikon-sm") + "Benar" : kelas === "salah" ? I("x-circle", "ikon-sm") + "Belum tepat" : kelas === "ditunjukkan" ? I("check-circle", "ikon-sm") + "Jawaban benar" : "";
      return '<button type="button" class="opsi ' + kelas + '" role="radio" aria-checked="' + (k === s.pilih) + '" data-opsi="' + k + '" data-f="opsi-' + k + '"' + K.tabOpsi(k, s.pilih) + (s.dicek || s.memeriksa ? " disabled" : "") + ">" +
        '<span class="tuts" aria-hidden="true">' + HURUF[k] + '</span><span class="opsi-label"><span class="sr-only">' + HURUF[k] + ". </span>" + esc(o) + '</span><span class="opsi-status">' + status + "</span></button>";
    }).join("");
    var panel = "";
    if (s.dicek) {
      panel = benar
        ? '<div class="umpan benar"><p class="umpan-judul">' + I("check-circle") + "Mantap, benar!</p><p>" + esc(q.alasan) + "</p></div>"
        : '<div class="umpan salah"><p class="umpan-judul">' + I("x-circle") + "Belum tepat</p><p>Jawaban yang benar adalah " + esc(q.opsi[q.benar]) + ". " + esc(q.alasan) + "</p>" +
          '<p><a class="tautan" href="' + tautanTopik(n, q.topik) + '">Baca lagi: ' + esc(q.topik) + "</a></p></div>";
    }
    if (s.galat) panel += '<div class="umpan info"><p class="umpan-judul">' + (s.dicek ? "Jawabanmu belum terkirim" : "Jawabanmu belum diperiksa") + "</p><p>" + esc(s.galat) + "</p></div>";
    var labelLanjut = s.mengirim ? "Memeriksa jawaban..." : s.galat ? "Kirim lagi" : s.i === total - 1 ? teks.akhir : "Lanjut";
    return '<div class="kartu kartu-xl kartu-kuis tumpuk">' +
      '<div class="hanya-desktop-blok">' + K.progresBar(((s.i + (s.dicek ? 1 : 0)) / total) * 100, "Soal " + (s.i + 1) + " dari " + total, teks.progres) + "</div>" +
      '<div class="hanya-hp">' + K.progresBar(((s.i + (s.dicek ? 1 : 0)) / total) * 100, "Soal " + (s.i + 1) + " dari " + total, teks.progres) + "</div>" +
      '<h1 class="soal" id="soal-teks">' + esc(q.soal) + "</h1>" +
      '<div class="opsi-grid grid-2" role="radiogroup" aria-labelledby="soal-teks">' + opsi + "</div>" +
      '<p class="caption hanya-desktop-blok">Tekan A, B, C, atau D untuk memilih.</p>' +
      '<div aria-live="polite">' + panel + "</div>" +
      '<div class="aksi-kuis">' + (s.dicek
        ? K.tombol({ label: labelLanjut, aksi: "lanjut", penuh: true, nonaktif: s.mengirim, attr: ' data-f="lanjut"' })
        : K.tombol({ label: s.memeriksa ? "Memeriksa jawaban..." : s.galat ? "Cek lagi" : "Cek Jawaban", aksi: "cek", penuh: true, nonaktif: s.pilih === null || s.memeriksa, syaratId: "syarat-kuis", attr: ' data-f="cek"' }) +
          (s.pilih === null ? '<p class="syarat" id="syarat-kuis">Aktif setelah kamu memilih jawaban.</p>' : "")) + "</div></div>";
  }
  function statusSoal() { return { i: 0, pilih: null, dicek: false, memeriksa: false, mengirim: false, galat: null }; }
  /* Pasang perilaku kartu soal: klik, tombol A sampai D, panah, cek jawaban, dan pindah soal.
   * o.dicek(item, pilih) dipanggil setelah soal diperiksa, o.lanjut(pilih) sebelum pindah, o.selesai() di soal terakhir. */
  function pasangSoal(el, w, n, soal, s, o) {
    function g() {
      var a = document.activeElement, kunci = a && w.contains(a) ? a.getAttribute("data-f") : null;
      LK.isiHalus(w, gambarSoal(n, soal, s, o.teks));
      if (kunci) fokus(kunci);
    }
    function fokus(f) { var b = w.querySelector('[data-f="' + f + '"]'); if (b && !b.disabled) b.focus(); }
    function pilih(k) { if (s.dicek || s.memeriksa) return; s.pilih = k; s.galat = null; g(); }
    function sudahDicek() {
      s.dicek = true;
      if (o.dicek) o.dicek(soal[s.i], s.pilih);
      g(); fokus("lanjut");
    }
    /* Mode demo memeriksa di browser. Mode server mengirim jawaban dulu, baru menerima kuncinya. */
    function cek() {
      if (!LK.server) { sudahDicek(); return; }
      var item = soal[s.i];
      s.memeriksa = true; s.galat = null; g();
      LK.periksaKuis(n, item.id, item.opsiUrut[s.pilih]).then(function (r) {
        if (!w.isConnected) return;
        s.memeriksa = false;
        if (!r.ok) { s.galat = r.pesan; g(); fokus("cek"); return; }
        pasangKunci(item, r.kunci, r.alasan);
        sudahDicek();
      });
    }
    g();
    w.addEventListener("click", function (e) {
      var b = e.target.closest("[data-opsi]"); if (b) { pilih(+b.getAttribute("data-opsi")); return; }
      if (e.target.closest('[data-aksi="cek"]')) { cek(); return; }
      if (e.target.closest('[data-aksi="lanjut"]')) {
        if (o.lanjut) o.lanjut(s.pilih);
        if (s.i === soal.length - 1) { o.selesai(); return; }
        s.i++; s.pilih = null; s.dicek = false; g();
        fokusJudul(w);
      }
    });
    el.addEventListener("keydown", function (e) {
      if (!w.querySelector("[data-opsi]") || e.target.matches("input, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
      var k = HURUF.indexOf(e.key.toUpperCase());
      if (k < 0) k = K.panahOpsi(e, soal[s.i].opsi.length);
      if (k >= 0 && k < soal[s.i].opsi.length && !s.dicek && !s.memeriksa) { pilih(k); fokus("opsi-" + k); }
    });
    return { gambar: g, fokus: fokus };
  }
  function fokusJudul(w) { var h = w.querySelector("h1"); h.setAttribute("tabindex", "-1"); h.focus(); }

  /* ---------- Kuis ---------- */
  LK.rute("/modul/(\\d+)/kuis", function (ctx) {
    var n = parseInt(ctx.p[0], 10), m = LK.modul(n);
    if (!m) return null;
    if (LK.statusModul(n) === "terkunci" && !ctx.q.paksa) return LK.layarTerkunci(n);
    /* ?demo hanya untuk tinjauan desain tanpa server. Akun sungguhan selalu mengerjakan kuis biasa. */
    var demo = !LK.server && ctx.q.demo;
    /* null = soal belum dipilih server. Mode demo memilih sendiri dari bank soal. */
    var soal = LK.server ? null : demo ? susunSoal(soalContoh(n), false) : susunSoal(acakBebas(bankSoal(n)).slice(0, JUMLAH_SOAL), true);
    var s = statusSoal(), jawab = [], kartu = null;
    if (demo) {
      s.i = Math.min(2, soal.length - 1);
      for (var d = 0; d < s.i; d++) jawab.push(soal[d].benar);
      if (demo === "benar") { s.pilih = soal[s.i].benar; s.dicek = true; }
      if (demo === "salah") { s.pilih = (soal[s.i].benar + 3) % 4; s.dicek = true; }
      if (demo === "dipilih") { s.pilih = soal[s.i].benar; }
    }

    function gambarPersiapan(galat) {
      return '<div class="kartu kartu-xl kartu-kuis tumpuk"><h1 class="soal">' + (galat ? "Soal belum bisa dimuat" : "Menyiapkan soal...") + "</h1>" +
        '<div aria-live="polite">' + (galat ? '<div class="umpan info"><p>' + esc(galat) + "</p></div>" : "") + "</div>" +
        (galat ? '<div class="aksi-kuis">' + K.tombol({ label: "Coba lagi", aksi: "mulai", penuh: true }) + "</div>" : "") + "</div>";
    }

    var k = LK.kerangkaModul(n, 3, "Kuis", '<div class="tengah-720 tumpuk"><div id="kuis"></div></div>', {
      tutup: true, kelasIsi: "isi-kuis",
      pasang: function (el) {
        var w = el.querySelector("#kuis");
        if (LK.server) {
          w.addEventListener("click", function (e) { if (e.target.closest('[data-aksi="mulai"]')) { mulai(); fokusJudul(w); } });
          mulai();
        } else kerjakan();
        function kerjakan() {
          kartu = pasangSoal(el, w, n, soal, s, {
            teks: { progres: "Progres kuis", akhir: "Lihat hasil" },
            lanjut: function (pilih) { jawab[s.i] = pilih; },
            selesai: selesai
          });
        }
        /* Server memilih soal setiap kali layar kuis dibuka, jadi percobaan ulang mendapat soal lain. */
        function mulai() {
          LK.isiHalus(w, gambarPersiapan(null));
          LK.mulaiKuis(n).then(function (r) {
            if (!w.isConnected) return;
            var pindah = w.contains(document.activeElement), bank = {};
            bankSoal(n).forEach(function (q) { bank[q.id] = q; });
            /* Soal yang tidak dikenal berarti contoh.js di browser lebih lama dari server. */
            if (r.ok && !r.soal.every(function (id) { return bank[id]; })) r = { ok: false, pesan: "Soalnya baru saja diperbarui. Muat ulang halaman untuk mengambil versi terbaru." };
            if (!r.ok) {
              LK.isiHalus(w, gambarPersiapan(r.pesan));
              if (pindah) w.querySelector('[data-aksi="mulai"]').focus();
              return;
            }
            soal = susunSoal(r.soal.map(function (id) { return bank[id]; }), true);
            kerjakan();
            if (pindah) fokusJudul(w);
          });
        }
        var x = document.querySelector('[data-aksi="tutup-kuis"]');
        if (x) x.addEventListener("click", function () {
          LK.modal({
            labelId: "keluar-kuis-judul", deskId: "keluar-kuis-desk",
            html: '<h2 id="keluar-kuis-judul">Keluar dari kuis?</h2><p id="keluar-kuis-desk" class="redup">Jawabanmu belum disimpan.</p>' +
              '<div class="deret-tombol">' + K.tombol({ label: "Lanjut mengerjakan", aksi: "batal" }) + K.tombol({ label: "Keluar", varian: "secondary", aksi: "keluar" }) + "</div>",
            pasang: function (md, tutup) {
              md.querySelector('[data-aksi="batal"]').addEventListener("click", function () { tutup(); });
              md.querySelector('[data-aksi="keluar"]').addEventListener("click", function () { tutup(function () { LK.buka("#/beranda"); }); });
            }
          });
        });
        function selesai() {
          if (!LK.server) {
            var idSalah = soal.filter(function (item, i) { return jawab[i] !== item.benar; }).map(function (item) { return item.id; });
            var benar = soal.length - idSalah.length;
            var lulus = LK.catatKuis(n, benar, soal.length).lulus;
            tampilkanHasil({ benar: benar, total: soal.length, salah: idSalah, lulus: lulus });
            return;
          }
          s.mengirim = true; s.galat = null; kartu.gambar();
          var jawaban = {};
          soal.forEach(function (item, i) { jawaban[item.id] = item.opsiUrut[jawab[i]]; });
          LK.kirimKuis(n, jawaban).then(function (r) {
            if (!w.isConnected) return;
            if (r.ok) { tampilkanHasil(r); return; }
            s.mengirim = false; s.galat = r.pesan; kartu.gambar(); kartu.fokus("lanjut");
          });
        }
        /* r.salah berisi id soal. Nomor yang ditampilkan mengikuti urutan soal yang dikerjakan siswa. */
        function tampilkanHasil(r) {
          var salah = [];
          soal.forEach(function (item, i) {
            if (r.salah.indexOf(item.id) >= 0) salah.push({ no: i + 1, q: item.q, jawab: item.opsiUrut[jawab[i]] });
          });
          soal.forEach(function (item) { LK.catatSoalSalah(n, item.id, r.salah.indexOf(item.id) >= 0); });
          hasilTerakhir[n] = { akun: LK.sesi.email, benar: r.benar, total: r.total, salah: salah, lulus: r.lulus, bahas: soal.map(function (item) { return item.q; }) };
          LK.buka("#/modul/" + n + "/hasil");
        }
      }
    });
    k.topbar.judul = "Kuis Modul " + n;
    k.topbar.meta = "";
    return k;
  });

  /* ---------- Hasil ---------- */
  function deretLed(benar, total) {
    var batas = Math.ceil(total * 0.7), h = '<div class="deret-hasil" role="img" aria-label="' + benar + " dari " + total + " LED menyala. Batas lulus " + batas + ' soal benar.">';
    for (var i = 0; i < total; i++) {
      h += '<span class="led ' + (i < benar ? "nyala" : "mati") + '" aria-hidden="true"></span>';
      if (i === batas - 1) h += '<span class="garis-lulus" aria-hidden="true"></span>';
    }
    return h + "</div>";
  }

  /* Soal yang salah: jawaban siswa, jawaban benar, pembahasan, dan tautan ke bagian materinya. */
  function daftarSalah(n, salah) {
    return "<h2>Soal yang salah (" + salah.length + ')</h2><ul class="daftar-cek daftar-salah">' + salah.map(function (x) {
      return '<li class="kartu">' + I("x-circle", "ikon-galat") + '<div class="tumpuk-sm"><p class="label" data-soal>Soal ' + x.no + ": " + esc(x.q.soal) + '</p><p class="caption">Jawabanmu ' +
        esc(x.jawab === null || x.jawab === undefined ? "kosong" : x.q.opsi[x.jawab]) + ", yang benar " + esc(x.q.opsi[x.q.benar]) + ".</p><p>" + esc(x.q.alasan) + "</p><p>" +
        K.tautan(tautanTopik(n, x.q.topik), "Baca lagi: " + x.q.topik) + "</p></div></li>";
    }).join("") + "</ul>";
  }
  var KET_ULANG = "Latihan ulang tidak mengubah nilai kuismu.";

  /* Tombol untuk langsung ke keadaan akhir. Hanya ada selama animasi berjalan, dan tidak pernah menahan tombol lain. Escape sama artinya.
   * Kalau tombolnya sedang difokus saat hilang, fokus pindah ke `tujuanFokus`. */
  function pasangLewati(wadah, setelah, lama, tujuanFokus, beres) {
    var b = document.createElement("button"), selesai = false;
    b.type = "button"; b.className = "lewati-gerak"; b.textContent = "Lewati animasi";
    setelah.insertAdjacentElement("afterend", b);
    function akhiri() {
      if (selesai) return; selesai = true;
      var difokus = document.activeElement === b;
      clearTimeout(jam); document.removeEventListener("keydown", esc); b.remove(); beres();
      if (difokus && tujuanFokus) tujuanFokus.focus({ preventScroll: true });
    }
    var jam = setTimeout(akhiri, lama);
    /* Escape di dalam modal sudah berarti tutup, dan modal menahannya lebih dulu. */
    function esc(e) { if (e.key === "Escape") akhiri(); }
    document.addEventListener("keydown", esc);
    b.addEventListener("click", akhiri);
  }

  /* Rayakan hasil lulus: LED menyala satu per satu sampai garis batas lulus, jeda sebentar, lalu sisanya.
   * Nilai menghitung naik mengikuti LED. Halaman dan tombolnya sudah lengkap sejak awal. */
  function rayakanHasil(el, h) {
    var kartu = el.querySelector(".hasil"), tampil = kartu.querySelector("[data-nilai-tampil]");
    var AWAL = 500, JARAK = 110, JEDA = 320, batas = Math.ceil(h.total * 0.7), jam = [], akhir = 0;
    kartu.querySelectorAll(".deret-hasil .led.nyala").forEach(function (x, i) {
      akhir = AWAL + i * JARAK + (i >= batas ? JEDA : 0);
      x.style.setProperty("--t", akhir + "ms");
      jam.push(setTimeout(function () { tampil.textContent = Math.round(((i + 1) / h.total) * 100); }, akhir + 120));
    });
    kartu.querySelector(".garis-lulus").style.setProperty("--t", AWAL + batas * JARAK + "ms");
    kartu.style.setProperty("--akhir", akhir + 200 + "ms");
    tampil.textContent = "0";
    kartu.classList.add("rayakan");
    pasangLewati(kartu, kartu.querySelector("h1"), akhir + 1000, kartu.querySelector("h1"), function () {
      jam.forEach(clearTimeout);
      tampil.textContent = Math.round((h.benar / h.total) * 100);
      kartu.classList.remove("rayakan");
      var H = kartu.closest(".hal-modul"); if (H) H.classList.remove("gerak-modul");
    });
  }

  LK.rute("/modul/(\\d+)/hasil", function (ctx) {
    var n = parseInt(ctx.p[0], 10), m = LK.modul(n), soal = soalContoh(n);
    if (!m) return null;
    /* Contoh tampilan untuk tinjauan desain. Di mode server hasil hanya berasal dari kuis yang dinilai server. */
    if (!LK.server && ctx.q.demo) {
      var lulusDemo = ctx.q.demo !== "belum", total = soal.length;
      var salahIdx = lulusDemo ? [2, 6] : [0, 2, 5, 6];
      salahIdx = salahIdx.filter(function (i) { return i < total; }).slice(0, lulusDemo ? Math.floor(total * 0.2) || 0 : Math.ceil(total * 0.4));
      var salah = salahIdx.map(function (i) { return { no: i + 1, q: soal[i], jawab: (soal[i].benar + 3) % 4 }; });
      var r = LK.catatKuis(n, total - salah.length, total);
      soal.forEach(function (q, i) { LK.catatSoalSalah(n, q.id, salahIdx.indexOf(i) >= 0); });
      hasilTerakhir[n] = { akun: LK.sesi.email, benar: total - salah.length, total: total, salah: salah, lulus: r.lulus, bahas: soal };
      LK.gantiHashDiam("#/modul/" + n + "/hasil" + (ctx.q.lencana ? "?lencana" : ""));
    }
    var h = hasilAkun(n);
    if (!h) return { alih: "#/modul/" + n + "/kuis" };
    var nilai = Math.round((h.benar / h.total) * 100), batas = Math.ceil(h.total * 0.7), next = n < 10 ? LK.modul(n + 1) : null;
    var offline = !LK.server && navigator.onLine === false;
    /* Soal salah dari percobaan sebelumnya ikut dilatih, karena tiap percobaan memakai soal yang berbeda. */
    var idSisa = LK.soalSalah(n), sisa = idSisa.length;
    var sisaIni = h.salah.filter(function (x) { return idSisa.indexOf(x.q.id) >= 0; }).length, lama = sisa - sisaIni;
    var ketUlang = (lama ? "Latihan ulang juga berisi " + lama + " soal yang salah di percobaan sebelumnya. Nilai kuismu tidak berubah." : KET_ULANG);
    var beres = !h.salah.length || sisaIni ? "" : '<p class="chip chip-success">Semua soal ini sudah kamu jawab benar di latihan ulang</p>';
    var buka = LK.bungkusModul(n, 3, "@@ISI@@").split("@@ISI@@");
    var html = buka[0] + '<div class="tengah-720 tumpuk"><div class="kartu kartu-xl tumpuk hasil">';
    if (h.lulus) {
      html += '<h1 class="judul-display">' + (next ? "Lulus! Modul " + (n + 1) + " terbuka." : "Lulus! Semua modul selesai.") + "</h1>" +
        '<div class="hasil-nilai"><p class="nilai-besar"><span class="sr-only">Nilai ' + nilai + '</span><span aria-hidden="true" data-nilai-tampil>' + nilai + "</span></p><h2>" + h.benar + " dari " + h.total + " soal benar</h2></div>" + deretLed(h.benar, h.total) +
        '<p class="caption">Satu LED = satu soal benar, garis = batas lulus (' + batas + " soal, nilai 70).</p>" +
        (next ? '<div class="sambungan hidup"><span class="led selesai" aria-hidden="true">' + I("check", "ikon-sm") + '</span><span class="kabel-pendek hidup" aria-hidden="true"></span><span class="led nyala" aria-hidden="true">' + (n + 1) + "</span><p>Kabel ke Modul " + (n + 1) + ": " + esc(next.judul) + " sudah tersambung.</p></div>" : "") +
        (offline ? '<p class="chip chip-accent">Tersimpan di HP ini</p>' : "") +
        (h.salah.length ? daftarSalah(n, h.salah) + beres : "<p>Sempurna, semua soal benar!</p>") +
        (sisa ? K.tombol({ label: "Latih soal yang salah", varian: "secondary", penuh: true, href: "#/modul/" + n + "/ulang" }) + '<p class="caption">' + ketUlang + "</p>" : "") +
        K.tombol({ label: "Ambil Lencana", varian: "accent", penuh: true, aksi: "lencana" }) +
        '<p class="tengah"><button type="button" class="tautan" data-aksi="bahas" aria-expanded="false" aria-controls="pembahasan">Lihat pembahasan semua soal</button></p>' +
        '<div id="pembahasan" hidden><ol class="daftar-bahas">' + h.bahas.map(function (q) { return "<li><p class=\"label\">" + esc(q.soal) + "</p><p>Jawaban: " + esc(q.opsi[q.benar]) + ". " + esc(q.alasan) + "</p></li>"; }).join("") + "</ol></div>";
    } else {
      var kurang = batas - h.benar;
      html += '<h1 class="judul-display">Belum lulus. Tinggal sedikit lagi.</h1>' +
        "<h2>" + h.benar + " dari " + h.total + " soal benar</h2>" + deretLed(h.benar, h.total) +
        '<p class="caption">Nilai ' + nilai + ". Satu LED = satu soal benar, garis = batas lulus (" + batas + " soal, nilai 70).</p>" +
        (next ? '<div class="sambungan"><span class="led" aria-hidden="true">' + n + '</span><span class="kabel-pendek" aria-hidden="true"></span><span class="led mati" aria-hidden="true">' + (n + 1) + "</span><p>Kabel ke Modul " + (n + 1) + " belum tersambung. Butuh " + kurang + " soal benar lagi.</p></div>" : "") +
        (offline ? '<p class="chip chip-accent">Tersimpan di HP ini</p>' : "") +
        daftarSalah(n, h.salah) + beres +
        '<div class="deret-tombol">' + (sisa ? K.tombol({ label: "Latih soal yang salah", href: "#/modul/" + n + "/ulang" }) : "") +
        K.tombol({ label: "Ulangi Kuis", varian: sisa ? "secondary" : "primary", href: "#/modul/" + n + "/kuis" }) + "</div>" +
        '<p class="caption">' + (sisa ? ketUlang + " " : "") + "Kuis boleh diulang berapa kali pun. Nilai terbaikmu yang disimpan.</p>";
    }
    html += "</div></div>" + buka[1];
    return {
      judul: h.lulus ? "Lulus" : "Belum lulus", aktif: "modul-" + n, kelasIsi: "isi-kuis",
      topbar: { judul: "Hasil Kuis Modul " + n, kembali: "#/beranda" }, html: html,
      pasang: function (el, tenang) {
        LK.gerakModul(el, tenang);
        /* Sekali per percobaan: kembali dari Rekap atau latihan ulang tidak mengulang perayaannya. */
        if (h.lulus && !h.dirayakan && !ctx.q.lencana && !LK.kurangiGerak()) rayakanHasil(el, h);
        h.dirayakan = true;
        var b = el.querySelector('[data-aksi="bahas"]');
        if (b) b.addEventListener("click", function () { var p = el.querySelector("#pembahasan"); p.hidden = !p.hidden; b.setAttribute("aria-expanded", !p.hidden); });
        var l = el.querySelector('[data-aksi="lencana"]');
        if (l) {
          l.addEventListener("click", function () { LK.modalLencana(n, h); });
          if (ctx.q.lencana) setTimeout(function () { LK.modalLencana(n, h); }, 50);
        }
      }
    };
  });

  /* ---------- Latihan ulang ----------
   * Hanya soal yang jawaban terakhirnya salah. Soal diperiksa satu per satu seperti kuis, tapi hasilnya
   * tidak dikirim sebagai kuis, jadi nilai dan modul yang terbuka tidak berubah. */
  LK.rute("/modul/(\\d+)/ulang", function (ctx) {
    var n = parseInt(ctx.p[0], 10);
    if (!LK.modul(n)) return null;
    if (LK.statusModul(n) === "terkunci") return LK.layarTerkunci(n);
    var asal = hasilAkun(n) ? { label: "Kembali ke hasil kuis", href: "#/modul/" + n + "/hasil" } : { label: "Lihat Rekap", href: "#/rekap" };
    var id = LK.soalSalah(n);
    var soal = susunSoal(acakBebas(bankSoal(n).filter(function (q) { return id.indexOf(q.id) >= 0; })), true);
    var s = statusSoal(), benar = 0;

    function ringkasan() {
      var sisa = soal.length - benar;
      return '<div class="kartu kartu-xl tumpuk hasil"><h1 class="judul-display">' + (sisa ? benar + " dari " + soal.length + " soal sudah benar" : "Semua soal sudah benar") + "</h1>" +
        "<p>" + (sisa ? sisa + " soal masih salah dan tetap tersimpan untuk dilatih lagi." : "Soal yang tadinya salah sudah kamu jawab dengan benar.") + "</p>" +
        '<p class="caption">' + KET_ULANG + (LK.lulus(n) ? "" : " Untuk membuka modul berikutnya, ulangi kuisnya.") + "</p>" +
        '<div class="deret-tombol">' + (sisa ? K.tombol({ label: "Latih lagi", aksi: "latih-lagi" }) : "") +
        (LK.lulus(n) ? "" : K.tombol({ label: "Ulangi Kuis", varian: sisa ? "secondary" : "primary", href: "#/modul/" + n + "/kuis" })) +
        K.tombol({ label: asal.label, varian: sisa || !LK.lulus(n) ? "secondary" : "primary", href: asal.href }) + "</div></div>";
    }

    var kosong = '<div class="keadaan"><span class="petak-ikon sukses" aria-hidden="true">' + I("check-circle", "ikon-lg") + "</span><h1>Tidak ada soal yang perlu dilatih</h1>" +
      '<p class="redup lebar-baca">Soal yang salah di kuis Modul ' + n + " akan muncul di sini. Catatannya tersimpan di perangkat yang kamu pakai mengerjakan kuis.</p>" +
      '<div class="deret-tombol">' + K.tombol({ label: "Kerjakan kuis", href: "#/modul/" + n + "/kuis" }) + K.tombol({ label: asal.label, varian: "secondary", href: asal.href }) + "</div></div>";
    var k = LK.kerangkaModul(n, 3, "Latihan ulang", soal.length ? '<div class="tengah-720 tumpuk"><div id="kuis"></div></div>' : kosong, {
      tanpaLangkah: true, kembali: asal.href, kelasIsi: "isi-kuis",
      pasang: function (el) {
        if (!soal.length) return;
        var w = el.querySelector("#kuis");
        pasangSoal(el, w, n, soal, s, {
          teks: { progres: "Progres latihan ulang", akhir: "Lihat ringkasan" },
          dicek: function (item, pilih) {
            var betul = pilih === item.benar;
            if (betul) benar++;
            LK.catatSoalSalah(n, item.id, !betul);
          },
          selesai: function () {
            w.innerHTML = ringkasan();
            window.scrollTo(0, 0);
            fokusJudul(w);
            var lagi = w.querySelector('[data-aksi="latih-lagi"]');
            if (lagi) lagi.addEventListener("click", LK.muatUlang);
          }
        });
      }
    });
    k.topbar.judul = "Latihan Ulang Modul " + n;
    k.topbar.meta = "";
    return k;
  });

  /* ---------- 06 Modal lencana ---------- */
  /* Lencana miring dan kilaunya bergeser ke arah kursor di seluruh modal, atau ke arah jari yang diseret di atas lencana. */
  function ikutiPenunjuk(md) {
    var l = md.querySelector(".l3");
    function atur(x, y) { l.style.setProperty("--mx", x.toFixed(3)); l.style.setProperty("--my", y.toFixed(3)); }
    function lepas() { l.classList.remove("l3-ikut"); atur(0, 0); }
    function jepit(v) { return Math.max(-1, Math.min(1, v)); }
    function gerakkan(e) {
      if (e.pointerType !== "mouse" && !l.contains(e.target)) return;
      var k = l.getBoundingClientRect(), jangkau = e.pointerType === "mouse" ? 1.2 : 0.6;
      l.classList.add("l3-ikut");
      atur(jepit((e.clientX - k.left - k.width / 2) / (k.width * jangkau)), jepit((e.clientY - k.top - k.height / 2) / (k.height * jangkau)));
    }
    md.addEventListener("pointermove", gerakkan);
    md.addEventListener("pointerdown", gerakkan);
    ["pointerleave", "pointercancel"].forEach(function (j) { md.addEventListener(j, lepas); });
    md.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") lepas(); });
  }

  LK.modalLencana = function (n, h) {
    var m = LK.modul(n), next = n < 10, nilai = Math.round((h.benar / h.total) * 100);
    var gerak = !LK.kurangiGerak(), serpih = "";
    if (gerak) for (var i = 0; i < 14; i++) {
      var sudut = (i / 14) * Math.PI * 2, jauh = i % 2 ? 128 : 104;
      serpih += '<span class="serpih-lencana" style="--x:' + Math.round(Math.cos(sudut) * jauh) + "px;--y:" + Math.round(Math.sin(sudut) * jauh) + 'px"></span>';
    }
    LK.modal({
      labelId: "lencana-judul", kelas: "tengah modal-lencana" + (gerak ? " buka-lencana" : ""), fokus: '[data-aksi="lanjut-modul"]',
      html: '<div class="panggung-lencana" aria-hidden="true">' + serpih + LK.lencana3D(n) + "</div>" +
        '<h2 id="lencana-judul">Lencana baru: ' + esc(m.lencana) + "!</h2>" +
        '<p class="redup">Kamu sudah menyelesaikan Modul ' + n + ": " + esc(m.judul) + ".</p>" +
        K.chip("success", "Skor kuis " + h.benar + "/" + h.total + ". " + (nilai === 100 ? "Sempurna!" : "Bagus!")) +
        '<div class="deret-tombol tombol-lencana">' + K.tombol({ label: next ? "Lanjut ke Modul " + (n + 1) : "Lihat Sertifikat Selesai", varian: "accent", aksi: "lanjut-modul" }) +
        K.tombol({ label: "Lihat Rekap", varian: "ghost", aksi: "rekap" }) + "</div>",
      pasang: function (md, tutup) {
        if (gerak) {
          pasangLewati(md, md.querySelector(".tutup-x"), 1800, md.querySelector('[data-aksi="lanjut-modul"]'), function () { md.classList.remove("buka-lencana"); });
          ikutiPenunjuk(md);
        }
        md.querySelector('[data-aksi="lanjut-modul"]').addEventListener("click", function () { tutup(function () { LK.buka(next ? "#/beranda?naik=" + (n + 1) : "#/sertifikat"); }); });
        md.querySelector('[data-aksi="rekap"]').addEventListener("click", function () { tutup(function () { LK.buka("#/rekap"); }); });
      }
    });
  };
})();
