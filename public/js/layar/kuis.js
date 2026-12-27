/* Layar 05a/05b/05c Kuis, 05d/05e Hasil, 06 Modal lencana. */
(function () {
  var I = LK.ikon, esc = LK.esc, K = LK.k;
  var HURUF = "ABCD";
  /* Banyak soal per percobaan. Sama dengan soal_per_percobaan di config/kuis.php. */
  var JUMLAH_SOAL = 10;
  var hasilTerakhir = {};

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

  /* ---------- Kuis ---------- */
  LK.rute("/modul/(\\d+)/kuis", function (ctx) {
    var n = parseInt(ctx.p[0], 10), m = LK.modul(n);
    if (!m) return null;
    if (LK.statusModul(n) === "terkunci" && !ctx.q.paksa) return LK.layarTerkunci(n);
    /* ?demo hanya untuk tinjauan desain tanpa server. Akun sungguhan selalu mengerjakan kuis biasa. */
    var demo = !LK.server && ctx.q.demo;
    /* null = soal belum dipilih server. Mode demo memilih sendiri dari bank soal. */
    var soal = LK.server ? null : demo ? susunSoal(soalContoh(n), false) : susunSoal(acakBebas(bankSoal(n)).slice(0, JUMLAH_SOAL), true);
    var s = { i: 0, pilih: null, dicek: false, jawab: [], memeriksa: false, mengirim: false, galat: null };
    if (demo) {
      s.i = Math.min(2, soal.length - 1);
      for (var d = 0; d < s.i; d++) s.jawab.push(soal[d].benar);
      if (demo === "benar") { s.pilih = soal[s.i].benar; s.dicek = true; }
      if (demo === "salah") { s.pilih = (soal[s.i].benar + 3) % 4; s.dicek = true; }
      if (demo === "dipilih") { s.pilih = soal[s.i].benar; }
    }

    function gambarPersiapan() {
      return '<div class="kartu kartu-xl kartu-kuis tumpuk"><h1 class="soal">' + (s.galat ? "Soal belum bisa dimuat" : "Menyiapkan soal...") + "</h1>" +
        '<div aria-live="polite">' + (s.galat ? '<div class="umpan info"><p>' + esc(s.galat) + "</p></div>" : "") + "</div>" +
        (s.galat ? '<div class="aksi-kuis">' + K.tombol({ label: "Coba lagi", aksi: "mulai", penuh: true, attr: ' data-f="mulai"' }) + "</div>" : "") + "</div>";
    }
    function gambar() {
      if (!soal) return gambarPersiapan();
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
      var labelLanjut = s.mengirim ? "Memeriksa jawaban..." : s.galat ? "Kirim lagi" : s.i === total - 1 ? "Lihat hasil" : "Lanjut";
      return '<div class="kartu kartu-xl kartu-kuis tumpuk">' +
        '<div class="hanya-desktop-blok">' + K.progresBar(((s.i + (s.dicek ? 1 : 0)) / total) * 100, "Soal " + (s.i + 1) + " dari " + total, "Progres kuis") + "</div>" +
        '<div class="hanya-hp">' + K.progresBar(((s.i + (s.dicek ? 1 : 0)) / total) * 100, "Soal " + (s.i + 1) + " dari " + total, "Progres kuis") + "</div>" +
        '<h1 class="soal" id="soal-teks">' + esc(q.soal) + "</h1>" +
        '<div class="opsi-grid grid-2" role="radiogroup" aria-labelledby="soal-teks">' + opsi + "</div>" +
        '<p class="caption hanya-desktop-blok">Tekan A, B, C, atau D untuk memilih.</p>' +
        '<div aria-live="polite">' + panel + "</div>" +
        '<div class="aksi-kuis">' + (s.dicek
          ? K.tombol({ label: labelLanjut, aksi: "lanjut", penuh: true, nonaktif: s.mengirim, attr: ' data-f="lanjut"' })
          : K.tombol({ label: s.memeriksa ? "Memeriksa jawaban..." : s.galat ? "Cek lagi" : "Cek Jawaban", aksi: "cek", penuh: true, nonaktif: s.pilih === null || s.memeriksa, syaratId: "syarat-kuis", attr: ' data-f="cek"' }) +
            (s.pilih === null ? '<p class="syarat" id="syarat-kuis">Aktif setelah kamu memilih jawaban.</p>' : "")) + "</div></div>";
    }

    var k = LK.kerangkaModul(n, 3, "Kuis", '<div class="tengah-720 tumpuk"><div id="kuis"></div></div>', {
      tutup: true, kelasIsi: "isi-kuis",
      pasang: function (el) {
        var w = el.querySelector("#kuis");
        function g() {
          var a = document.activeElement, kunci = a && w.contains(a) ? a.getAttribute("data-f") : null;
          LK.isiHalus(w, gambar());
          if (kunci) { var b = w.querySelector('[data-f="' + kunci + '"]'); if (b && !b.disabled) b.focus(); }
        }
        g();
        if (LK.server) mulai();
        /* Server memilih soal setiap kali layar kuis dibuka, jadi percobaan ulang mendapat soal lain. */
        function mulai() {
          s.galat = null; g();
          LK.mulaiKuis(n).then(function (r) {
            if (!w.isConnected) return;
            var pindah = w.contains(document.activeElement), bank = {};
            bankSoal(n).forEach(function (q) { bank[q.id] = q; });
            /* Soal yang tidak dikenal berarti contoh.js di browser lebih lama dari server. */
            if (r.ok && !r.soal.every(function (id) { return bank[id]; })) r = { ok: false, pesan: "Soalnya baru saja diperbarui. Muat ulang halaman untuk mengambil versi terbaru." };
            if (!r.ok) { s.galat = r.pesan; g(); if (pindah) fokus("mulai"); return; }
            soal = susunSoal(r.soal.map(function (id) { return bank[id]; }), true);
            g();
            if (pindah) fokusJudul();
          });
        }
        function fokusJudul() { var h = w.querySelector("h1"); h.setAttribute("tabindex", "-1"); h.focus(); }
        function pilih(k) { if (s.dicek || s.memeriksa) return; s.pilih = k; s.galat = null; g(); }
        function fokus(f) { var b = w.querySelector('[data-f="' + f + '"]'); if (b) b.focus(); }
        w.addEventListener("click", function (e) {
          var o = e.target.closest("[data-opsi]"); if (o) { pilih(+o.getAttribute("data-opsi")); return; }
          if (e.target.closest('[data-aksi="mulai"]')) { mulai(); fokusJudul(); return; }
          var c = e.target.closest('[data-aksi="cek"]');
          if (c) { cek(); return; }
          var l = e.target.closest('[data-aksi="lanjut"]');
          if (l) {
            s.jawab[s.i] = s.pilih;
            if (s.i === soal.length - 1) { selesai(); return; }
            s.i++; s.pilih = null; s.dicek = false; g();
            fokusJudul();
          }
        });
        el.addEventListener("keydown", function (e) {
          if (!soal || e.target.matches("input, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
          var k = HURUF.indexOf(e.key.toUpperCase());
          if (k < 0) k = K.panahOpsi(e, soal[s.i].opsi.length);
          if (k >= 0 && k < soal[s.i].opsi.length && !s.dicek && !s.memeriksa) { pilih(k); var b = w.querySelector('[data-opsi="' + k + '"]'); if (b) b.focus(); }
        });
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
        /* Mode demo memeriksa di browser. Mode server mengirim jawaban dulu, baru menerima kuncinya. */
        function cek() {
          if (!LK.server) { s.dicek = true; g(); fokus("lanjut"); return; }
          var item = soal[s.i];
          s.memeriksa = true; s.galat = null; g();
          LK.periksaKuis(n, item.id, item.opsiUrut[s.pilih]).then(function (r) {
            if (!w.isConnected) return;
            s.memeriksa = false;
            if (!r.ok) { s.galat = r.pesan; g(); fokus("cek"); return; }
            pasangKunci(item, r.kunci, r.alasan);
            s.dicek = true; g(); fokus("lanjut");
          });
        }
        function selesai() {
          if (!LK.server) {
            var idSalah = soal.filter(function (item, i) { return s.jawab[i] !== item.benar; }).map(function (item) { return item.id; });
            var benar = soal.length - idSalah.length;
            var lulus = LK.catatKuis(n, benar, soal.length).lulus;
            tampilkanHasil({ benar: benar, total: soal.length, salah: idSalah, lulus: lulus });
            return;
          }
          s.mengirim = true; s.galat = null; g();
          var jawaban = {};
          soal.forEach(function (item, i) { jawaban[item.id] = item.opsiUrut[s.jawab[i]]; });
          LK.kirimKuis(n, jawaban).then(function (r) {
            if (!w.isConnected) return;
            if (r.ok) { tampilkanHasil(r); return; }
            s.mengirim = false; s.galat = r.pesan; g();
            w.querySelector('[data-f="lanjut"]').focus();
          });
        }
        /* r.salah berisi id soal. Nomor yang ditampilkan mengikuti urutan soal yang dikerjakan siswa. */
        function tampilkanHasil(r) {
          var salah = [];
          soal.forEach(function (item, i) {
            if (r.salah.indexOf(item.id) >= 0) salah.push({ no: i + 1, q: item.q, jawab: item.opsiUrut[s.jawab[i]] });
          });
          hasilTerakhir[n] = { benar: r.benar, total: r.total, salah: salah, lulus: r.lulus, bahas: soal.map(function (item) { return item.q; }) };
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
      hasilTerakhir[n] = { benar: total - salah.length, total: total, salah: salah, lulus: r.lulus, bahas: soal };
      LK.gantiHashDiam("#/modul/" + n + "/hasil" + (ctx.q.lencana ? "?lencana" : ""));
    }
    var h = hasilTerakhir[n];
    if (!h) return { alih: "#/modul/" + n + "/kuis" };
    var nilai = Math.round((h.benar / h.total) * 100), batas = Math.ceil(h.total * 0.7), next = n < 10 ? LK.modul(n + 1) : null;
    var offline = !LK.server && navigator.onLine === false;
    var buka = LK.bungkusModul(n, 3, "@@ISI@@").split("@@ISI@@");
    var html = buka[0] + '<div class="tengah-720 tumpuk"><div class="kartu kartu-xl tumpuk hasil">';
    if (h.lulus) {
      html += '<h1 class="judul-display">' + (next ? "Lulus! Modul " + (n + 1) + " terbuka." : "Lulus! Semua modul selesai.") + "</h1>" +
        "<h2>" + h.benar + " dari " + h.total + " soal benar</h2>" + deretLed(h.benar, h.total) +
        '<p class="caption">Nilai ' + nilai + ". Satu LED = satu soal benar, garis = batas lulus (" + batas + " soal, nilai 70).</p>" +
        (next ? '<div class="sambungan hidup"><span class="led selesai" aria-hidden="true">' + I("check", "ikon-sm") + '</span><span class="kabel-pendek hidup" aria-hidden="true"></span><span class="led nyala" aria-hidden="true">' + (n + 1) + "</span><p>Kabel ke Modul " + (n + 1) + ": " + esc(next.judul) + " sudah tersambung.</p></div>" : "") +
        (offline ? '<p class="chip chip-accent">Tersimpan di HP ini</p>' : "") +
        (h.salah.length ? "<h2>Soal yang perlu dicek lagi (" + h.salah.length + ')</h2><ul class="daftar-cek">' + h.salah.map(function (x) {
          return '<li class="kartu">' + I("x-circle", "ikon-galat") + '<div><p class="label">Soal ' + x.no + ": " + esc(x.q.soal) + '</p><p class="caption">Jawabanmu ' + esc(x.jawab === null || x.jawab === undefined ? "kosong" : x.q.opsi[x.jawab]) + ", yang benar " + esc(x.q.opsi[x.q.benar]) + ".</p></div></li>";
        }).join("") + "</ul>" : "<p>Sempurna, semua soal benar!</p>") +
        K.tombol({ label: "Ambil Lencana", varian: "accent", penuh: true, aksi: "lencana" }) +
        '<p class="tengah"><button type="button" class="tautan" data-aksi="bahas" aria-expanded="false" aria-controls="pembahasan">Lihat pembahasan semua soal</button></p>' +
        '<div id="pembahasan" hidden><ol class="daftar-bahas">' + h.bahas.map(function (q) { return "<li><p class=\"label\">" + esc(q.soal) + "</p><p>Jawaban: " + esc(q.opsi[q.benar]) + ". " + esc(q.alasan) + "</p></li>"; }).join("") + "</ol></div>";
    } else {
      var kurang = batas - h.benar, topik = {};
      h.salah.forEach(function (x) { (topik[x.q.topik] = topik[x.q.topik] || []).push(x); });
      html += '<h1 class="judul-display">Belum lulus. Tinggal sedikit lagi.</h1>' +
        "<h2>" + h.benar + " dari " + h.total + " soal benar</h2>" + deretLed(h.benar, h.total) +
        '<p class="caption">Nilai ' + nilai + ". Satu LED = satu soal benar, garis = batas lulus (" + batas + " soal, nilai 70).</p>" +
        (next ? '<div class="sambungan"><span class="led" aria-hidden="true">' + n + '</span><span class="kabel-pendek" aria-hidden="true"></span><span class="led mati" aria-hidden="true">' + (n + 1) + "</span><p>Kabel ke Modul " + (n + 1) + " belum tersambung. Butuh " + kurang + " soal benar lagi.</p></div>" : "") +
        (offline ? '<p class="chip chip-accent">Tersimpan di HP ini</p>' : "") +
        "<h2>Yang perlu dipelajari lagi (" + h.salah.length + ' soal)</h2><ul class="daftar-cek">' + Object.keys(topik).map(function (t) {
          return '<li class="kartu baris-antara"><div><p class="label">' + esc(t) + '</p><p class="caption">' + topik[t].length + " soal belum tepat</p></div>" + K.tombol({ label: "Pelajari", varian: "secondary", href: tautanTopik(n, t) }) + "</li>";
        }).join("") + "</ul>" +
        '<div class="deret-tombol">' + K.tombol({ label: "Ulangi Kuis", href: "#/modul/" + n + "/kuis" }) + K.tombol({ label: "Pelajari lagi bagian yang salah", varian: "secondary", href: "#/modul/" + n + "/materi" }) + "</div>" +
        '<p class="caption">Kuis boleh diulang berapa kali pun. Nilai terbaikmu yang disimpan.</p>';
    }
    html += "</div></div>" + buka[1];
    return {
      judul: h.lulus ? "Lulus" : "Belum lulus", aktif: "modul-" + n, kelasIsi: "isi-kuis",
      topbar: { judul: "Hasil Kuis Modul " + n, kembali: "#/beranda" }, html: html,
      pasang: function (el) {
        LK.gerakModul(el);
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

  /* ---------- 06 Modal lencana ---------- */
  LK.modalLencana = function (n, h) {
    var m = LK.modul(n), next = n < 10, nilai = Math.round((h.benar / h.total) * 100);
    var konfeti = "";
    if (!LK.kurangiGerak()) for (var i = 0; i < 14; i++) konfeti += '<span style="left:' + (6 + i * 6.5) + "%;animation-delay:" + (i % 5) * 60 + 'ms"></span>';
    LK.modal({
      labelId: "lencana-judul", kelas: "tengah modal-lencana", fokus: '[data-aksi="lanjut-modul"]',
      html: '<div class="konfeti" aria-hidden="true">' + konfeti + "</div>" +
        '<span class="lencana-besar" aria-hidden="true">' + I("award") + "</span>" +
        '<h2 id="lencana-judul">Lencana baru: ' + esc(m.lencana) + "!</h2>" +
        '<p class="redup">Kamu sudah menyelesaikan Modul ' + n + ": " + esc(m.judul) + ".</p>" +
        K.chip("success", "Skor kuis " + h.benar + "/" + h.total + ". " + (nilai === 100 ? "Sempurna!" : "Bagus!")) +
        '<div class="deret-tombol tombol-lencana">' + K.tombol({ label: next ? "Lanjut ke Modul " + (n + 1) : "Lihat Sertifikat Selesai", varian: "accent", aksi: "lanjut-modul" }) +
        K.tombol({ label: "Lihat Rekap", varian: "ghost", aksi: "rekap" }) + "</div>",
      pasang: function (md, tutup) {
        md.querySelector('[data-aksi="lanjut-modul"]').addEventListener("click", function () { tutup(function () { LK.buka(next ? "#/beranda?naik=" + (n + 1) : "#/sertifikat"); }); });
        md.querySelector('[data-aksi="rekap"]').addEventListener("click", function () { tutup(function () { LK.buka("#/rekap"); }); });
      }
    });
  };
})();
