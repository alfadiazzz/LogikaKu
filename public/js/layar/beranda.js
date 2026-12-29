/* Layar 01 Beranda, 01b Beranda naik, 01c Beranda pengguna baru, 10c offline, 10d memuat. */
(function () {
  var I = LK.ikon, esc = LK.esc, K = LK.k;

  function bannerOffline() {
    return '<div class="banner" role="status">' + I("wifi-off") + "<p>Kamu sedang offline. Materi yang sudah dibuka tetap bisa dipelajari, dan progresmu dikirim saat online lagi.</p></div>";
  }

  function kerangka() {
    var k = function (w, h, extra) { return '<div class="kerangka" style="width:' + w + ";height:" + h + "px;" + (extra || "") + '"></div>'; };
    return '<div class="tumpuk" aria-busy="true">' +
      '<h1 class="sr-only">Beranda</h1><p class="caption">Memuat rangkaianmu...</p>' +
      k("min(320px, 70%)", 40) + k("min(260px, 60%)", 20) + k("100%", 48) +
      k("100%", 440, "border-radius:26px") +
      k("200px", 28) + '<div class="grid-modul" aria-hidden="true">' + k("100%", 220, "border-radius:14px") + k("100%", 220, "border-radius:14px") + k("100%", 220, "border-radius:14px") + "</div></div>";
  }

  function ringkasan() {
    var r = LK.ringkasan();
    return '<section class="ringkasan ringkasan-samping" aria-label="Ringkasan">' +
      '<div class="kotak-angka"><strong>' + r.selesai + "/" + LK.data.modul.length + "</strong><span>Modul selesai</span></div>" +
      '<div class="kotak-angka"><strong>' + r.lencana + "</strong><span>Lencana</span></div>" +
      '<div class="kotak-angka"><strong>' + (r.rata === null ? "–" : r.rata) + '</strong><span>Rata-rata skor</span></div></section>';
  }

  /* Gerak Beranda: panel naik bergiliran, angka menghitung, kartu modul muncul saat digulir.
   * tenang = datang lewat transisi layar: semuanya sudah di tempat. Mati total dengan "Kurangi animasi". */
  function hitungAngka(strong, tunda) {
    var asli = strong.textContent, m = asli.match(/^(\d+)(.*)$/);
    if (!m) return;
    var akhir = parseInt(m[1], 10), sisa = m[2], durasi = 900, mulai = null;
    if (!akhir) return;
    /* Nilai asli tetap ada di teks (untuk pembaca layar); yang menghitung hanya salinan hiasan. */
    strong.innerHTML = '<span class="sr-only">' + LK.esc(asli) + '</span><span aria-hidden="true">0' + LK.esc(sisa) + "</span>";
    var tampil = strong.lastChild;
    setTimeout(function () {
      function langkah(t) {
        if (mulai === null) mulai = t;
        var k = Math.min(1, (t - mulai) / durasi), e = 1 - Math.pow(1 - k, 3);
        tampil.textContent = Math.round(akhir * e) + sisa;
        if (k < 1) requestAnimationFrame(langkah); else strong.textContent = asli;
      }
      requestAnimationFrame(langkah);
    }, tunda);
  }
  LK.hitungAngka = hitungAngka;

  function gerakBeranda(el, tenang) {
    var B = el.querySelector(".beranda");
    if (!B || LK.kurangiGerak()) return;
    B.classList.add("gerak-beranda");
    if (tenang) { B.classList.add("tenang"); return; }
    B.querySelectorAll(".p-panel").forEach(function (p, i) { p.style.setProperty("--i", i); });
    B.querySelectorAll(".b-ringkasan .kotak-angka").forEach(function (k, i) {
      k.style.setProperty("--i", i);
      hitungAngka(k.querySelector("strong"), 250 + i * 90);
    });

    var kartu = B.querySelectorAll(".b-modul .kartu-modul");
    if (!("IntersectionObserver" in window)) return;
    kartu.forEach(function (k) { k.classList.add("muncul"); });
    var urut = 0, jam = null;
    var io = new IntersectionObserver(function (isi) {
      isi.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.style.setProperty("--i", urut++);
        e.target.classList.add("tampak");
        clearTimeout(jam); jam = setTimeout(function () { urut = 0; }, 120);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    kartu.forEach(function (k) { io.observe(k); });
  }

  LK.rute("/beranda", function (ctx) {
    if (ctx.q.memuat) {
      setTimeout(function () { if (/memuat/.test(location.hash)) { LK.gantiHashDiam("#/beranda"); LK.muatUlang(); } }, 1600);
      return { judul: "Memuat", aktif: "beranda", topbar: { jenis: "beranda" }, html: kerangka() };
    }
    var baru = LK.penggunaBaru(), now = LK.modulSekarang(), naik = parseInt(ctx.q.naik, 10) || null;
    var offline = ctx.q.offline || (typeof navigator !== "undefined" && navigator.onLine === false);
    var sub = baru ? "Rangkaianmu masih padam. Selesaikan Modul 1 untuk menyalakan perangkat pertama."
      : naik ? "Modul " + (naik - 1) + " selesai! Arus sudah sampai Modul " + naik + "."
      : now ? "Arus belajarmu sudah sampai Modul " + now + "." : "Semua modul selesai. Rangkaianmu menyala penuh!";

    var daftar = "";
    LK.data.bab.forEach(function (b) {
      daftar += '<section class="tumpuk" aria-labelledby="bab-' + b.id + '"><h3 id="bab-' + b.id + '" class="judul-bab">' + esc(b.judul) + '</h3><div class="grid-modul">' +
        b.modul.map(K.kartuModul).join("") + "</div></section>";
    });

    /* Gaya panel: tiap kelompok elemen duduk di panel putih dengan kepala (ikon, judul, keterangan, aksi).
     * Elemen sama seperti sebelumnya. Urutan di HTML = urutan di HP dan urutan pembaca layar. */
    var r = LK.ringkasan(), total = LK.data.modul.length;
    var kepala = K.kepalaPanel;
    var html = (offline ? bannerOffline() : "") +
      '<div class="beranda">' +
      '<div class="p-panel b-atas">' +
      '<div class="b-sapaan sapaan"><h1 class="judul-sapaan">Halo, ' + esc(LK.sesi.nama) + '!</h1><p class="teks-lg redup">' + esc(sub) + "</p></div>" +
      '<div class="b-ringkasan">' + ringkasan() + '<p class="b-rekap">' + K.tautan("#/rekap", "Lihat rekap skor", "bar-chart") + "</p></div></div>" +
      '<section class="p-panel b-rangkaian" aria-labelledby="judul-rangkaian">' +
      kepala("lightbulb", "judul-rangkaian", "Peta belajar", "Ketuk perangkat untuk melihat isi modulnya") +
      '<div class="p-isi">' + K.peta() + "</div></section>" +
      '<section class="p-panel b-modul" aria-labelledby="judul-semua">' +
      kepala("book-open", "judul-semua", "Semua Modul", r.selesai + " dari " + total + " modul selesai, dalam " + LK.data.bab.length + " bab") +
      '<div class="p-isi tumpuk">' + daftar + "</div></section>" +
      "</div>";

    return {
      judul: "Beranda", aktif: "beranda", topbar: { jenis: "beranda" }, html: html,
      pasang: function (el, tenang) {
        if (naik) LK.gantiHashDiam("#/beranda");
        gerakBeranda(el, tenang);
        K.pasangPeta(el, naik);
      }
    };
  });
})();
