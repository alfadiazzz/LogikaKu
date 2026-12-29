/* Layar 07 Rekap, 10a Rekap kosong, 14 Profil, 14b Keluar, 21/21b/21c Ganti kata sandi,
 * serta halaman bantu "Daftar layar" untuk meninjau prototype. */
(function () {
  var I = LK.ikon, esc = LK.esc, K = LK.k;

  /* ---------- 07 Rekap / 10a Rekap kosong ---------- */
  LK.rute("/rekap", function (ctx) {
    var r = LK.ringkasan();
    var tb = { judul: "Rekap Skor", kembali: "#/beranda" };
    if (!r.adaSkor || ctx.q.kosong) {
      return {
        judul: "Rekap kosong", aktif: "rekap", topbar: tb,
        html: '<div class="rekap"><div class="sapaan"><p class="caption">Rekap Skor</p><h1 class="judul-display">Rekap Belajarmu</h1></div><div class="p-panel keadaan r-kosong">' +
          '<div class="led-padam" aria-hidden="true"><span class="kabel-pendek"></span><span class="led mati">1</span><span class="kabel-pendek"></span></div>' +
          '<h2>Belum ada skor</h2><p class="redup">Kerjakan kuis Modul 1 untuk menyalakan rangkaianmu.</p>' +
          K.tombol({ label: "Mulai Modul 1", href: "#/modul/1/materi" }) + "</div></div>"
      };
    }
    var total = LK.data.modul.length;
    var lencana = LK.data.modul.map(function (m) {
      var dapat = LK.lulus(m.no);
      return '<li class="lencana' + (dapat ? "" : " terkunci") + '"><span class="lencana-gambar">' + LK.gambarLencana(m.no, dapat) + '</span><span class="lencana-nama">' + esc(m.lencana) + '</span><span class="sr-only">' + (dapat ? "sudah didapat" : "belum didapat") + "</span></li>";
    }).join("");
    var ulang = LK.sesi.perluDiulang || [];
    var perlu = ulang.length
      ? ulang.map(function (u) {
        return '<li class="r-ulang"><div class="baris-antara"><h3>' + esc(u.topik) + "</h3>" + K.chip("error", "Perlu diulang") + "</div>" +
          '<p class="caption">Modul ' + u.modul + ", " + u.benar + " dari " + u.total + " soal benar</p>" +
          '<div class="deret-tombol">' + K.tombol({ label: "Pelajari lagi", varian: "secondary", href: LK.tautanTopik(u.modul, u.topik) }) + K.tombol({ label: "Latihan lagi", varian: "ghost", href: "#/modul/" + u.modul + "/latihan" }) + "</div></li>";
      }).join("")
      : '<li class="r-ulang r-ulang-beres"><span class="petak-ikon sukses" aria-hidden="true">' + I("check-circle") + '</span><div><h3>Semua materi sudah kamu kuasai</h3><p class="redup">Coba ulangi kuis untuk skor sempurna.</p></div></li>';
    var latih = LK.data.modul.map(function (m) {
      var jumlah = LK.statusModul(m.no) === "terkunci" ? 0 : LK.soalSalah(m.no).length;
      return jumlah ? '<li class="r-ulang r-latih baris-antara"><div><h3>' + esc(m.judul) + '</h3><p class="caption">Modul ' + m.no + ", " + jumlah + " soal</p></div>" +
        K.tombol({ label: "Latih", varian: "secondary", href: "#/modul/" + m.no + "/ulang", attr: ' aria-label="Latih soal yang salah di Modul ' + m.no + '"' }) + "</li>" : "";
    }).join("");
    var skor = LK.data.modul.map(function (m) {
      var p = LK.progres(m.no), ada = p.terbaik !== undefined, lulus = LK.lulus(m.no);
      var chip = lulus ? K.chip("success", "Lulus") : ada ? K.chip("error", "Perlu diulang") : LK.statusModul(m.no) === "terkunci" ? K.chip("muted", "Belum dimulai") : K.chip("muted", "Belum ada skor");
      var persen = ada ? Math.round((p.terbaik / p.total) * 100) : 0;
      return '<li class="baris-skor' + (ada ? "" : " kosong") + '"><span class="r-no" aria-hidden="true">' + m.no + '</span><div class="r-skor-isi"><p class="label">Modul ' + m.no + ": " + esc(m.judul) + '</p><p class="caption">' + (ada ? "Terakhir " + p.terakhir + "/" + p.total + ", terbaik " + p.terbaik + "/" + p.total : "Belum ada skor") + "</p>" +
        (ada ? '<span class="r-bar' + (lulus ? " lulus" : "") + '" aria-hidden="true"><span style="width:' + persen + '%"></span></span>' : "") + "</div>" + chip + "</li>";
    }).join("");
    var html = '<div class="rekap">' +
      '<div class="p-panel r-atas"><div class="sapaan"><p class="caption">Rekap Skor</p><h1 class="judul-display">Rekap Belajarmu</h1>' +
      '<p class="teks-lg redup">' + r.selesai + " dari " + total + " modul selesai. " + (ulang.length ? ulang.length + " materi perlu diulang." : "Tidak ada materi yang perlu diulang.") + "</p></div>" +
      '<section class="ringkasan r-ringkasan" aria-label="Ringkasan"><div class="kotak-angka"><strong>' + r.selesai + "/" + total + '</strong><span>Modul selesai</span></div>' +
      '<div class="kotak-angka"><strong>' + r.lencana + '</strong><span>Lencana</span></div><div class="kotak-angka"><strong>' + (r.rata === null ? "–" : r.rata) + "</strong><span>Rata-rata skor</span></div></section>" +
      '<div class="p-kotak">' + K.progresBar((r.selesai / total) * 100, r.selesai + " dari " + total + " modul", "Progres seluruh modul") + "</div></div>" +
      '<section class="p-panel" aria-labelledby="judul-lencana">' + K.kepalaPanel("award", "judul-lencana", "Lencana", r.lencana + " dari " + total + " lencana terkumpul", r.selesai >= total ? K.tombol({ label: "Lihat Sertifikat", varian: "accent", href: "#/sertifikat" }) : "") +
      '<div class="p-kotak"><ul class="deret-lencana">' + lencana + "</ul></div></section>" +
      '<div class="r-bawah">' +
      '<div class="r-kolom"><section class="p-panel" aria-labelledby="judul-ulang">' + K.kepalaPanel("alert-circle", "judul-ulang", "Perlu diulang", "Materi yang skornya masih di bawah 70") +
      '<ul class="daftar-polos tumpuk-sm">' + perlu + "</ul></section>" +
      (latih ? '<section class="p-panel" aria-labelledby="judul-latih">' + K.kepalaPanel("x-circle", "judul-latih", "Soal yang salah", "Latih lagi tanpa mengubah nilai kuis") +
        '<ul class="daftar-polos tumpuk-sm">' + latih + "</ul></section>" : "") + "</div>" +
      '<section class="p-panel" aria-labelledby="judul-skor">' + K.kepalaPanel("bar-chart", "judul-skor", "Skor per modul", "Skor kuis terakhir dan terbaik") +
      '<ul class="daftar-skor">' + skor + "</ul></section></div></div>";
    return {
      judul: "Rekap Skor", aktif: "rekap", topbar: tb, html: html,
      pasang: function (el, tenang) { gerakRekap(el, tenang); }
    };
  });

  /* Gerak Rekap: panel naik bergiliran, angka menghitung, lencana muncul satu per satu,
   * batang skor terisi. Mati total dengan "Kurangi animasi". */
  function gerakRekap(el, tenang) {
    var R = el.querySelector(".rekap");
    if (!R || LK.kurangiGerak()) return;
    R.querySelectorAll(".p-panel").forEach(function (p, i) { p.style.setProperty("--i", i); });
    R.querySelectorAll(".r-ringkasan .kotak-angka").forEach(function (k, i) {
      k.style.setProperty("--i", i);
      if (LK.hitungAngka && !tenang) LK.hitungAngka(k.querySelector("strong"), 250 + i * 90);
    });
    R.querySelectorAll(".lencana").forEach(function (x, i) { x.style.setProperty("--i", i); });
    R.querySelectorAll(".baris-skor").forEach(function (x, i) { x.style.setProperty("--i", i); });
    R.classList.add("gerak-rekap");
    if (tenang) R.classList.add("tenang");
  }

  /* ---------- 14 Profil dan Pengaturan ---------- */
  function bukaKeluar() {
    LK.modal({
      labelId: "keluar-judul", deskId: "keluar-desk", kelas: "tengah",
      html: '<span class="petak-ikon" aria-hidden="true">' + I("log-out", "ikon-lg") + '</span><h2 id="keluar-judul">Keluar dari LogikaKu?</h2>' +
        '<p id="keluar-desk" class="redup">Progres, skor, dan lencanamu tetap tersimpan di akun. Kamu bisa masuk lagi kapan saja.</p>' +
        '<div class="deret-tombol penuh-lebar">' + K.tombol({ label: "Batal", varian: "secondary", aksi: "batal" }) + K.tombol({ label: "Keluar", aksi: "keluar" }) + "</div>",
      fokus: '[data-aksi="batal"]',
      pasang: function (md, tutup) {
        md.querySelector('[data-aksi="batal"]').addEventListener("click", function () { tutup(); });
        md.querySelector('[data-aksi="keluar"]').addEventListener("click", function () {
          if (!LK.server) { tutup(function () { LK.buka("#/landing"); }); return; }
          LK.api.kirim("POST", "/keluar").then(function () { LK.sesi = null; tutup(function () { LK.buka("#/landing"); }); });
        });
      }
    });
  }
  function bukaKeluarKelas(k) {
    LK.konfirmasi({
      judul: "Keluar dari kelas " + k.nama + "?", label: "Keluar dari kelas", varian: "bahaya", judulGalat: "Belum bisa keluar dari kelas",
      isi: "<p>" + esc(k.guru) + " tidak bisa lagi melihat email, nilai, dan progresmu di Dasbor Guru. Rekap yang sudah diunduh gurumu tidak ikut terhapus.</p>" +
        '<p class="redup">Progres dan skormu tetap tersimpan di akun. Untuk bergabung lagi, kamu butuh kode dari guru.</p>',
      kirim: function () {
        if (LK.server) return LK.api.kirim("DELETE", "/kelas/" + k.id + "/keanggotaan");
        LK.sesi.kelas = LK.sesi.kelas.filter(function (x) { return x.id !== k.id; });
        LK.simpanSesi();
        return Promise.resolve({ ok: true });
      },
      sukses: function (j) {
        if (j.data) LK.terimaSesi(j.data.akun);
        LK.buka("#/profil"); LK.umumkan("Kamu sudah keluar dari kelas " + k.nama + ".");
      }
    });
  }
  /* Siswa memeriksa kelas, guru, dan data yang akan terlihat sebelum bergabung. */
  function bukaSetujuGabung(kelas, kode) {
    LK.konfirmasi({
      judul: "Gabung ke kelas ini?", label: "Setuju dan gabung", judulGalat: "Belum bisa bergabung",
      isi: '<dl class="g-info-kelas"><div><dt>Kelas</dt><dd>' + esc(kelas.nama) + "</dd></div><div><dt>Guru</dt><dd>" + esc(kelas.guru) + "</dd></div></dl>" +
        "<p>Setelah bergabung, guru ini bisa melihat dan mengunduh:</p>" +
        '<ul class="g-data-terlihat"><li>nama panggilanmu</li><li>alamat emailmu</li><li>progres dan nilai kuis terbaikmu di setiap modul</li></ul>' +
        '<p class="redup">Kata sandimu tidak terlihat. Kalau kamu tidak mengenal nama gurunya, jangan bergabung dan tanyakan dulu ke gurumu. Kamu bisa keluar kapan saja dari Profil.</p>',
      kirim: function () {
        if (LK.server) return LK.api.kirim("POST", "/kelas/gabung", { kode: kode, setuju: true });
        LK.sesi.kelas = (LK.sesi.kelas || []).concat({ id: Date.now(), nama: kelas.nama, kode: kode, guru: kelas.guru });
        LK.simpanSesi();
        return Promise.resolve({ ok: true });
      },
      sukses: function (j) {
        if (j.data) LK.terimaSesi(j.data.akun);
        LK.buka("#/profil"); LK.umumkan("Berhasil bergabung ke kelas " + kelas.nama + ".");
      }
    });
  }
  /* ---------- 14 Profil: siapa kamu, perjalanan belajar, dan akun ---------- */
  LK.rute("/profil", function (ctx) {
    var inisial = (LK.sesi.nama || "?").trim().charAt(0).toUpperCase();
    var r = LK.ringkasan(), total = LK.data.modul.length;
    var html = '<div class="halaman-panel profil">' +
      '<section class="p-panel profil-kepala" aria-labelledby="nama-profil"><div class="profil-sampul" aria-hidden="true"></div>' +
      '<div class="profil-isi"><span class="avatar profil-avatar" aria-hidden="true">' + esc(inisial) + "</span>" +
      '<div class="profil-nama"><p class="caption">Profil</p><h1 id="nama-profil">' + esc(LK.sesi.nama) + '</h1><p class="redup email">' + esc(LK.sesi.email || "Belum ada email") + "</p></div>" +
      '<div class="profil-aksi">' + K.tombol({ label: "Ubah profil", varian: "secondary", aksi: "ubah" }) + "</div></div></section>" +
      '<section class="p-panel" aria-labelledby="judul-perjalanan">' +
      K.kepalaPanel("bar-chart", "judul-perjalanan", "Perjalanan belajar", "Ringkasan progresmu sejauh ini", K.tautan("#/rekap", "Lihat rekap skor")) +
      '<div class="ringkasan profil-angka">' +
      '<div class="kotak-angka"><strong>' + r.selesai + "/" + total + "</strong><span>Modul selesai</span></div>" +
      '<div class="kotak-angka"><strong>' + r.lencana + "</strong><span>Lencana</span></div>" +
      '<div class="kotak-angka"><strong>' + (r.rata === null ? "–" : r.rata) + "</strong><span>Rata-rata skor</span></div></div>" +
      '<div class="p-kotak">' + K.progresBar((r.selesai / total) * 100, r.selesai + " dari " + total + " modul", "Progres seluruh modul") + "</div></section>" +
      (LK.sesi.peran === "guru"
        ? '<section class="p-panel" aria-labelledby="judul-kelas-guru">' + K.kepalaPanel("bar-chart", "judul-kelas-guru", "Dasbor Guru", "Buat kelas, bagikan kode, dan pantau progres siswa", K.tombol({ label: "Buka Dasbor Guru", href: "#/guru" })) + "</section>"
        : '<section class="p-panel" aria-labelledby="judul-kelas-siswa">' + K.kepalaPanel("book-open", "judul-kelas-siswa", "Kelas", "Gabung ke kelas gurumu memakai kode kelas") +
          ((LK.sesi.kelas && LK.sesi.kelas.length)
            ? '<ul class="daftar-polos tumpuk-sm">' + LK.sesi.kelas.map(function (k) {
              return '<li class="p-kotak baris-antara g-kelas-siswa"><div><strong>' + esc(k.nama) + '</strong><p class="caption">Guru: ' + esc(k.guru) + ' · Kode <span class="mono">' + esc(k.kode) + "</span></p></div>" +
                K.tombol({ label: "Keluar dari kelas", varian: "ghost", aksi: "keluar-kelas", attr: ' data-id="' + k.id + '" aria-label="Keluar dari kelas ' + esc(k.nama) + '"' }) + "</li>";
            }).join("") + '</ul><p class="caption">Guru di kelas ini bisa melihat nama, email, progres, dan nilai kuismu.</p>'
            : "") +
          '<form class="g-gabung-form" id="form-gabung-kelas" novalidate>' +
          K.kolom({ id: "kode-kelas", label: "Kode kelas dari guru", placeholder: "Contoh: LK-84A9K", maxlength: 12 }) +
          K.tombol({ label: "Gabung Kelas", type: "submit" }) + "</form></section>") +
      '<section class="p-panel" aria-labelledby="judul-akun">' + K.kepalaPanel("lock", "judul-akun", "Akun", "Keamanan dan sesi masuk") +
      '<div class="daftar-setel">' +
      '<a class="setel" href="#/profil/ganti-sandi"><span><span class="label">' + (LK.sesi.punyaSandi === false ? "Buat kata sandi" : "Ganti kata sandi") + '</span><span class="caption" style="display:block">' + (LK.sesi.punyaSandi === false ? "Supaya bisa masuk tanpa Google juga." : "Perbarui kata sandi untuk masuk.") + '</span></span>' + I("chevron-right") + "</a>" +
      '<a class="setel" href="#/pengaturan"><span><span class="label">Pengaturan tampilan</span><span class="caption" style="display:block">Mode warna, ukuran teks, dan animasi.</span></span>' + I("chevron-right") + "</a>" +
      '<button type="button" class="setel" data-aksi="keluar"><span><span class="label bahaya">Keluar</span><span class="caption" style="display:block">Progresmu tetap tersimpan di akun.</span></span><span class="bahaya">' + I("log-out") + "</span></button>" +
      "</div></section></div>";
    return {
      judul: "Profil", aktif: "profil", topbar: { judul: "Profil", kembali: "#/beranda" }, html: html,
      pasang: function (el) {
        el.querySelector('[data-aksi="keluar"]').addEventListener("click", bukaKeluar);
        el.querySelector('[data-aksi="ubah"]').addEventListener("click", function () { LK.buka("#/profil/ubah"); });
        el.querySelectorAll('[data-aksi="keluar-kelas"]').forEach(function (b) {
          b.addEventListener("click", function () {
            bukaKeluarKelas(LK.sesi.kelas.filter(function (k) { return String(k.id) === b.getAttribute("data-id"); })[0]);
          });
        });
        var fg = el.querySelector("#form-gabung-kelas");
        if (fg) LK.form(fg, {
          aturan: { "kode-kelas": function (v) { return v.trim() ? null : "Kode kelas belum diisi."; } },
          kirim: function (v, a) {
            var kode = v["kode-kelas"].trim().toUpperCase();
            if (!LK.server) { a.pulihkan("Gabung Kelas"); bukaSetujuGabung({ nama: "Kelas Demo", guru: "Guru Demo" }, kode); return; }
            LK.api.kirim("POST", "/kelas/pratinjau", { kode: kode }).then(function (j) {
              if (!j.ok || !j.data) {
                LK.galatServer(j, a, { label: "Gabung Kelas", judul: "Belum bisa bergabung", fokus: "kode-kelas", petaKolom: { kode: "kode-kelas" } });
                return;
              }
              a.pulihkan("Gabung Kelas");
              if (j.data.kelas.sudahGabung) {
                var pesan = "Kamu sudah bergabung di kelas " + j.data.kelas.nama + ".";
                a.setGalat("kode-kelas", pesan); a.ringkas("Tidak perlu bergabung lagi", [{ id: "kode-kelas", pesan: pesan }]);
                return;
              }
              bukaSetujuGabung(j.data.kelas, kode);
            });
          }
        });
        if (ctx.q.tersimpan) LK.umumkan("Profil sudah diperbarui.");
        if (ctx.q.keluar) bukaKeluar();
      }
    };
  });

  /* ---------- 14c Pengaturan: tampilan dan gerak ---------- */
  LK.rute("/pengaturan", function () {
    var html = '<div class="halaman-panel pengaturan">' +
      '<div class="sapaan"><h1 class="judul-display">Pengaturan</h1><p class="teks-lg redup">Atur tampilan LogikaKu supaya nyaman dipakai belajar.</p></div>' +
      '<section class="p-panel" aria-labelledby="judul-tampilan">' + K.kepalaPanel("sun", "judul-tampilan", "Tampilan", "Warna dan ukuran teks") +
      '<div class="daftar-atur">' +
      '<div class="atur"><div class="atur-teks"><p class="label" id="lbl-mode">Mode warna</p><p class="caption">Otomatis mengikuti pengaturan perangkatmu.</p></div>' +
      '<div class="atur-kendali">' + K.segmen("tema", "Mode warna", [{ nilai: "terang", label: "Terang" }, { nilai: "gelap", label: "Gelap" }, { nilai: "otomatis", label: "Otomatis" }], LK.pref.tema) + "</div></div>" +
      '<div class="atur"><div class="atur-teks"><p class="label">Ukuran teks</p><p class="caption">Teks besar memperbesar semua tulisan sekitar 12%.</p></div>' +
      '<div class="atur-kendali">' + K.segmen("teks", "Ukuran teks", [{ nilai: "normal", label: "Normal" }, { nilai: "besar", label: "Besar" }], LK.pref.teks) + "</div></div>" +
      "</div></section>" +
      '<section class="p-panel" aria-labelledby="judul-gerak">' + K.kepalaPanel("lightbulb", "judul-gerak", "Gerak", "Animasi di seluruh aplikasi") +
      '<div class="daftar-atur"><div class="atur"><div class="atur-teks"><p class="label" id="lbl-gerak">Kurangi animasi</p><p class="caption" id="gerak-ket">Kabel langsung menyala tanpa animasi arus.</p></div>' +
      '<div class="atur-kendali"><button type="button" class="saklar" role="switch" id="saklar-gerak" aria-labelledby="lbl-gerak" aria-describedby="gerak-ket" aria-checked="' + (LK.pref.gerak === "kurang") + '"><span class="saklar-pil" aria-hidden="true"></span><span class="saklar-huruf" aria-hidden="true">' + (LK.pref.gerak === "kurang" ? "T" : "F") + "</span></button></div></div></div></section>" +
      "</div>";
    return {
      judul: "Pengaturan", aktif: "pengaturan", topbar: { judul: "Pengaturan", kembali: "#/profil" }, html: html,
      pasang: function (el) {
        K.pasangSegmen(el, "tema", function (v) { LK.ubahPref("tema", v); LK.segarkanTombolTema(); LK.umumkan("Mode warna: " + v + "."); });
        K.pasangSegmen(el, "teks", function (v) { LK.ubahPref("teks", v); });
        var sg = el.querySelector("#saklar-gerak");
        sg.addEventListener("click", function () {
          var on = sg.getAttribute("aria-checked") !== "true";
          sg.setAttribute("aria-checked", on); sg.querySelector(".saklar-huruf").textContent = on ? "T" : "F";
          LK.ubahPref("gerak", on ? "kurang" : "normal");
        });
      }
    };
  });

  /* ---------- 14d Ubah profil: nama dan email ---------- */
  LK.rute("/profil/ubah", function () {
    /* Ganti email butuh kata sandi, jadi terkunci untuk akun Google yang belum punya. */
    var tanpaSandi = LK.sesi.punyaSandi === false, awalEmail = LK.sesi.email || "";
    var html = '<div class="halaman-panel ubah-profil">' +
      '<section class="p-panel" aria-labelledby="judul-ubah">' +
      K.kepalaPanel("user", "judul-ubah", "Ubah profil", "Nama panggilan dan email untuk masuk", "", "h1") +
      '<form class="tumpuk form-panel" novalidate>' +
      K.kolom({ id: "nama", label: "Nama panggilan", autocomplete: "nickname", nilai: LK.sesi.nama, maxlength: 20, bantuan: "Maksimal 20 karakter. Tampil di Beranda dan Profil." }) +
      K.kolom({ id: "email", label: "Email", type: "email", autocomplete: "email", inputmode: "email", nilai: awalEmail, hanyaBaca: tanpaSandi,
        bantuan: tanpaSandi ? "Dari akun Google-mu. Untuk menggantinya, buat kata sandi dulu di Profil." : "" }) +
      '<div class="konfirmasi-sandi" hidden>' +
      K.kolom({ id: "sandi", label: "Kata sandi saat ini", type: "password", autocomplete: "current-password", bantuan: "Dibutuhkan karena kamu mengganti email." }) + "</div>" +
      '<div class="deret-tombol">' + K.tombol({ label: "Simpan profil", type: "submit" }) + K.tombol({ label: "Batal", varian: "ghost", href: "#/profil" }) + "</div>" +
      "</form></section></div>";
    return {
      judul: "Ubah profil", aktif: "profil", topbar: { judul: "Ubah profil", kembali: "#/profil" }, html: html,
      pasang: function (el) {
        var form = el.querySelector("form"), blokSandi = el.querySelector(".konfirmasi-sandi");
        function emailBerubah(v) { return v.trim().toLowerCase() !== awalEmail.toLowerCase(); }
        LK.form(form, {
          judulGalat: "Profil belum disimpan",
          aturan: {
            nama: function (v) { return !v.trim() ? "Nama panggilan belum diisi." : v.trim().length > 20 ? "Nama panggilan maksimal 20 karakter." : null; },
            email: function (v) { return !v.trim() ? "Email belum diisi." : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? null : "Format email belum benar. Contoh: nama@email.com"; },
            sandi: function (v, s) { return LK.server && emailBerubah(s.email) && !v ? "Masukkan kata sandi untuk mengganti email." : null; }
          },
          saatKetik: function (v) { blokSandi.hidden = !(LK.server && emailBerubah(v.email)); },
          kirim: function (v, a) {
            var isi = { nama: v.nama.trim(), email: v.email.trim().toLowerCase() };
            if (!LK.server) {
              LK.sesi.nama = isi.nama; LK.sesi.email = isi.email; LK.simpanSesi();
              LK.buka("#/profil?tersimpan"); return;
            }
            if (emailBerubah(v.email)) isi.sandi = v.sandi;
            LK.api.kirim("PUT", "/profil", isi).then(function (j) {
              if (j.ok && j.data && j.data.akun) { LK.terimaSesi(j.data.akun); LK.buka("#/profil?tersimpan"); return; }
              LK.galatServer(j, a, { label: "Simpan profil", judul: "Profil belum disimpan", fokus: "nama", petaKolom: { nama: "nama", email: "email", sandi: "sandi" } });
            });
          }
        });
      }
    };
  });

  /* Akun Google tanpa kata sandi: tautannya dikirim ke email, sama seperti lupa kata sandi. */
  function buatSandi() {
    return {
      judul: "Buat kata sandi", aktif: "profil", topbar: { judul: "Buat kata sandi", kembali: "#/profil" },
      html: '<div class="tengah-720 tumpuk akun-form-sempit"><h1>Buat kata sandi</h1>' +
        "<p>Akunmu masuk dengan Google dan belum punya kata sandi. Kami kirim tautan untuk membuatnya ke <strong>" + esc(LK.sesi.email) + "</strong>.</p>" +
        K.tombol({ label: "Kirim tautan", penuh: true, aksi: "kirim-tautan" }) + '<p role="status" data-status></p></div>',
      pasang: function (el) {
        var btn = el.querySelector('[data-aksi="kirim-tautan"]'), status = el.querySelector("[data-status]");
        btn.addEventListener("click", function () {
          btn.disabled = true; status.textContent = "Mengirim...";
          LK.api.kirim("POST", "/lupa-sandi", { email: LK.sesi.email }).then(function (j) {
            btn.disabled = j.ok;
            status.textContent = j.ok ? "Tautan sudah dikirim dan berlaku 30 menit. Tidak ada di kotak masuk? Cek folder Spam."
              : j.status === 429 ? "Terlalu sering mencoba. Tunggu sebentar lalu coba lagi." : "Belum terkirim. Periksa koneksi lalu coba lagi.";
          });
        });
      }
    };
  }

  /* ---------- 21 / 21c / 21b Ganti kata sandi ---------- */
  LK.rute("/profil/ganti-sandi", function (ctx) {
    var tb = { judul: "Ganti kata sandi", kembali: "#/profil" };
    if (ctx.q.tersimpan) {
      return {
        judul: "Kata sandi sudah diganti", aktif: "profil", topbar: tb,
        html: '<div class="tengah-720"><div class="keadaan kartu kartu-xl"><span class="petak-ikon sukses" aria-hidden="true">' + I("check-circle", "ikon-lg") + "</span>" +
          '<h1>Kata sandi sudah diganti</h1><p class="redup">Pakai kata sandi baru saat masuk berikutnya.</p>' + K.tombol({ label: "Kembali ke Profil", href: "#/profil" }) + "</div></div>"
      };
    }
    if (LK.sesi.punyaSandi === false) return buatSandi();
    var gagal = !!ctx.q.gagal;
    var html = '<div class="tengah-720 tumpuk akun-form-sempit"><h1>Ganti kata sandi</h1><p class="redup">Akun: ' + esc(LK.sesi.email || LK.sesi.nama) + "</p>" +
      '<form class="tumpuk" novalidate>' +
      (gagal ? '<div class="ringkasan-galat" role="alert" tabindex="-1"><h2>' + I("alert-circle") + 'Kata sandi belum diganti</h2><p><a href="#lama" data-ke="lama">Kata sandi lama yang kamu masukkan belum cocok.</a></p></div>' : "") +
      K.kolom({ id: "lama", label: "Kata sandi lama", type: "password", autocomplete: "current-password", galat: gagal ? "Kata sandi lama belum cocok." : "" }) +
      K.kolom({ id: "baru", label: "Kata sandi baru", type: "password", autocomplete: "new-password", bantuan: "Minimal 8 karakter." }) +
      K.kolom({ id: "ulang", label: "Ulangi kata sandi baru", type: "password", autocomplete: "new-password" }) +
      K.tombol({ label: "Simpan kata sandi", type: "submit", penuh: true, nonaktif: true, syaratId: "syarat-sandi" }) +
      '<p class="syarat" id="syarat-sandi">Aktif setelah semua kolom terisi.</p>' +
      K.tombol({ label: "Batal", varian: "ghost", href: "#/profil", penuh: true }) + "</form>" +
      '<p class="caption">Lupa kata sandi lama? Keluar dulu, lalu pilih "Lupa kata sandi?" di halaman Masuk.</p></div>';
    return {
      judul: gagal ? "Kata sandi belum diganti" : "Ganti kata sandi", aktif: "profil", topbar: tb, html: html,
      pasang: function (el) {
        var form = el.querySelector("form"), btn = form.querySelector('button[type="submit"]'), syarat = el.querySelector("#syarat-sandi");
        LK.form(form, {
          judulGalat: "Kata sandi belum diganti",
          aturan: {
            lama: function (v) { return v ? null : "Kata sandi lama belum diisi."; },
            baru: function (v, s) { return !v ? "Kata sandi baru belum diisi." : v.length < 8 ? "Kata sandi minimal 8 karakter." : v === s.lama ? "Kata sandi baru harus berbeda dari yang lama." : null; },
            ulang: function (v, s) { return !v ? "Ulangi kata sandi baru." : v !== s.baru ? "Kata sandi belum sama dengan yang di atas." : null; }
          },
          saatKetik: function (v) { var penuh = v.lama && v.baru && v.ulang; btn.disabled = !penuh; syarat.hidden = !!penuh; },
          kirim: function (v, a) {
            if (!LK.server) { LK.buka("#/profil/ganti-sandi?tersimpan"); return; }
            LK.api.kirim("PUT", "/sandi", { lama: v.lama, baru: v.baru }).then(function (j) {
              if (j.ok) { LK.buka("#/profil/ganti-sandi?tersimpan"); return; }
              LK.galatServer(j, a, { label: "Simpan kata sandi", judul: "Kata sandi belum diganti", fokus: "lama", petaKolom: { lama: "lama", baru: "baru" } });
              btn.disabled = false;
            });
          }
        });
        form.querySelectorAll("[data-ke]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); el.querySelector("#lama").focus(); }); });
        if (gagal) form.querySelector(".ringkasan-galat").focus();
      }
    };
  });

  /* ---------- Daftar layar (bantu tinjau) ---------- */
  var DAFTAR = [
    ["11-landing", "Landing", "#/landing"], ["12a-masuk", "Masuk", "#/masuk"], ["12b-daftar", "Daftar", "#/daftar"], ["12c-masuk-gagal", "Masuk gagal", "#/masuk?gagal"],
    ["13a-lupa-sandi", "Lupa kata sandi", "#/lupa-sandi"], ["13b-cek-email", "Cek email", "#/cek-email"], ["13c-sandi-baru", "Kata sandi baru", "#/sandi-baru"],
    ["01-beranda", "Beranda", "#/beranda"], ["01b-beranda-naik", "Beranda setelah modul selesai (arus mengalir)", "#/layar/naik"], ["01c-beranda-baru", "Beranda pengguna baru", "#/layar/baru"],
    ["02-materi", "Materi Modul 4", "#/modul/4/materi"], ["02b-materi-proposisi", "Materi Modul 1: Apa itu Proposisi?", "#/modul/1/materi"],
    ["03-simulasi", "Latihan tabel kebenaran (sudah dicek)", "#/modul/4/latihan?demo=salah"], ["04-flowchart", "Latihan flowchart", "#/modul/7/latihan?paksa"],
    ["05a-kuis-belum", "Kuis belum menjawab", "#/modul/4/kuis"], ["05b-kuis-benar", "Kuis benar", "#/modul/4/kuis?demo=benar"], ["05c-kuis-salah", "Kuis salah", "#/modul/4/kuis?demo=salah"],
    ["05d-hasil-lulus", "Hasil lulus", "#/modul/4/hasil?demo=lulus"], ["05e-hasil-belum-lulus", "Hasil belum lulus", "#/modul/4/hasil?demo=belum"], ["06-lencana", "Modal lencana", "#/modul/4/hasil?demo=lulus&lencana"],
    ["07-rekap", "Rekap skor", "#/rekap"], ["08-pseudocode", "Penelusur pseudocode", "#/modul/8/latihan?paksa&demo"], ["09-gerbang", "Lab gerbang logika", "#/modul/2/latihan"],
    ["10a-kosong-rekap", "Rekap kosong", "#/rekap?kosong"], ["10b-error-materi", "Materi gagal dimuat", "#/modul/4/materi?gagal"], ["10c-offline-beranda", "Beranda offline", "#/beranda?offline"], ["10d-memuat-beranda", "Memuat beranda", "#/beranda?memuat"],
    ["14-profil", "Profil", "#/profil"], ["14b-keluar", "Konfirmasi keluar", "#/profil?keluar"], ["14c-pengaturan", "Pengaturan", "#/pengaturan"], ["14d-ubah-profil", "Ubah profil", "#/profil/ubah"],
    ["15-latihan-proposisi", "Latihan proposisi", "#/modul/1/latihan"], ["15b-latihan-proposisi-benar", "Latihan proposisi benar", "#/modul/1/latihan?demo=benar"],
    ["16-latihan-implikasi", "Latihan implikasi", "#/modul/3/latihan"], ["17-latihan-ekuivalensi", "Latihan ekuivalensi", "#/modul/5/latihan?paksa"], ["18-latihan-komputasi", "Latihan berpikir komputasional", "#/modul/6/latihan?paksa"],
    ["19-latihan-percabangan", "Latihan percabangan", "#/modul/9/latihan?paksa"], ["20-latihan-perulangan", "Latihan perulangan", "#/modul/10/latihan?paksa"],
    ["21-ganti-sandi", "Ganti kata sandi", "#/profil/ganti-sandi"], ["21b-sandi-tersimpan", "Kata sandi tersimpan", "#/profil/ganti-sandi?tersimpan"], ["21c-ganti-sandi-gagal", "Ganti kata sandi gagal", "#/profil/ganti-sandi?gagal"],
    ["22-sertifikat", "Sertifikat selesai (Gaya A)", "#/sertifikat?demo=lulus"],
    ["23-dasbor-guru", "Dasbor Guru (Gaya A)", "#/guru?demo=kelas"]
  ];
  /* Halaman tinjauan hanya untuk mode demo. Di situs sungguhan (mode server) alamatnya 404. */
  LK.rute("/layar", function () {
    if (LK.server) return null;
    return {
      shell: "polos", judul: "Daftar layar prototype",
      html: '<main id="utama" class="indeks tumpuk" tabindex="-1">' + K.logo("#/landing") + "<h1>Daftar layar prototype</h1>" +
        '<p class="redup lebar-baca">Semua ' + DAFTAR.length + " layar desain LogikaKu tahap 1. Nama di kiri sama dengan nama PNG dan frame Figma. Layar yang terkunci untuk Dimas dibuka dengan tanda <code>paksa</code>.</p>" +
        '<div class="deret-tombol">' + K.tombol({ label: "Pakai data Dimas lagi", varian: "secondary", aksi: "reset" }) + K.tombol({ label: "Mulai dari Landing", href: "#/landing" }) + "</div>" +
        '<ol class="daftar-layar">' + DAFTAR.map(function (d) { return '<li><a href="' + d[2] + '"><span class="mono">' + d[0] + "</span><span>" + esc(d[1]) + "</span></a></li>"; }).join("") + "</ol></main>",
      pasang: function (el) {
        var reset = el.querySelector('[data-aksi="reset"]');
        reset.addEventListener("click", function () { LK.masukSebagaiDimas(); LK.umumkan("Data contoh Dimas dipulihkan."); });
      }
    };
  });
  /* Beranda pengguna baru dan beranda naik untuk ditinjau langsung. */
  LK.rute("/layar/baru", function () { if (LK.server) return null; LK.daftarBaru("Dimas", "dimas@gmail.com"); return { alih: "#/beranda" }; });
  LK.rute("/layar/naik", function () {
    if (LK.server) return null;
    LK.masukSebagaiDimas();
    LK.catatKuis(4, 8, 10);
    return { alih: "#/beranda?naik=5" };
  });

  /* ---------- 22 Sertifikat selesai (Gaya A: Panel Rangkaian Cerah) ---------- */
  var BULAN_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  function tanggalIndonesia(d) { return d.getDate() + " " + BULAN_ID[d.getMonth()] + " " + d.getFullYear(); }
  function kodeSertifikat(nama, email) {
    var teks = (email || nama || "logikaku").toLowerCase(), h = 0;
    for (var i = 0; i < teks.length; i++) h = (h * 31 + teks.charCodeAt(i)) % 997;
    return "LK-" + new Date().getFullYear() + "-10LED-" + String(h + 1).padStart(3, "0");
  }
  function gambarSertifikatPng(info) {
    var c = document.createElement("canvas");
    c.width = 1600; c.height = 1130;
    var g = c.getContext("2d");
    function kotakBulat(x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r); g.closePath();
    }
    /* Latar breadboard cerah */
    g.fillStyle = "#F3F6F4"; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "rgba(31,79,209,0.14)";
    for (var px = 20; px < c.width; px += 30) {
      for (var py = 20; py < c.height; py += 30) { g.beginPath(); g.arc(px, py, 1.8, 0, Math.PI * 2); g.fill(); }
    }
    /* Kartu sertifikat putih berbingkai biru */
    kotakBulat(64, 64, 1472, 1002, 36);
    g.fillStyle = "#FFFFFF"; g.fill();
    g.lineWidth = 4; g.strokeStyle = "#1F4FD1"; g.stroke();
    /* Logo Sirkuit L + nama LogikaKu */
    kotakBulat(144, 132, 58, 58, 14); g.fillStyle = "#14213D"; g.fill();
    g.strokeStyle = "#FFC233"; g.lineWidth = 7.5; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(164, 146); g.lineTo(164, 173); g.lineTo(176, 173); g.stroke();
    g.fillStyle = "rgba(255,194,51,0.28)"; g.beginPath(); g.arc(185, 173, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#FFC233"; g.beginPath(); g.arc(185, 173, 6.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#14213D"; g.font = "800 34px 'Bricolage Grotesque', system-ui, sans-serif";
    g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("LogikaKu", 218, 161);
    /* Badge kanan atas */
    kotakBulat(1126, 140, 330, 42, 21); g.fillStyle = "#E3EAFB"; g.fill();
    g.fillStyle = "#1F4FD1"; g.font = "700 18px 'JetBrains Mono', monospace";
    g.textAlign = "center"; g.fillText("SMK KELAS X · TKJ & RPL", 1291, 162);
    /* Kabel biru + 10 LED kuning menyala */
    var lx0 = 180, lx1 = 1420, ly = 266;
    g.strokeStyle = "#1F4FD1"; g.lineWidth = 7; g.lineCap = "round";
    g.beginPath(); g.moveTo(lx0, ly); g.lineTo(lx1, ly); g.stroke();
    for (var n = 0; n < 10; n++) {
      var lx = lx0 + ((lx1 - lx0) / 9) * n;
      g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(lx, ly, 33, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#FFF4D1"; g.beginPath(); g.arc(lx, ly, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#FFC233"; g.beginPath(); g.arc(lx, ly, 24, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#14213D"; g.font = "700 19px 'JetBrains Mono', monospace";
      g.textAlign = "center"; g.fillText(String(n + 1), lx, ly + 1);
    }
    /* Judul & Nama siswa */
    g.fillStyle = "#1F4FD1"; g.font = "700 20px 'JetBrains Mono', monospace";
    g.fillText("SERTIFIKAT PENYELESAIAN · LOGIKA & ALGORITMA", 800, 370);
    g.fillStyle = "#14213D"; g.font = "800 76px 'Bricolage Grotesque', system-ui, sans-serif";
    g.fillText(info.nama, 800, 456, 1260);
    var lebarGaris = Math.min(Math.max(g.measureText(info.nama).width + 64, 340), 960);
    g.fillStyle = "#FFC233"; g.fillRect(800 - lebarGaris / 2, 506, lebarGaris, 6);
    /* Deskripsi */
    g.fillStyle = "#4A5A66"; g.font = "400 27px 'Atkinson Hyperlegible', system-ui, sans-serif";
    g.fillText("Telah menyalakan seluruh 10 LED modul Logika dan Algoritma, meliputi Proposisi,", 800, 566);
    g.fillText("Operator Logika, Tabel Kebenaran, De Morgan, Flowchart, Pseudocode, Percabangan, dan Perulangan.", 800, 606);
    /* 3 kotak statistik */
    var stats = [
      ["10 / 10", "Modul Lulus"],
      [info.rata + "%", "Rata-rata Kuis Terbaik"],
      ["10 Lencana", "Semua LED Menyala"]
    ];
    stats.forEach(function (st, idx) {
      var bx = 340 + idx * 320, by = 674, bw = 280, bh = 114;
      kotakBulat(bx, by, bw, bh, 20); g.fillStyle = "#F7F9F8"; g.fill();
      g.lineWidth = 2; g.strokeStyle = "#CAD5CF"; g.stroke();
      g.fillStyle = "#14213D"; g.font = "800 34px 'Bricolage Grotesque', system-ui, sans-serif";
      g.fillText(st[0], bx + bw / 2, by + 44);
      g.fillStyle = "#4A5A66"; g.font = "400 18px 'Atkinson Hyperlegible', system-ui, sans-serif";
      g.fillText(st[1], bx + bw / 2, by + 84);
    });
    /* Garis bawah & kaki sertifikat */
    g.strokeStyle = "#E1E7E3"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(144, 868); g.lineTo(1456, 868); g.stroke();
    g.textAlign = "left"; g.fillStyle = "#4A5A66"; g.font = "400 20px 'Atkinson Hyperlegible', system-ui, sans-serif";
    g.fillText("Diterbitkan: " + info.tanggal, 144, 922);
    g.fillStyle = "#14213D"; g.font = "700 19px 'JetBrains Mono', monospace";
    g.fillText("ID: " + info.kode, 144, 962);
    g.strokeStyle = "#14213D"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(1160, 916); g.lineTo(1456, 916); g.stroke();
    g.textAlign = "right"; g.fillStyle = "#14213D"; g.font = "700 24px 'Bricolage Grotesque', system-ui, sans-serif";
    g.fillText("LogikaKu", 1456, 952);
    g.fillStyle = "#4A5A66"; g.font = "400 18px 'Atkinson Hyperlegible', system-ui, sans-serif";
    g.fillText("Media Belajar Logika & Algoritma", 1456, 984);
    return c.toDataURL("image/png");
  }

  LK.rute("/sertifikat", function (ctx) {
    var r = LK.ringkasan(), total = LK.data.modul.length;
    /* Pratinjau ?demo=lulus hanya ada tanpa server. Akun sungguhan harus benar-benar lulus 10 modul. */
    var demo = !LK.server && ctx.q.demo === "lulus";
    var selesaiSemua = r.selesai >= total;
    var tb = { judul: "Sertifikat Selesai", kembali: "#/rekap" };
    if (!selesaiSemua && !demo) {
      var sekarang = LK.modulSekarang() || 1;
      return {
        judul: "Sertifikat belum terbuka", aktif: "rekap", topbar: tb,
        html: '<div class="sertifikat-halaman"><div class="p-panel keadaan r-kosong">' +
          '<div class="led-padam" aria-hidden="true"><span class="kabel-pendek"></span><span class="led mati">10</span><span class="kabel-pendek"></span></div>' +
          '<h1>Sertifikat terbuka setelah 10 LED menyala</h1>' +
          '<p class="redup">Saat ini ' + r.selesai + " dari " + total + " modul sudah lulus. Selesaikan modul yang tersisa untuk mendapatkan sertifikatmu.</p>" +
          '<div class="p-kotak" style="width:100%;max-width:420px">' + K.progresBar((r.selesai / total) * 100, r.selesai + " dari " + total + " modul", "Progres menuju sertifikat") + "</div>" +
          '<div class="deret-tombol">' + K.tombol({ label: "Lanjut ke Modul " + sekarang, href: LK.tautanLanjut(sekarang) }) +
          K.tombol({ label: "Lihat Rekap", varian: "secondary", href: "#/rekap" }) + "</div></div></div>"
      };
    }
    /* Pratinjau memakai siswa contoh, bukan nama pengguna, supaya tidak bisa dipakai sebagai bukti lulus. */
    var info = selesaiSemua
      ? { nama: LK.sesi.nama, rata: r.rata === null ? 100 : r.rata, kode: kodeSertifikat(LK.sesi.nama, LK.sesi.email) }
      : { nama: LK.data.siswa.nama, rata: 91, kode: "CONTOH" };
    info.tanggal = tanggalIndonesia(new Date());
    var leds = LK.data.modul.map(function (m) {
      return '<span class="sertifikat-led" aria-hidden="true">' + m.no + "</span>";
    }).join("");
    var html = '<div class="sertifikat-halaman">' +
      '<div class="sertifikat-aksi">' +
      '<div><p class="caption">Sertifikat Selesai</p><h1 class="judul-display">Semua 10 LED Menyala!</h1></div>' +
      '<div class="deret-tombol">' +
      K.tombol({ label: "Unduh PNG", varian: "accent", ikon: "award", aksi: "unduh-png" }) +
      K.tombol({ label: "Cetak / Simpan PDF", varian: "secondary", aksi: "cetak-pdf" }) +
      "</div></div>" +
      '<article class="sertifikat-kertas" aria-label="Sertifikat Penyelesaian LogikaKu untuk ' + esc(info.nama) + '">' +
      '<div class="sk-atas"><span class="sk-merek">' + K.tanda() + '<span>LogikaKu</span></span><span class="sk-badge">SMK KELAS X · TKJ &amp; RPL</span></div>' +
      '<div class="sk-rangkaian" role="img" aria-label="10 LED modul menyala semua terhubung kabel biru">' + leds + "</div>" +
      '<div class="sk-tengah">' +
      '<p class="sk-eyebrow">Sertifikat Penyelesaian · Logika &amp; Algoritma</p>' +
      '<h2 class="sk-nama">' + esc(info.nama) + "</h2>" +
      '<p class="sk-desk">Telah menyalakan seluruh 10 LED modul Logika dan Algoritma, meliputi Proposisi, Operator Logika, Tabel Kebenaran, Hukum De Morgan, Flowchart, Pseudocode, Percabangan, dan Perulangan.</p>' +
      '<div class="sk-stats">' +
      '<div class="sk-stat"><strong>10 / 10</strong><span>Modul Lulus</span></div>' +
      '<div class="sk-stat"><strong>' + info.rata + '%</strong><span>Rata-rata Kuis Terbaik</span></div>' +
      '<div class="sk-stat"><strong>10 Lencana</strong><span>Semua LED Menyala</span></div>' +
      "</div></div>" +
      '<div class="sk-bawah">' +
      '<div class="sk-meta">Diterbitkan: <strong>' + esc(info.tanggal) + '</strong><br>ID Sertifikat: <span class="mono">' + esc(info.kode) + "</span></div>" +
      '<div class="sk-ttd"><span class="sk-garis" aria-hidden="true"></span><strong>LogikaKu</strong><span>Media Belajar Logika &amp; Algoritma</span></div>' +
      "</div></article></div>";
    return {
      judul: "Sertifikat Selesai", aktif: "rekap", topbar: tb, html: html,
      pasang: function (el) {
        el.querySelector('[data-aksi="unduh-png"]').addEventListener("click", function () {
          var url = gambarSertifikatPng(info);
          var a = document.createElement("a");
          var slug = info.nama.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "siswa";
          a.href = url; a.download = "Sertifikat-LogikaKu-" + slug + ".png";
          document.body.appendChild(a); a.click(); a.remove();
          LK.umumkan("Sertifikat PNG mulai diunduh.");
        });
        el.querySelector('[data-aksi="cetak-pdf"]').addEventListener("click", function () { window.print(); });
      }
    };
  });

  /* Alamat hash yang tidak dikenal: rangkaian "404" dengan kabel putus. */
  LK.layar.tidakAda = function () {
    var ke = LK.sesi ? "#/beranda" : "#/landing";
    return {
      shell: "polos", judul: "Halaman tidak ditemukan",
      html: '<main id="utama" class="hal-404" tabindex="-1"><div class="p-panel kartu-404">' + K.logo(ke) +
        '<div class="putus-404" aria-hidden="true"><span class="led nyala">4</span><span class="kabel-404 hidup"></span><span class="led mati">0</span>' +
        '<span class="celah-404"><i></i><b></b><i></i></span><span class="led mati">4</span></div>' +
        '<h1>Halaman tidak ditemukan</h1><p class="redup">Kabelnya putus di sini. Alamat yang kamu buka tidak ada di LogikaKu, mungkin salah ketik atau sudah dipindah.</p>' +
        '<div class="deret-tombol">' + K.tombol({ label: LK.sesi ? "Ke Beranda" : "Ke halaman awal", href: ke }) + K.tombol({ label: "Kembali", varian: "secondary", aksi: "kembali" }) + "</div></div></main>",
      pasang: function (el) {
        el.querySelector('[data-aksi="kembali"]').addEventListener("click", function () { if (history.length > 1) history.back(); else LK.buka(ke); });
      }
    };
  };
})();
