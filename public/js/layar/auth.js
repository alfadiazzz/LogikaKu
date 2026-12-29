/* Layar 11 Landing, 12a/12b/12c Masuk dan Daftar, 13a/13b/13c Lupa kata sandi.
 * Mode server: formulir dikirim ke Laravel (LK.api). Mode demo: hanya validasi di klien,
 * tidak ada akun sungguhan. Kata sandi tidak pernah disimpan di browser. */
(function () {
  var I = LK.ikon, esc = LK.esc, K = LK.k;
  var POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---------- Bantuan formulir ---------- */
  LK.form = function (form, o) {
    var menekanKirim = false;
    form.addEventListener("pointerdown", function (e) { if (e.target.closest('button[type="submit"]')) { menekanKirim = true; setTimeout(function () { menekanKirim = false; }, 600); } });
    function kolom(id) { return form.querySelector('[data-kolom="' + id + '"]'); }
    function setGalat(id, pesan) {
      var k = kolom(id), inp = form.querySelector("#" + id);
      k.classList.toggle("error", !!pesan);
      k.querySelector(".galat span").textContent = pesan || "";
      if (pesan) inp.setAttribute("aria-invalid", "true"); else inp.removeAttribute("aria-invalid");
    }
    function nilai() { var v = {}; Object.keys(o.aturan).forEach(function (id) { v[id] = form.querySelector("#" + id).value; }); return v; }
    function cek(id) { var p = o.aturan[id](form.querySelector("#" + id).value, nilai()); setGalat(id, p); return p; }
    Object.keys(o.aturan).forEach(function (id) {
      var inp = form.querySelector("#" + id);
      inp.addEventListener("blur", function (e) {
        /* Lewati validasi blur kalau fokus pindah ke tombol kirim atau tombol mata:
         * pesan yang muncul/hilang di sini bisa menggeser tombol sebelum klik selesai. */
        if (menekanKirim || (e.relatedTarget && (e.relatedTarget.type === "submit" || e.relatedTarget.hasAttribute("data-mata")))) return;
        if (inp.value !== "" || kolom(id).classList.contains("error")) cek(id);
      });
      inp.addEventListener("input", function () { if (o.saatKetik) o.saatKetik(nilai()); });
    });
    function ringkas(judul, galat) {
      var lama = form.querySelector(".ringkasan-galat"); if (lama) lama.remove();
      var h = '<div class="ringkasan-galat" role="alert" tabindex="-1"><h2>' + I("alert-circle") + esc(judul) + "</h2><ul>" +
        galat.map(function (g) { return '<li><a href="#' + g.id + '" data-ke="' + g.id + '">' + esc(g.pesan) + "</a></li>"; }).join("") + "</ul></div>";
      form.insertAdjacentHTML("afterbegin", h);
      var r = form.querySelector(".ringkasan-galat");
      r.querySelectorAll("[data-ke]").forEach(function (a) {
        a.addEventListener("click", function (e) { e.preventDefault(); form.querySelector("#" + a.getAttribute("data-ke")).focus(); });
      });
      r.focus();
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var galat = [];
      Object.keys(o.aturan).forEach(function (id) { var p = cek(id); if (p) galat.push({ id: id, pesan: p }); });
      if (galat.length) { ringkas(o.judulGalat || "Ada yang perlu diperbaiki", galat); return; }
      var lama = form.querySelector(".ringkasan-galat"); if (lama) lama.remove();
      var btn = form.querySelector('button[type="submit"]');
      var w = btn.offsetWidth; btn.style.width = w + "px";
      btn.disabled = true; btn.setAttribute("aria-busy", "true");
      btn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Memuat...</span>';
      setTimeout(function () { o.kirim(nilai(), { ringkas: ringkas, setGalat: setGalat, pulihkan: function (label) { btn.disabled = false; btn.removeAttribute("aria-busy"); btn.innerHTML = "<span>" + esc(label) + "</span>"; } }); }, 600);
    });
    return { setGalat: setGalat, ringkas: ringkas };
  };
  var wajib = function (label) { return function (v) { return v.trim() ? null : label + " belum diisi."; }; };
  var aturanEmail = function (v) { return !v.trim() ? "Email belum diisi." : POLA_EMAIL.test(v.trim()) ? null : "Format email belum benar. Contoh: nama@email.com"; };
  var aturanSandiBaru = function (v) { return !v ? "Kata sandi belum diisi." : v.length < 8 ? "Kata sandi minimal 8 karakter." : null; };

  function pesanServer(j) {
    return j.status === 429 ? "Terlalu sering mencoba. Tunggu sebentar lalu coba lagi."
      : j.status === 0 ? "Belum tersambung ke server. Periksa koneksi lalu coba lagi."
      : j.status === 401 ? "Sesimu sudah berakhir. Muat ulang halaman, lalu masuk lagi."
      : j.status === 419 ? "Halaman sudah terlalu lama terbuka. Muat ulang halaman lalu coba lagi."
      : (j.data && j.data.message) || "Ada yang salah di server. Coba lagi sebentar lagi.";
  }

  /* Tampilkan galat dari server. petaKolom: nama kolom server -> id kolom formulir. */
  LK.galatServer = function (j, a, o) {
    a.pulihkan(o.label);
    var galat = [];
    Object.keys(o.petaKolom || {}).forEach(function (kunci) {
      var pesan = LK.api.galat(j, kunci);
      if (pesan) { a.setGalat(o.petaKolom[kunci], pesan); galat.push({ id: o.petaKolom[kunci], pesan: pesan }); }
    });
    if (!galat.length) {
      galat.push({ id: o.fokus, pesan: pesanServer(j) });
    }
    a.ringkas(o.judul, galat);
  };

  /* Modal konfirmasi untuk satu permintaan ke server. Kalau gagal, modal tetap terbuka dengan pesan galat.
   * o: { judul, isi (HTML), label, varian, judulGalat, kirim() -> Promise jawaban LK.api, sukses(jawaban) }. */
  LK.konfirmasi = function (o) {
    LK.modal({
      labelId: "konfirmasi-judul", deskId: "konfirmasi-isi",
      html: '<h2 id="konfirmasi-judul">' + esc(o.judul) + '</h2><div id="konfirmasi-isi" class="tumpuk-sm">' + o.isi + "</div>" +
        '<div data-galat></div><div class="deret-tombol">' + K.tombol({ label: "Batal", varian: "secondary", aksi: "batal" }) +
        K.tombol({ label: o.label, varian: o.varian, aksi: "lanjut" }) + "</div>",
      fokus: '[data-aksi="batal"]',
      pasang: function (md, tutup) {
        var lanjut = md.querySelector('[data-aksi="lanjut"]'), galat = md.querySelector("[data-galat]");
        md.querySelector('[data-aksi="batal"]').addEventListener("click", function () { tutup(); });
        lanjut.addEventListener("click", function () {
          if (lanjut.getAttribute("aria-busy")) return;
          lanjut.setAttribute("aria-busy", "true");
          galat.innerHTML = "";
          o.kirim().then(function (j) {
            if (j.ok) { tutup(function () { o.sukses(j); }); return; }
            lanjut.removeAttribute("aria-busy");
            galat.innerHTML = '<div class="ringkasan-galat" role="alert" tabindex="-1"><h2>' + I("alert-circle") + esc(o.judulGalat) + "</h2><p>" + esc(pesanServer(j)) + "</p></div>";
            galat.firstChild.focus();
          });
        });
      }
    });
  };

  /* ---------- Google ----------
   * Mode server: tombol hanya ada kalau kunci Google terisi, dan membuka /auth/google di server.
   * Mode demo: tombol selalu ada dan langsung masuk sebagai siswa contoh. */
  /* Logo "G" empat warna, sesuai pedoman merek Google. Jangan diubah warnanya. */
  var LOGO_GOOGLE = '<svg class="ikon" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>' +
    '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>' +
    '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>' +
    '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  var PEMISAH = '<div class="pemisah" role="separator"><span>atau</span></div>';
  function adaGoogle() { return !LK.server || LK.google; }
  function tombolGoogle(label, syaratId) {
    return K.tombol({ label: label, varian: "secondary", penuh: true, aksi: "google", gambar: LOGO_GOOGLE, syaratId: syaratId });
  }
  function pasangGoogle(el, demo) {
    var g = el.querySelector('[data-aksi="google"]');
    if (g) g.addEventListener("click", function () { if (LK.server) location.assign("auth/google"); else demo(); });
  }
  var PESAN_GOOGLE = {
    batal: ["Masuk dengan Google dibatalkan", "Coba lagi, atau masuk dengan email dan kata sandi."],
    gagal: ["Belum bisa masuk dengan Google", "Coba sekali lagi. Kalau masih gagal, masuk dengan email dan kata sandi."],
    email: ["Email Google-mu belum terverifikasi", "Verifikasi emailnya di akun Google dulu, atau masuk dengan email dan kata sandi."],
    lain: ["Email ini tersambung ke akun Google lain", "Masuk dengan email dan kata sandi. Kalau lupa, pakai Lupa kata sandi."]
  };

  /* ---------- Kerangka layar akun ---------- */
  function rangkaianMini() {
    var nama = ["Proposisi", "Operator", "Implikasi", "Tabel", "Ekuivalen"], led = "", kabel = "";
    for (var i = 0; i < 4; i++) kabel += '<span class="rangkaian-kabel' + (i < 3 ? " hidup" : "") + '" style="left:' + (10 + i * 20) + '%;width:20%"><span class="arus"></span></span>';
    nama.forEach(function (n, i) {
      led += '<span class="rangkaian-led"><span class="led ' + (i < 3 ? "selesai" : i === 3 ? "nyala" : "") + '">' + (i < 3 ? I("check", "ikon-sm") : i + 1) + '</span><span class="rangkaian-label">' + n + "</span></span>";
    });
    return '<div class="rangkaian" aria-hidden="true"><div class="rangkaian-baris">' + kabel + led + "</div></div>";
  }
  function layarAkun(o) {
    return {
      shell: "polos", judul: o.judul,
      html: '<div class="akun">' +
        '<aside class="akun-merek" aria-hidden="true"><div class="titik-breadboard"></div>' +
        '<a class="logo logo-terang" href="#/landing" tabindex="-1"><span class="logo-chip">' + K.tanda() + '</span>LogikaKu</a>' +
        '<div class="akun-merek-isi"><p class="akun-merek-judul">Satu akun, semua progresmu tersimpan.</p>' +
        "<p>Belajar di HP saat istirahat, lanjutkan di laptop lab. Rangkaianmu tetap menyala di modul terakhir.</p>" +
        '<div class="kartu kartu-melayang"><p class="caption">Beranda</p><p class="h3-like">Arus belajarmu sampai Modul 4.</p>' + rangkaianMini() + "</div></div>" +
        '<p class="caption akun-merek-kaki">Media belajar logika dan algoritma untuk kelas X TKJ dan RPL.</p></aside>' +
        '<div class="akun-kanan"><header class="topbar dengan-kembali akun-topbar"><a class="tombol-ikon" href="' + o.kembali + '" aria-label="Kembali">' + I("chevron-left", "ikon-lg") + "</a>" +
        K.logo("#/landing") + '<span class="spacer"></span>' + K.tombolTema() + "</header>" +
        '<main id="utama" class="akun-form" tabindex="-1">' + o.html + "</main></div></div>",
      pasang: o.pasang
    };
  }

  /* ---------- 12a / 12c Masuk ---------- */
  LK.rute("/masuk", function (ctx) {
    var gagal = !!ctx.q.gagal;
    var google = Object.prototype.hasOwnProperty.call(PESAN_GOOGLE, ctx.q.google) ? PESAN_GOOGLE[ctx.q.google] : null;
    var html = "<h1>Masuk</h1><p class=\"redup\">Lanjutkan belajar dari langkah terakhirmu.</p>" +
      '<form class="tumpuk" novalidate>' +
      (google ? '<div class="ringkasan-galat" role="alert" tabindex="-1"><h2>' + I("alert-circle") + google[0] + "</h2><p>" + google[1] + "</p></div>" : "") +
      (gagal ? '<div class="ringkasan-galat" role="alert" tabindex="-1"><h2>' + I("alert-circle") + 'Belum bisa masuk</h2><p>Email atau kata sandi belum cocok.</p><p><a href="#sandi" data-ke="sandi">Ke kolom kata sandi</a></p></div>' : "") +
      K.kolom({ id: "email", label: "Email", type: "email", autocomplete: "email", placeholder: "nama@email.com", nilai: gagal ? LK.data.siswa.email : "" }) +
      K.kolom({ id: "sandi", label: "Kata sandi", type: "password", autocomplete: "current-password", placeholder: "Kata sandimu", galat: gagal ? "Kata sandi belum cocok. Huruf besar dan kecil dibedakan." : "" }) +
      '<p class="kanan"><a class="tautan" href="#/lupa-sandi">Lupa kata sandi?</a></p>' +
      K.tombol({ label: "Masuk", type: "submit", penuh: true }) + "</form>" +
      (adaGoogle() ? PEMISAH + tombolGoogle("Lanjut dengan Google") : "") +
      '<p class="tengah">Belum punya akun? <a class="tautan" href="#/daftar">Daftar</a></p>';
    return layarAkun({
      judul: gagal ? "Masuk gagal" : "Masuk", kembali: "#/landing", html: html,
      pasang: function (el) {
        var form = el.querySelector("form");
        var f = LK.form(form, {
          judulGalat: "Belum bisa masuk",
          aturan: { email: aturanEmail, sandi: wajib("Kata sandi") },
          kirim: function (v, a) {
            if (LK.server) {
              LK.api.kirim("POST", "/masuk", { email: v.email.trim(), sandi: v.sandi }).then(function (j) {
                if (j.ok) { LK.terimaSesi(j.data.akun); LK.buka("#/beranda"); return; }
                LK.galatServer(j, a, { label: "Masuk", judul: "Belum bisa masuk", fokus: "sandi", petaKolom: { email: "email", sandi: "sandi" } });
                el.querySelector("#sandi").value = "";
              });
              return;
            }
            /* Mode demo: kata sandi pendek dianggap salah, untuk memperlihatkan state 12c. */
            if (v.sandi.length < 8) {
              a.pulihkan("Masuk");
              a.setGalat("sandi", "Kata sandi belum cocok. Huruf besar dan kecil dibedakan.");
              a.ringkas("Belum bisa masuk", [{ id: "sandi", pesan: "Ke kolom kata sandi" }]);
              return;
            }
            LK.masukSebagaiDimas();
            LK.buka("#/beranda");
          }
        });
        form.querySelectorAll("[data-ke]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); el.querySelector("#sandi").focus(); }); });
        if (gagal || google) form.querySelector(".ringkasan-galat").focus();
        pasangGoogle(el, function () { LK.masukSebagaiDimas(); LK.buka("#/beranda"); });
        void f;
      }
    });
  });

  /* ---------- 12b Daftar ---------- */
  LK.rute("/daftar", function () {
    var peranDipilih = "siswa";
    var html = "<h1>Daftar</h1><p class=\"redup\">Gratis. Progresmu tersimpan di akun.</p>" +
      (adaGoogle() ? tombolGoogle("Daftar dengan Google", "syarat-google") +
        '<p class="syarat" id="syarat-google">Khusus siswa. Guru mendaftar lewat formulir karena butuh kode undangan.</p>' + PEMISAH : "") +
      '<form class="tumpuk" novalidate>' +
      '<div class="kolom"><label>Daftar sebagai</label>' + K.segmen("peran", "Pilih peran akun", [{ nilai: "siswa", label: "Siswa" }, { nilai: "guru", label: "Guru" }], "siswa") + "</div>" +
      '<div class="kode-undangan" hidden>' + K.kolom({ id: "kode-guru", label: "Kode undangan guru", autocomplete: "off", bantuan: "Minta ke pengelola LogikaKu. Tanpa kode ini akun guru tidak bisa dibuat." }) + "</div>" +
      K.kolom({ id: "nama", label: "Nama panggilan", autocomplete: "nickname", placeholder: "Misalnya Dimas", maxlength: 20, bantuan: "Muncul di sapaan Beranda. Maksimal 20 karakter." }) +
      K.kolom({ id: "email", label: "Email", type: "email", autocomplete: "email", placeholder: "nama@email.com" }) +
      K.kolom({ id: "sandi", label: "Kata sandi", type: "password", autocomplete: "new-password", bantuan: "Minimal 8 karakter." }) +
      K.tombol({ label: "Daftar dan Mulai Belajar", type: "submit", penuh: true }) +
      '<p class="caption">Dengan mendaftar, kamu setuju dengan ketentuan layanan LogikaKu.</p></form>' +
      '<p class="tengah">Sudah punya akun? <a class="tautan" href="#/masuk">Masuk</a></p>';
    return layarAkun({
      judul: "Daftar", kembali: "#/landing", html: html,
      pasang: function (el) {
        K.pasangSegmen(el, "peran", function (v) {
          peranDipilih = v;
          /* Mode demo tidak punya server yang memeriksa kode. */
          el.querySelector(".kode-undangan").hidden = !(LK.server && v === "guru");
          var g = el.querySelector('[data-aksi="google"]');
          if (g) g.disabled = v === "guru";
        });
        LK.form(el.querySelector("form"), {
          aturan: {
            "kode-guru": function (v) { return LK.server && peranDipilih === "guru" && !v.trim() ? "Kode undangan guru belum diisi." : null; },
            nama: function (v) { return !v.trim() ? "Nama panggilan belum diisi." : v.trim().length > 20 ? "Nama panggilan maksimal 20 karakter." : null; },
            email: aturanEmail, sandi: aturanSandiBaru
          },
          kirim: function (v, a) {
            var tujuan = peranDipilih === "guru" ? "#/guru" : "#/beranda";
            if (!LK.server) { LK.daftarBaru(v.nama.trim(), v.email.trim(), peranDipilih); LK.buka(tujuan); return; }
            var isi = { nama: v.nama.trim(), email: v.email.trim(), sandi: v.sandi, peran: peranDipilih };
            if (peranDipilih === "guru") isi.kode_guru = v["kode-guru"].trim();
            LK.api.kirim("POST", "/daftar", isi).then(function (j) {
              if (j.ok) { LK.terimaSesi(j.data.akun); LK.buka(tujuan); return; }
              LK.galatServer(j, a, { label: "Daftar dan Mulai Belajar", judul: "Ada yang perlu diperbaiki", fokus: "email", petaKolom: { kode_guru: "kode-guru", nama: "nama", email: "email", sandi: "sandi" } });
            });
          }
        });
        pasangGoogle(el, function () { LK.daftarBaru("Teman", ""); LK.buka("#/beranda"); });
        el.querySelector("#email").focus();
      }
    });
  });

  /* ---------- Akun lama yang baru tersambung dengan Google ---------- */
  LK.rute("/google-tersambung", function () {
    return {
      judul: "Tersambung dengan Google", aktif: "profil", topbar: { judul: "Akun Google", kembali: "#/profil" },
      html: '<div class="tengah-720"><div class="keadaan kartu kartu-xl"><span class="petak-ikon sukses" aria-hidden="true">' + I("check-circle", "ikon-lg") + "</span>" +
        "<h1>Akunmu tersambung dengan Google</h1><p>Progres dan kelasmu tetap ada. Mulai sekarang, masuk dengan tombol Google.</p>" +
        '<p class="redup">Demi keamanan, kata sandi lamamu tidak berlaku lagi. Kamu bisa membuat yang baru di Profil.</p>' +
        K.tombol({ label: "Lanjut", href: LK.sesi.peran === "guru" ? "#/guru" : "#/beranda" }) + "</div></div>"
    };
  });

  /* ---------- 13a Lupa kata sandi ---------- */
  var emailLupa = "";
  LK.rute("/lupa-sandi", function () {
    var html = "<h1>Lupa kata sandi</h1><p class=\"redup\">Tulis email akunmu. Kami kirim tautan untuk membuat kata sandi baru.</p>" +
      '<form class="tumpuk" novalidate>' + K.kolom({ id: "email", label: "Email", type: "email", autocomplete: "email", placeholder: "nama@email.com", nilai: emailLupa }) +
      K.tombol({ label: "Kirim tautan", type: "submit", penuh: true }) + "</form>" +
      '<p class="tengah"><a class="tautan" href="#/masuk">Kembali ke Masuk</a></p>';
    return layarAkun({
      judul: "Lupa kata sandi", kembali: "#/masuk", html: html,
      pasang: function (el) {
        LK.form(el.querySelector("form"), {
          aturan: { email: aturanEmail },
          kirim: function (v, a) {
            emailLupa = v.email.trim();
            if (!LK.server) { LK.buka("#/cek-email"); return; }
            LK.api.kirim("POST", "/lupa-sandi", { email: emailLupa }).then(function (j) {
              if (j.ok) { LK.buka("#/cek-email"); return; }
              LK.galatServer(j, a, { label: "Kirim tautan", judul: "Tautan belum terkirim", fokus: "email", petaKolom: { email: "email" } });
            });
          }
        });
      }
    });
  });

  /* ---------- 13b Cek email ---------- */
  var hitung = null;
  /* Sama dengan 'throttle' di config/auth.php: sebelum 60 detik server tidak mengirim email kedua. */
  var JEDA_ULANG = 60;
  function labelTunggu(d) { return "Kirim ulang dalam " + Math.floor(d / 60) + ":" + String(d % 60).padStart(2, "0"); }
  LK.rute("/cek-email", function () {
    /* Dibuka langsung atau dimuat ulang: alamatnya tidak diketahui, jadi tidak ada yang bisa dikirim ulang. */
    if (LK.server && !emailLupa) {
      return layarAkun({
        judul: "Cek email", kembali: "#/lupa-sandi",
        html: '<span class="petak-ikon" aria-hidden="true">' + I("mail", "ikon-lg") + "</span><h1>Cek emailmu</h1>" +
          '<p class="redup">Kalau kamu baru saja meminta tautan, buka kotak masuk atau folder Spam. Tautannya berlaku 30 menit.</p>' +
          K.tombol({ label: "Minta tautan baru", penuh: true, href: "#/lupa-sandi" }) +
          '<p class="tengah"><a class="tautan" href="#/masuk">Kembali ke Masuk</a></p>'
      });
    }
    var html = '<span class="petak-ikon" aria-hidden="true">' + I("mail", "ikon-lg") + "</span><h1>Cek emailmu</h1>" +
      "<p>Kami sudah mengirim tautan ke <strong>" + esc(emailLupa || "emailmu") + "</strong>. Tautannya berlaku 30 menit.</p>" +
      '<p class="redup">Tidak ada di kotak masuk? Cek folder Spam.</p>' +
      (LK.server ? "" : K.tombol({ label: "Buka aplikasi email", penuh: true, href: "#/sandi-baru" }) +
        '<p class="caption">Di mode demo, tombol di atas meniru klik tautan di email.</p>') +
      K.tombol({ label: labelTunggu(JEDA_ULANG), varian: "secondary", penuh: true, nonaktif: true, id: "kirim-ulang", syaratId: "syarat-ulang" }) +
      '<p class="syarat" id="syarat-ulang">Aktif setelah hitungan selesai.</p>' +
      '<p class="caption" id="status-ulang" role="status"></p>' +
      '<p class="tengah"><a class="tautan" href="#/masuk">Kembali ke Masuk</a></p>';
    return layarAkun({
      judul: "Cek email", kembali: "#/lupa-sandi", html: html,
      pasang: function (el) {
        var btn = el.querySelector("#kirim-ulang"), status = el.querySelector("#status-ulang"), syarat = el.querySelector("#syarat-ulang"), sisa;
        function mulai() {
          clearInterval(hitung); sisa = JEDA_ULANG; btn.disabled = true; syarat.hidden = false;
          btn.querySelector("span").textContent = labelTunggu(sisa);
          hitung = setInterval(function () {
            if (!document.body.contains(btn)) { clearInterval(hitung); return; }
            sisa--;
            if (sisa <= 0) { clearInterval(hitung); btn.disabled = false; syarat.hidden = true; btn.querySelector("span").textContent = "Kirim ulang"; return; }
            btn.querySelector("span").textContent = labelTunggu(sisa);
          }, 1000);
        }
        btn.addEventListener("click", function () {
          function terkirim() { status.textContent = "Kalau " + (emailLupa || "emailmu") + " terdaftar, tautan baru sudah dikirim."; mulai(); }
          if (!LK.server) { terkirim(); return; }
          btn.disabled = true; status.textContent = "Mengirim...";
          LK.api.kirim("POST", "/lupa-sandi", { email: emailLupa }).then(function (j) {
            if (j.ok) { terkirim(); return; }
            btn.disabled = false; status.textContent = "Belum terkirim. " + pesanServer(j);
          });
        });
        mulai();
      }
    });
  });

  /* ---------- 13c Kata sandi baru ---------- */
  LK.rute("/sandi-baru", function (ctx) {
    var token = ctx.q.token, email = ctx.q.email;
    if (LK.server && (!token || !email)) {
      return layarAkun({
        judul: "Tautan tidak lengkap", kembali: "#/masuk",
        html: '<span class="petak-ikon" aria-hidden="true">' + I("alert-circle", "ikon-lg") + "</span><h1>Tautan tidak lengkap</h1>" +
          '<p class="redup">Buka tautan dari email persis seperti yang dikirim, atau minta tautan baru.</p>' +
          K.tombol({ label: "Minta tautan baru", penuh: true, href: "#/lupa-sandi" })
      });
    }
    var html = "<h1>Buat kata sandi baru</h1><p class=\"redup\">" + (LK.server ? "Untuk akun " + esc(email) + "." : "Pakai kata sandi yang belum pernah kamu pakai di sini.") + "</p>" +
      '<form class="tumpuk" novalidate>' +
      K.kolom({ id: "baru", label: "Kata sandi baru", type: "password", autocomplete: "new-password", bantuan: "Minimal 8 karakter." }) +
      K.kolom({ id: "ulang", label: "Ulangi kata sandi baru", type: "password", autocomplete: "new-password" }) +
      K.tombol({ label: "Simpan kata sandi", type: "submit", penuh: true }) + "</form>";
    return layarAkun({
      judul: "Kata sandi baru", kembali: "#/cek-email", html: html,
      pasang: function (el) {
        LK.form(el.querySelector("form"), {
          aturan: { baru: aturanSandiBaru, ulang: function (v, s) { return !v ? "Ulangi kata sandi baru." : v !== s.baru ? "Kata sandi belum sama dengan yang di atas." : null; } },
          kirim: function (v, a) {
            function selesai() { LK.buka("#/masuk"); setTimeout(function () { LK.umumkan("Kata sandi baru tersimpan. Silakan masuk."); }, 300); }
            if (!LK.server) { selesai(); return; }
            LK.api.kirim("POST", "/sandi-baru", { token: token, email: email, sandi: v.baru }).then(function (j) {
              if (j.ok) { selesai(); return; }
              LK.galatServer(j, a, { label: "Simpan kata sandi", judul: "Kata sandi belum diganti", fokus: "baru", petaKolom: { sandi: "baru", email: "baru" } });
            });
          }
        });
      }
    });
  });

  /* ---------- Gerak landing ----------
   * Mengikuti referensi video Syahrial (28 Nov): judul muncul dari blur kata demi kata, kartu hero
   * menyebar dari tengah, isi bagian muncul bergiliran saat digulir, judul bagian "terisi" seiring
   * guliran, panel Cara belajar membesar, dan kabel di kaki halaman tergambar sampai LED menyala.
   * Elemen tidak ditambah atau dibuang; tanpa JS atau dengan "Kurangi animasi" semuanya tampil diam. */
  /* ---------- Intro logo di Landing ----------
   * Gaya "titik jatuh": LED kuning jatuh dari atas lewat kabel, mendarat di tengah, cahayanya
   * membesar sampai layar jadi biru, lalu logo muncul dengan cincin dan serpihan yang memancar.
   * Setelah itu tanda logo terbang ke logo besar di hero dan halaman terbuka dari titik LED,
   * disusul animasi landing biasa.
   * Hanya sekali per tab, bisa dilewati (klik, Esc, gulir, tombol "Lewati"),
   * dan tidak tampil sama sekali dengan "Kurangi animasi". */
  var KUNCI_INTRO = "logikaku-intro";
  function serpihan() {
    var jenis = ["bulat", "kotak", "cacing", "bulat", "titik", "cacing", "kotak", "bulat", "titik", "cacing", "bulat", "kotak", "titik", "cacing"];
    var jari = Math.min(innerWidth, innerHeight) * 0.36 + 60;
    return jenis.map(function (j, i) {
      var sudut = (i / jenis.length) * Math.PI * 2 + (i % 2 ? 0.2 : -0.15);
      var r = jari * (0.72 + ((i * 37) % 10) / 22);
      var x = Math.round(Math.cos(sudut) * r), y = Math.round(Math.sin(sudut) * r * 0.82);
      var isi = j === "cacing" ? '<svg viewBox="0 0 24 12"><path d="M1 6c3-5 6 5 9 0s6-5 9 0 3 3 4 2"/></svg>' : "";
      return '<span class="intro-serpih ' + j + (i % 5 === 2 ? " kuning" : "") + '" style="--x:' + x + "px;--y:" + y + "px;--r:" + ((i * 47) % 180 - 90) + "deg;--i:" + i + '">' + isi + "</span>";
    }).join("");
  }
  LK.introLogo = function (L, lanjut) {
    var sudah = false;
    try { sudah = sessionStorage.getItem(KUNCI_INTRO) === "1"; } catch (e) { sudah = false; }
    if (!L || LK.kurangiGerak() || sudah || !window.requestAnimationFrame) { lanjut(); return; }
    try { sessionStorage.setItem(KUNCI_INTRO, "1"); } catch (e) { /* abaikan */ }

    var layar = document.createElement("div");
    layar.className = "intro-logo";
    layar.setAttribute("aria-hidden", "true");
    /* Skala bola biru supaya menutupi seluruh layar (diameter awal 18px). */
    layar.style.setProperty("--penuh", String(Math.ceil(Math.hypot(innerWidth, innerHeight) / 18) + 2));
    layar.innerHTML =
      '<div class="intro-jatuh"><svg class="intro-jejak" viewBox="0 0 30 300" preserveAspectRatio="none">' +
      '<path class="j1" d="M15 0c-6 40 8 70 0 110s6 70 0 110 4 50 0 80"/><path class="j2" d="M5 40c-3 30 4 60 0 90s3 50 0 80"/><path class="j3" d="M26 20c3 30-4 60 0 90s-3 40 0 60"/></svg>' +
      '<span class="intro-bola"></span></div>' +
      '<div class="intro-isi"><span class="intro-halo"></span><span class="intro-cincin"></span>' + serpihan() +
      '<div class="intro-tengah"><svg class="intro-tanda" viewBox="0 0 64 64"><rect class="intro-kotak" width="64" height="64" rx="14" fill="#14213D"/>' +
      '<path class="intro-kabel" d="M22 14v30h13" fill="none" stroke="#FFC233" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>' +
      '<circle class="intro-cahaya" cx="45" cy="44" r="12" fill="#FFC233" opacity=".25"/><circle class="intro-led" cx="45" cy="44" r="7" fill="#FFC233"/></svg>' +
      '<span class="intro-nama">' + "LogikaKu".split("").map(function (h, i) { return '<span style="--i:' + i + '">' + h + "</span>"; }).join("") + "</span></div>" +
      '<p class="intro-slogan">Belajar logika dan algoritma</p></div>';
    var lewati = document.createElement("button");
    lewati.type = "button"; lewati.className = "intro-lewati"; lewati.textContent = "Lewati";
    document.body.appendChild(layar); document.body.appendChild(lewati);
    document.documentElement.classList.add("intro-jalan");
    L.classList.add("dari-intro");

    var selesai = false, sudahLanjut = false, jam = [], tanda = layar.querySelector(".intro-tanda"), terbang = null;
    function lanjutLanding() { if (sudahLanjut) return; sudahLanjut = true; lanjut(); }
    function bersih() {
      jam.forEach(clearTimeout);
      document.removeEventListener("keydown", tombol); window.removeEventListener("wheel", akhiri); window.removeEventListener("touchmove", akhiri);
      if (layar.parentNode) layar.remove(); if (lewati.parentNode) lewati.remove(); if (terbang && terbang.parentNode) terbang.remove();
      document.documentElement.classList.remove("intro-jalan");
      L.classList.remove("dari-intro");
    }
    function akhiri() { if (selesai) return; selesai = true; bersih(); lanjutLanding(); }
    function tombol(e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") akhiri(); }
    lewati.addEventListener("click", akhiri);
    layar.addEventListener("click", akhiri);
    document.addEventListener("keydown", tombol);
    window.addEventListener("wheel", akhiri, { passive: true }); window.addEventListener("touchmove", akhiri, { passive: true });

    /* Tahap 1 (0 sampai 1,6 detik) diatur CSS: kabel, LED, tulisan. Tahap 2 di sini. */
    jam.push(setTimeout(function () {
      if (selesai) return;
      var tujuan = L.querySelector(".hero-isi > .logo-chip");
      var a = tanda.getBoundingClientRect();
      var led = { x: a.left + a.width * 45 / 64, y: a.top + a.height * 44 / 64 };
      layar.classList.add("intro-buka");
      lewati.remove();
      /* Landing mulai bergerak di balik layar yang terbuka. */
      lanjutLanding();
      /* Tanda terbang ke logo besar di hero. */
      /* Tanda dipindah ke lapisan sendiri supaya tidak ikut tertutup lubang yang membuka halaman. */
      terbang = document.createElement("div");
      terbang.className = "intro-terbang"; terbang.setAttribute("aria-hidden", "true");
      terbang.style.left = a.left + "px"; terbang.style.top = a.top + "px"; terbang.style.width = a.width + "px"; terbang.style.height = a.height + "px";
      terbang.appendChild(tanda); document.body.appendChild(terbang);
      if (tujuan && terbang.animate) {
        var b = tujuan.getBoundingClientRect();
        var skala = b.width / a.width, dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
        terbang.animate([{ transform: "none" }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + skala + ")" }],
          { duration: 800, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "forwards" });
      }
      /* Lubang melingkar dari titik LED membesar sampai menutupi layar. */
      var jauh = Math.hypot(Math.max(led.x, innerWidth - led.x), Math.max(led.y, innerHeight - led.y)) + 40, mulai = null;
      function buka(t) {
        if (selesai) return;
        if (mulai === null) mulai = t;
        var k = Math.min(1, (t - mulai) / 900), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, r = e * jauh;
        var m = "radial-gradient(circle at " + led.x + "px " + led.y + "px, transparent " + r + "px, #000 " + (r + 1.5) + "px)";
        layar.style.webkitMaskImage = m; layar.style.maskImage = m;
        if (k < 1) requestAnimationFrame(buka);
      }
      requestAnimationFrame(buka);
      jam.push(setTimeout(function () {
        if (tujuan) tujuan.classList.add("intro-tiba");
        selesai = true; bersih();
      }, 900));
    }, 2900));
  };

  LK.gerakLanding = function (L) {
    if (!L || LK.kurangiGerak()) return;
    L.classList.add("gerak-landing");

    /* Judul hero: pecah jadi kata. Pembaca layar tetap membaca kalimat utuh dari aria-label. */
    var judul = L.querySelector(".judul-hero"), n = 0;
    if (judul) {
      judul.setAttribute("aria-label", judul.textContent.replace(/\s+/g, " ").trim());
      judul.querySelectorAll(":scope > span").forEach(function (sp) {
        sp.setAttribute("aria-hidden", "true");
        sp.innerHTML = sp.textContent.trim().split(/\s+/).map(function (k) {
          return '<span class="kata" style="--i:' + (n++) + '">' + esc(k) + "</span>";
        }).join(" ");
      });
    }

    /* Kartu hero (layar lebar): mulai bertumpuk di tengah kotak hero, lalu menyebar ke tempatnya. */
    var hero = L.querySelector(".hero");
    if (hero && window.matchMedia("(min-width: 1280px)").matches) {
      var hb = hero.getBoundingClientRect(), cx = hb.left + hb.width / 2, cy = hb.top + hb.height / 2;
      L.querySelectorAll(".melayang > *").forEach(function (k, i) {
        var b = k.getBoundingClientRect();
        if (!b.width) return;
        k.style.setProperty("--dx", Math.round((cx - (b.left + b.width / 2)) * 0.8) + "px");
        k.style.setProperty("--dy", Math.round((cy - (b.top + b.height / 2)) * 0.8) + "px");
        k.style.setProperty("--i", i);
        k.classList.add("sebar");
      });
    }

    /* Muncul saat digulir, bergiliran di dalam satu kelompok. */
    var target = [];
    function tandai(sel, kelompok) {
      L.querySelectorAll(sel).forEach(function (e) {
        if (!e.getClientRects().length) return; /* tersembunyi di ukuran layar ini */
        var saudara = kelompok ? Array.prototype.indexOf.call(e.parentNode.children, e) : 0;
        e.style.setProperty("--i", saudara);
        e.classList.add("muncul");
        target.push(e);
      });
    }
    if (!hero || !window.matchMedia("(min-width: 1280px)").matches) tandai(".melayang > .kartu-melayang", true);
    tandai(".landing-bagian > .lebar-baca, .landing-bagian > .judul-bab");
    tandai(".grid-landing > .kartu-landing, .cara-langkah > li", true);
    tandai(".landing-ajak > *", true);
    tandai(".landing-kaki");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (isi) {
        isi.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("tampak"); io.unobserve(x.target); } });
      }, { rootMargin: "0px 0px -12% 0px", threshold: 0.15 });
      target.forEach(function (e) { io.observe(e); });
    } else {
      target.forEach(function (e) { e.classList.add("tampak"); });
    }

    /* Judul bagian terisi kata demi kata mengikuti guliran. */
    var isiJudul = [];
    L.querySelectorAll(".landing-bagian > h2").forEach(function (h) {
      h.setAttribute("aria-label", h.textContent);
      var kata = h.textContent.trim().split(/\s+/);
      h.innerHTML = '<span aria-hidden="true">' + kata.map(function (k) { return '<span class="kata-isi">' + esc(k) + "</span>"; }).join(" ") + "</span>";
      isiJudul.push({ h: h, kata: h.querySelectorAll(".kata-isi") });
    });
    var panel = L.querySelector(".panel-balik"), kaki = L.querySelector(".landing-kaki");
    var jalan = false;
    function hitung() {
      jalan = false;
      if (!document.body.contains(L)) { window.removeEventListener("scroll", minta); window.removeEventListener("resize", minta); return; }
      var vh = window.innerHeight;
      isiJudul.forEach(function (o) {
        var r = o.h.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, (vh * 0.92 - r.top) / (vh * 0.4)));
        var m = o.kata.length;
        o.kata.forEach(function (k, i) { k.style.opacity = (0.18 + 0.82 * Math.min(1, Math.max(0, p * m - i))).toFixed(3); });
      });
      if (panel) {
        var rp = panel.getBoundingClientRect();
        var q = Math.min(1, Math.max(0, (vh - rp.top) / (vh * 0.7)));
        panel.style.setProperty("--p", q.toFixed(3));
      }
      if (kaki) {
        var rk = kaki.getBoundingClientRect();
        var pk = Math.min(1, Math.max(0, (vh - rk.top) / (rk.height * 0.9)));
        kaki.style.setProperty("--p", pk.toFixed(3));
        kaki.classList.toggle("nyala", pk > 0.97);
      }
    }
    function minta() { if (!jalan) { jalan = true; requestAnimationFrame(hitung); } }
    window.addEventListener("scroll", minta, { passive: true });
    window.addEventListener("resize", minta);
    hitung();
  };

  /* ---------- 11 Landing ---------- */
  LK.rute("/landing", function () {
    var led10 = "";
    for (var i = 0; i < 10; i++) led10 += '<span class="led-kecil' + (i < 3 ? " nyala" : "") + '"></span>';
    var modul = "";
    LK.data.bab.forEach(function (b) {
      modul += '<h3 class="judul-bab">' + esc(b.judul) + '</h3><div class="grid-landing">' + b.modul.map(function (n) {
        var m = LK.modul(n);
        return '<article class="kartu kartu-landing"><span class="led nyala nomor">' + n + "</span><h4>" + esc(m.judul) + '</h4><p class="redup">' + esc(m.desk) + "</p>" +
          '<p class="caption">Latihan: ' + esc(m.namaLatihan) + "</p>" + K.chip("accent", "Lencana: " + m.lencana) + "</article>";
      }).join("") + "</div>";
    });
    var kodeMini = '<div class="kode-mini"><p class="caption">Pseudocode: langkah 6 dari 11</p><ol class="trace-mini">' +
      ["BACA n", "total ← 0", "UNTUK i ← 1 SAMPAI n", "    total ← total + i", "SELESAI UNTUK", "TULIS total"].map(function (b, i) {
        return '<li class="' + (i === 3 ? "aktif" : "") + '">' + (i === 3 ? '<span class="led-kecil nyala"></span>' : "<span></span>") + "<span>" + (i + 1) + "</span><span>" + esc(b) + "</span></li>";
      }).join("") + '</ol><p class="chip chip-accent mono">total 1 → 3</p></div>';
    var html =
      '<header class="landing-nav">' + K.logo("#/landing") +
      '<nav class="landing-tautan" aria-label="Bagian halaman"><a href="#/landing" data-gulir="modul">Modul</a><a href="#/landing" data-gulir="cara">Cara Belajar</a><a href="#/landing" data-gulir="tentang">Tentang</a></nav>' +
      '<div class="baris landing-aksi">' + K.tombol({ label: "Masuk", varian: "secondary", href: "#/masuk", kelas: "hanya-tablet" }) + K.tombol({ label: "Mulai Belajar", href: "#/daftar" }) + K.tombolTema() + "</div></header>" +
      '<main id="utama" tabindex="-1">' +
      '<section class="hero" aria-labelledby="hero-judul"><div class="titik-breadboard" aria-hidden="true"></div>' +
      '<svg class="jalur-pcb" aria-hidden="true" viewBox="0 0 1280 900" preserveAspectRatio="none"><path d="M250 64 H420 L470 104 H560 M720 104 H830 L880 80 H970 M300 390 H370 L440 230 L520 125 M790 125 L870 230 L910 380 H1075"/></svg>' +
      '<div class="hero-isi"><span class="logo-chip besar" aria-hidden="true">' + K.tanda() + '</span>' +
      '<h1 id="hero-judul" class="judul-hero"><span>Belajar logika jadi</span> <span class="biru">semudah menyalakan lampu</span></h1>' +
      '<p class="teks-lg redup hero-desk">Media belajar interaktif untuk siswa SMK kelas X: dari proposisi dan tabel kebenaran sampai flowchart, percabangan, dan perulangan.</p>' +
      '<p class="baris hero-led"><span class="deret-led" aria-hidden="true">' + led10 + '</span><span class="caption">10 modul dalam 2 bab: Logika dan Algoritma</span></p>' +
      '<div class="hero-cta">' + K.tombol({ label: "Mulai Belajar Gratis", href: "#/daftar", kelas: "tombol-cahaya" }) + '<p class="caption">Gratis. Bisa dibuka di HP dan laptop.</p></div></div>' +
      '<div class="melayang" aria-hidden="true">' +
      '<div class="kartu kartu-melayang m-tabel"><p class="caption">Tabel Kebenaran</p><p class="mono label">p ∧ q</p><div class="baris">' + K.sel(true) + K.sel(false) + '<span class="sel benar">F' + I("check", "tanda") + "</span></div></div>" +
      '<div class="kartu kartu-melayang m-gerbang"><p class="caption">Lab Gerbang: LED menyala</p><div class="gerbang-mini-papan"><div class="tumpuk-sm"><span class="baris"><b class="mono">A</b>' + '<span class="saklar-pil nyala"></span></span><span class="baris"><b class="mono">B</b><span class="saklar-pil nyala"></span></span></div><span class="gerbang-mini">AND</span><span class="led nyala"></span></div></div>' +
      '<div class="kartu kartu-melayang m-kuis"><p class="caption">Kuis Modul 2</p><p>p = T dan q = F. Berapa nilai p ∧ q?</p><div class="opsi benar"><span class="tuts">B</span><span class="opsi-label">F (salah)</span><span class="opsi-status">' + I("check-circle", "ikon-sm") + "Benar</span></div></div>" +
      '<div class="kartu kartu-melayang m-flow"><p class="caption">Flowchart</p><div class="fc-mini">' + LK.blokFC({ bentuk: "terminal", label: "Mulai" }) + I("arrow-down", "ikon-sm") + LK.blokFC({ bentuk: "keputusan", label: "n mod 2 = 0?" }) + "</div></div>" +
      '<div class="kartu kartu-melayang m-kode">' + kodeMini + "</div>" +
      '<div class="kartu kartu-melayang m-rangkaian"><p class="caption">Beranda</p><p class="h3-like">Arus belajarmu sampai Modul 4.</p>' + rangkaianMini() + "</div>" +
      '<div class="ubin-simbol"><span>∨</span><span>∧</span><span class="merah">¬</span><span class="kuning">T</span><span>F</span></div>' +
      "</div></section>" +
      '<section id="modul" class="landing-bagian" aria-labelledby="modul-judul"><h2 id="modul-judul" class="judul-display">Sepuluh modul, dua rangkaian</h2>' +
      '<p class="teks-lg redup lebar-baca">Bab 1 melatih logika, Bab 2 menyusun algoritma. Setiap modul punya materi, latihan interaktif, dan kuis. Lulus kuis dengan nilai 70 ke atas menyalakan modul berikutnya.</p>' + modul + "</section>" +
      '<section id="cara" class="landing-bagian panel-balik" aria-labelledby="cara-judul"><h2 id="cara-judul">Cara belajar</h2><ol class="cara-langkah">' +
      [["Materi", "Penjelasan pendek dengan contoh."], ["Latihan", "Coba langsung: ketuk, isi tabel, nyalakan saklar."], ["Kuis", "10 soal. Nilai 70 membuka modul berikutnya."], ["Lencana", "Kumpulkan satu lencana tiap modul."]].map(function (c, i) {
        return '<li class="kartu"><span class="led nyala">' + (i + 1) + "</span><h3>" + c[0] + '</h3><p class="redup">' + c[1] + "</p></li>";
      }).join("") + "</ol></section>" +
      /* Ajakan penutup: tombol membawa ke atas dulu, lalu ke Daftar (yang punya tautan ke Masuk). */
      '<section id="ajak" class="landing-ajak" aria-labelledby="ajak-judul">' +
      '<span class="led nyala besar" aria-hidden="true"></span>' +
      '<h2 id="ajak-judul" class="judul-display">Siap menyalakan rangkaianmu?</h2>' +
      '<p class="teks-lg redup">Gratis. Daftar sekali, progresmu tersimpan di akun.</p>' +
      K.tombol({ label: "Mulai Belajar", href: "#/daftar", ikonKanan: "arrow-up", kelas: "tombol-cahaya", attr: ' data-aksi="mulai-atas"' }) +
      '<p class="caption">Sudah punya akun? <a class="tautan" href="#/masuk" data-aksi="masuk-atas">Masuk</a></p>' +
      "</section></main>" +
      '<footer id="tentang" class="landing-kaki">' +
      '<svg class="kabel-kaki" aria-hidden="true" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 40 H260 Q290 40 300 20 T340 10 H620 Q650 10 660 30 T700 50 H1168"/></svg><span class="led-kaki" aria-hidden="true"></span>' +
      K.logo("#/landing") + '<p class="caption">Media belajar logika dan algoritma untuk kelas X TKJ dan RPL.</p>' +
      (LK.server ? "" : '<p class="caption"><a class="tautan-kaki" href="#/layar">Daftar semua layar prototype</a></p>') + "</footer>";
    return {
      shell: "polos", judul: "Belajar logika jadi semudah menyalakan lampu", html: '<div class="landing">' + html + "</div>",
      pasang: function (el) {
        var L = document.querySelector(".landing");
        LK.introLogo(L, function () { LK.gerakLanding(L); });
        /* Tombol di bawah: gulir halus ke atas, lalu buka Daftar/Masuk (atau Beranda kalau sudah masuk). */
        el.querySelectorAll('[data-aksi="mulai-atas"], [data-aksi="masuk-atas"]').forEach(function (a) {
          a.addEventListener("click", function (e) {
            e.preventDefault();
            var tujuan = LK.server && LK.masuk() ? "#/beranda" : a.getAttribute("href");
            if (LK.kurangiGerak() || window.scrollY < 4) { LK.buka(tujuan); return; }
            window.scrollTo({ top: 0, behavior: "smooth" });
            var mulai = Date.now();
            (function tunggu() {
              if (window.scrollY < 4 || Date.now() - mulai > 1500) { LK.buka(tujuan); return; }
              requestAnimationFrame(tunggu);
            })();
          });
        });
        /* Tautan navigasi Modul, Cara Belajar, Tentang ada di <header> di dalam .landing (di luar #utama). */
        (L || el).querySelectorAll("[data-gulir]").forEach(function (a) {
          a.addEventListener("click", function (e) {
            e.preventDefault();
            var t = document.getElementById(a.getAttribute("data-gulir"));
            if (!t) return;
            t.scrollIntoView({ behavior: LK.kurangiGerak() ? "auto" : "smooth" });
            t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true });
          });
        });
      }
    };
  });
})();
