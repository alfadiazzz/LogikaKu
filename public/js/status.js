/*
 * Status: pengaturan tampilan, sesi siswa, dan progres.
 * Ada dua mode:
 * - Mode server (dibuka lewat Laravel): akun dan progres tersimpan di database
 *   lewat LK.api. Halaman punya <meta name="lk-api">.
 * - Mode demo (file statis atau GitHub Pages): tidak ada akun sungguhan, progres
 *   contoh disimpan di localStorage.
 * Di kedua mode, kata sandi tidak pernah disimpan di browser.
 */
window.LK = window.LK || {};
(function () {
  var D = window.LOGIKAKU_DATA;
  LK.data = D;

  var simpan = {
    baca: function (k, awal) {
      try { var v = localStorage.getItem(k); return v === null ? awal : JSON.parse(v); } catch (e) { return awal; }
    },
    tulis: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* abaikan */ } },
    hapus: function (k) { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }
  };
  LK.simpan = simpan;

  /* ---------- Pengaturan tampilan ---------- */
  var PREF = "logikaku-pengaturan";
  LK.pref = Object.assign({ tema: "otomatis", teks: "normal", gerak: "normal" }, simpan.baca(PREF, {}));
  LK.terapkanPref = function () {
    var r = document.documentElement;
    if (LK.pref.tema === "terang") r.setAttribute("data-theme", "light");
    else if (LK.pref.tema === "gelap") r.setAttribute("data-theme", "dark");
    else r.removeAttribute("data-theme");
    if (LK.pref.teks === "besar") r.setAttribute("data-teks", "besar"); else r.removeAttribute("data-teks");
    if (LK.pref.gerak === "kurang") r.setAttribute("data-gerak", "kurang"); else r.removeAttribute("data-gerak");
  };
  /* Tema yang sedang tampil: dari pilihan, atau dari pengaturan perangkat kalau "otomatis". */
  LK.temaAktif = function () {
    if (LK.pref.tema === "terang" || LK.pref.tema === "gelap") return LK.pref.tema;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "gelap" : "terang";
  };
  LK.ubahPref = function (k, v) { LK.pref[k] = v; simpan.tulis(PREF, LK.pref); LK.terapkanPref(); };
  LK.kurangiGerak = function () {
    return LK.pref.gerak === "kurang" || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  };

  /* ---------- Hubungan ke server Laravel ---------- */
  var metaApi = document.querySelector('meta[name="lk-api"]');
  LK.server = !!metaApi;
  /* Server hanya mengirim meta ini kalau kunci Google sudah diisi. */
  LK.google = !!document.querySelector('meta[name="lk-google"]');
  LK.api = {
    dasar: metaApi ? metaApi.getAttribute("content").replace(/\/$/, "") : "",
    /* Mengembalikan Promise berisi { ok, status, data }. Tidak pernah reject karena status HTTP. */
    kirim: function (metode, jalur, isi) {
      var token = document.querySelector('meta[name="csrf-token"]');
      return fetch(LK.api.dasar + jalur, {
        method: metode,
        credentials: "same-origin",
        headers: Object.assign({ "Accept": "application/json", "X-Requested-With": "XMLHttpRequest" },
          isi ? { "Content-Type": "application/json" } : {},
          token ? { "X-CSRF-TOKEN": token.getAttribute("content") } : {}),
        body: isi ? JSON.stringify(isi) : undefined
      }).then(function (r) {
        return r.text().then(function (t) {
          var data = null;
          try { data = t ? JSON.parse(t) : null; } catch (e) { data = null; }
          /* Token CSRF baru dikirim setiap masuk, daftar, dan keluar karena sesi diganti. */
          if (data && data.csrf && token) token.setAttribute("content", data.csrf);
          return { ok: r.ok, status: r.status, data: data };
        });
      }, function () { return { ok: false, status: 0, data: null }; });
    },
    /* Pesan galat pertama untuk satu kolom dari jawaban validasi Laravel (422). */
    galat: function (j, kolom) {
      return j && j.data && j.data.errors && j.data.errors[kolom] ? j.data.errors[kolom][0] : null;
    }
  };

  /* ---------- Sesi siswa ---------- */
  var SESI = "logikaku-sesi";
  function salin(o) { return JSON.parse(JSON.stringify(o)); }
  function sesiDimas() { return { nama: D.siswa.nama, email: D.siswa.email, peran: "siswa", kelas: [], progres: salin(D.progres), perluDiulang: salin(D.perluDiulang) }; }
  /* Di mode server, sesi baru terisi setelah LK.muatSesi() bertanya ke /saya. */
  LK.sesi = LK.server ? null : (simpan.baca(SESI, null) || sesiDimas());
  LK.simpanSesi = function () { if (!LK.server) simpan.tulis(SESI, LK.sesi); };
  LK.masukSebagaiDimas = function () { LK.sesi = sesiDimas(); LK.simpanSesi(); simpan.hapus(SALAH); salahMemori = {}; };
  LK.daftarBaru = function (nama, email, peran) {
    LK.sesi = { nama: nama || "Teman", email: email || "", peran: peran || "siswa", kelas: [], progres: {}, perluDiulang: [] };
    LK.simpanSesi();
  };
  /* Modul yang sudah dikuiskan tapi belum lulus, untuk bagian "Perlu diulang" di Rekap. Modul yang sudah
   * lulus tidak ikut walau kuis ulangnya jelek, karena yang dihitung nilai terbaik. */
  function hitungPerluDiulang(progres) {
    var hasil = [];
    D.modul.forEach(function (m) {
      var p = progres[m.no];
      if (p && (p.langkah || 0) < 3 && p.terakhir !== undefined && p.terakhir !== null && p.terakhir / p.total < 0.7) {
        hasil.push({ modul: m.no, topik: m.judul, benar: p.terakhir, total: p.total });
      }
    });
    return hasil;
  }
  /* Terima data akun dari server: { nama, email, progres: { "1": { langkah, terakhir, terbaik, total } } }. */
  LK.terimaSesi = function (d) {
    if (!d) { LK.sesi = null; return; }
    var progres = {};
    Object.keys(d.progres || {}).forEach(function (k) {
      var p = d.progres[k], o = { langkah: p.langkah || 0 };
      if (p.terakhir !== null && p.terakhir !== undefined) { o.terakhir = p.terakhir; o.terbaik = p.terbaik; o.total = p.total; }
      progres[k] = o;
    });
    /* Progres yang masih menunggu dikirim tetap terlihat, jadi tidak tampak mundur setelah dimuat ulang. */
    var menunggu = tertunda(d.email);
    Object.keys(menunggu).forEach(function (k) {
      var o = progres[k] || (progres[k] = { langkah: 0 });
      /* Paling tinggi 2: lulus (3) hanya datang dari kuis yang dinilai server. */
      o.langkah = Math.max(o.langkah, Math.min(menunggu[k], 2));
    });
    LK.sesi = { nama: d.nama, email: d.email, peran: d.peran || "siswa", punyaSandi: d.punyaSandi !== false, kelas: d.kelas || [], progres: progres, perluDiulang: hitungPerluDiulang(progres) };
  };
  LK.muatSesi = function () {
    if (!LK.server) return Promise.resolve(LK.sesi);
    return LK.api.kirim("GET", "/saya").then(function (j) {
      LK.terimaSesi(j.ok ? j.data : null);
      LK.sesiGagal = !j.ok && j.status !== 401;
      return LK.sesi;
    });
  };
  LK.masuk = function () { return !!LK.sesi; };

  /* ---------- Antrean progres (mode server) ----------
   * Langkah yang belum diterima server disimpan di localStorage, lalu dikirim lagi saat online, saat pindah
   * layar, atau saat halaman dibuka lagi. Bentuknya { email: { modul: langkah } }: dipisah per akun karena satu
   * komputer lab bisa dipakai beberapa siswa. */
  var ANTREAN = "logikaku-antrean", JEDA_ULANG = 30000;
  var antreanMemori = {}, sedangKirim = false, tungguUlang = null, sudahDikabari = false;
  /* antreanMemori dipakai kalau localStorage diblokir browser. */
  function bacaAntrean() { return simpan.baca(ANTREAN, null) || antreanMemori; }
  function tulisAntrean(a) { antreanMemori = a; simpan.tulis(ANTREAN, a); }
  function tertunda(email) { return bacaAntrean()[email] || {}; }
  function masukAntrean(email, n, langkah) {
    var a = bacaAntrean(), milik = a[email] || (a[email] = {});
    milik[n] = Math.max(milik[n] || 0, langkah);
    tulisAntrean(a);
  }
  function hapusAntrean(email, n, langkah) {
    var a = bacaAntrean(), milik = a[email];
    /* Langkah yang lebih tinggi bisa masuk selagi yang lama dikirim. Yang itu tetap menunggu. */
    if (!milik || milik[n] > langkah) return;
    delete milik[n];
    if (!Object.keys(milik).length) delete a[email];
    tulisAntrean(a);
  }
  /* Satu kabar per gangguan, supaya pembaca layar tidak mengulangnya setiap percobaan. */
  function kabariTertunda(teks) { if (!sudahDikabari) LK.umumkan(teks); sudahDikabari = true; }
  /* Penolakan yang tidak akan berubah kalau dikirim lagi: modul terkunci, tidak ada, atau isi tidak sah. */
  function ditolakTetap(status) { return status === 403 || status === 404 || status === 422; }
  LK.kirimAntrean = function () {
    if (!LK.server || !LK.sesi || sedangKirim) return;
    var email = LK.sesi.email, milik = tertunda(email), n = Object.keys(milik)[0];
    if (!n) return;
    var langkah = milik[n];
    clearTimeout(tungguUlang);
    sedangKirim = true;
    LK.api.kirim("POST", "/progres/" + n + "/langkah", { langkah: langkah }).then(function (j) {
      sedangKirim = false;
      if (j.ok || ditolakTetap(j.status)) {
        hapusAntrean(email, n, langkah);
        sudahDikabari = false;
        if (!j.ok) LK.umumkan("Progres Modul " + n + " ditolak server. Muat ulang halaman untuk melihat progres terakhirmu.");
        LK.kirimAntrean();
        return;
      }
      if (j.status === 401 || j.status === 419) {
        kabariTertunda("Sesimu sudah berakhir. Progresmu aman di perangkat ini dan dikirim setelah halaman dimuat ulang.");
        return;
      }
      kabariTertunda("Progresmu disimpan di perangkat ini dan dikirim saat online lagi.");
      /* Peristiwa "online" tidak selalu muncul, misalnya saat Wi-Fi tersambung tetapi internetnya mati. */
      tungguUlang = setTimeout(LK.kirimAntrean, JEDA_ULANG);
    });
  };

  /* ---------- Soal yang salah ----------
   * Id soal yang jawaban terakhirnya salah, untuk latihan ulang. Disimpan di perangkat ini saja, dalam bentuk
   * { akun: { modul: [id] } }. Akun ditulis sebagai sidik email, supaya di komputer lab email siswa lain tidak terbaca.
   * Kunci jawaban tidak ikut disimpan. */
  var SALAH = "logikaku-soal-salah", salahMemori = {};
  function akunSalah() {
    var h = 5381, e = LK.sesi.email || "";
    for (var i = 0; i < e.length; i++) h = ((h * 33) ^ e.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function bacaSalah() { return simpan.baca(SALAH, null) || salahMemori; }
  function tulisSalah(a) { salahMemori = a; simpan.tulis(SALAH, a); }
  /* Id soal yang masih salah. Id yang soalnya sudah tidak ada di bank dilewati. */
  LK.soalSalah = function (n) {
    var bank = (D.kuis[n] || []).map(function (q) { return q.id; });
    return ((bacaSalah()[akunSalah()] || {})[n] || []).filter(function (id) { return bank.indexOf(id) >= 0; });
  };
  LK.catatSoalSalah = function (n, id, salah) {
    var a = bacaSalah(), akun = akunSalah(), milik = a[akun] || (a[akun] = {});
    milik[n] = (milik[n] || []).filter(function (x) { return x !== id; });
    if (salah) milik[n].push(id);
    if (!milik[n].length) delete milik[n];
    if (!Object.keys(milik).length) delete a[akun];
    tulisSalah(a);
  };

  /* ---------- Modul ---------- */
  LK.modul = function (n) { return D.modul[n - 1]; };
  LK.semuaModul = function () { return D.modul; };
  LK.progres = function (n) { return LK.sesi.progres[n] || { langkah: 0 }; };
  LK.lulus = function (n) { return (LK.progres(n).langkah || 0) >= 3; };
  LK.terbuka = function (n) { return n === 1 || LK.lulus(n - 1); };
  LK.statusModul = function (n) {
    if (LK.lulus(n)) return "selesai";
    if (!LK.terbuka(n)) return "terkunci";
    return (LK.progres(n).langkah || 0) > 0 ? "berjalan" : "tersedia";
  };
  LK.modulSekarang = function () {
    for (var i = 1; i <= D.modul.length; i++) if (!LK.lulus(i) && LK.terbuka(i)) return i;
    return null;
  };
  LK.langkahModul = function (n) { return Math.min(LK.progres(n).langkah || 0, 3); };
  LK.setLangkah = function (n, l) {
    /* Modul terkunci yang dibuka lewat ?paksa hanya untuk ditinjau. Server menolak progresnya. */
    if (LK.server && LK.statusModul(n) === "terkunci") return;
    var p = LK.sesi.progres[n] || (LK.sesi.progres[n] = { langkah: 0 });
    if ((p.langkah || 0) < l) {
      p.langkah = l;
      if (LK.server) { masukAntrean(LK.sesi.email, n, l); LK.kirimAntrean(); }
    }
    LK.simpanSesi();
  };
  LK.penggunaBaru = function () {
    return !Object.keys(LK.sesi.progres).some(function (k) { return (LK.sesi.progres[k].langkah || 0) > 0; });
  };
  LK.ringkasan = function () {
    var selesai = 0, jumlah = 0, n = 0;
    D.modul.forEach(function (m) {
      var p = LK.progres(m.no);
      if (LK.lulus(m.no)) selesai++;
      if (p.terbaik !== undefined) { jumlah += (p.terbaik / p.total) * 100; n++; }
    });
    return { selesai: selesai, lencana: selesai, rata: n ? Math.round(jumlah / n) : null, adaSkor: n > 0 };
  };
  /* Mode demo: simpan hasil kuis di browser. Nilai terbaik yang disimpan. */
  LK.catatKuis = function (n, benar, total) {
    var p = LK.sesi.progres[n] || (LK.sesi.progres[n] = { langkah: 0 });
    var lulusSebelumnya = (p.langkah || 0) >= 3;
    p.terakhir = benar; p.total = total;
    if (p.terbaik === undefined || benar / total > p.terbaik / (p.total || total)) p.terbaik = benar;
    var lulus = benar / total >= 0.7;
    if (lulus) p.langkah = 3; else if ((p.langkah || 0) < 2) p.langkah = 2;
    LK.simpanSesi();
    return { lulus: lulus, baruLulus: lulus && !lulusSebelumnya };
  };
  /* Mode server: mulai percobaan kuis baru. Server memilih soalnya. Hasilnya { ok, soal: [id, ...] } atau { ok: false, pesan }. */
  LK.mulaiKuis = function (n) {
    return LK.api.kirim("POST", "/progres/" + n + "/kuis/mulai").then(function (j) {
      if (j.ok && j.data && Array.isArray(j.data.soal)) return { ok: true, soal: j.data.soal };
      if (j.status === 0) return { ok: false, pesan: "Soal kuis dipilih oleh server. Periksa koneksi internetmu, lalu coba lagi." };
      if (j.status === 429) return { ok: false, pesan: "Kamu terlalu sering memulai kuis. Tunggu satu menit, lalu coba lagi." };
      return { ok: false, pesan: pesanGagalKuis(j) };
    });
  };
  /* Mode server: kirim jawaban { id soal: indeks opsi asli } untuk dinilai Laravel. Progres di layar baru berubah
   * setelah server menjawab. Hasilnya { ok, lulus, benar, total, salah: [id, ...] } atau { ok: false, pesan }. */
  LK.kirimKuis = function (n, jawaban) {
    return LK.api.kirim("POST", "/progres/" + n + "/kuis", { jawaban: jawaban }).then(function (j) {
      var d = j.data;
      if (!j.ok || !d || !d.progres) return { ok: false, pesan: pesanGagalKuis(j) };
      if (LK.sesi) {
        LK.sesi.progres[n] = { langkah: d.progres.langkah || 0, terakhir: d.progres.terakhir, terbaik: d.progres.terbaik, total: d.progres.total };
        LK.sesi.perluDiulang = hitungPerluDiulang(LK.sesi.progres);
      }
      return { ok: true, lulus: d.lulus, benar: d.progres.terakhir, total: d.progres.total, salah: d.salah || [] };
    });
  };
  /* Mode server: periksa satu soal yang sudah dijawab. `id` adalah id soal, `opsi` indeks opsi asli.
   * Hasilnya { ok, kunci, alasan } atau { ok: false, pesan }. */
  LK.periksaKuis = function (n, id, opsi) {
    return LK.api.kirim("POST", "/progres/" + n + "/kuis/periksa", { soal: id, jawaban: opsi }).then(function (j) {
      if (!j.ok || !j.data || typeof j.data.kunci !== "number") return { ok: false, pesan: pesanGagalKuis(j) };
      return { ok: true, kunci: j.data.kunci, alasan: j.data.alasan };
    });
  };
  function pesanGagalKuis(j) {
    if (j.status === 0) return "Periksa koneksi internetmu, lalu kirim lagi. Jangan tutup halaman ini.";
    if (j.status === 401 || j.status === 419) return "Sesimu sudah berakhir. Muat ulang halaman, masuk, lalu kerjakan kuisnya lagi.";
    if (j.status === 403) return "Modul ini masih terkunci. Selesaikan modul sebelumnya dulu.";
    if (j.status === 409) return "Percobaan ini sudah tidak berlaku, misalnya karena kuisnya dibuka lagi di tab lain. Muat ulang halaman untuk mulai dengan soal baru.";
    if (j.status === 429) return "Kamu terlalu sering mengirim. Tunggu satu menit, lalu kirim lagi.";
    return "Server sedang bermasalah. Tunggu sebentar, lalu kirim lagi.";
  }

  LK.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  LK.acak = function (arr, benih) {
    /* Acak yang tetap (berbenih) supaya urutan sama setiap kali layar dibuka. */
    var a = arr.slice(), s = benih || 7;
    for (var i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; var j = Math.floor((s / 233280) * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };

  LK.terapkanPref();
})();
