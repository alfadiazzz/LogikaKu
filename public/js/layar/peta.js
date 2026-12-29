/* Peta belajar di Beranda: sepuluh modul sebagai perangkat yang tersambung satu kabel.
 * Bab 1 adalah jaringan (TKJ): port LAN, switch, router, rak, server. Bab 2 adalah jendela editor
 * berisi layar-layar program (RPL). Paket data mengalir di kabel sampai modul yang sedang dipelajari.
 * Perangkat adalah tab: panah berpindah modul dan ringkasannya tampil di panel sebelahnya (di HP
 * menempel di bawah layar).
 * Tiap papan punya dua tata letak, lebar dan sempit. CSS (container query) yang memilih salah satunya. */
(function () {
  var K = LK.k, I = LK.ikon, esc = LK.esc;

  /* Kabel lurus dengan belokan 45 derajat dari titik a ke b.
   * "h" berangkat dan tiba mendatar, "v" tegak, "hv" berangkat mendatar lalu tiba tegak. */
  function siku(a, b, arah) {
    var x = b[0] - a[0], y = b[1] - a[1], sx = Math.sign(x), sy = Math.sign(y), m = arah === "hv" ? 18 : arah === "h" ? Math.abs(y) : Math.abs(x);
    var miring = "l" + sx * m + " " + sy * m;
    return "M" + a.join(" ") + (arah === "hv" ? "H" + (b[0] - sx * m) : arah === "h" ? "h" + (x - sx * m) / 2 : "v" + (y - sy * m) / 2) + miring + (arah === "h" ? "H" + b[0] : "V" + b[1]);
  }
  /* awal: kabel dari luar papan ke Modul 1. rute[i]: arah siku, atau path utuh, dari modul i + 1 ke berikutnya. */
  function susun(w, h, pos, awal, rute, dekor) {
    return { w: w, h: h, pos: pos, awal: awal, seg: rute.map(function (r, i) { return r[0] === "M" ? r : siku(pos[i], pos[i + 1], r); }), dekor: dekor };
  }
  /* Bab 1: jangkauan sinyal router dan klien kecil di sekitarnya. */
  function sinyal(x, y, jari, klien) {
    return jari.map(function (r) { return '<circle class="sinyal" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }).join("") +
      klien.map(function (k) { return '<circle class="klien" cx="' + k[0] + '" cy="' + k[1] + '" r="4"/>'; }).join("");
  }
  /* Bab 2: jendela editor dengan nomor baris dan pseudocode samar. */
  function editor(x, y, w, h, baris, jarak, judul) {
    var d = '<rect class="jendela" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="16"/>' +
      '<path class="bilah" d="M' + x + " " + (y + 32) + "v-16a16 16 0 0 1 16-16h" + (w - 32) + 'a16 16 0 0 1 16 16v16z"/>' +
      [0, 1, 2].map(function (i) { return '<circle class="titik-' + i + '" cx="' + (x + 18 + i * 15) + '" cy="' + (y + 16) + '" r="4.5"/>'; }).join("") +
      '<text x="' + (x + judul) + '" y="' + (y + 21) + '">Bab 2: Algoritma</text>';
    baris.forEach(function (b, i) {
      d += '<text class="kode" x="' + (x + 12) + '" y="' + (y + 54 + i * jarak) + '">' + (i + 1) + '</text><text class="kode" xml:space="preserve" x="' + (x + 34) + '" y="' + (y + 54 + i * jarak) + '">' + b + "</text>";
    });
    return d;
  }
  var KODE = ["MULAI", "  BACA nilai", "  JIKA nilai &gt;= 70 MAKA", "    TULIS &quot;Lulus&quot;", "  SELAIN ITU", "    TULIS &quot;Coba lagi&quot;", "  AKHIR JIKA", "  UNTUK i = 1 SAMPAI 10", "    TULIS i", "  AKHIR UNTUK", "SELESAI"];
  var LEBAR = susun(700, 452, [[78, 112], [206, 144], [334, 112], [462, 144], [590, 112], [108, 322], [234, 350], [360, 322], [486, 350], [612, 322]],
    "M-10 112H78", ["h", "h", "h", "h", "M590 112H646l18 18V198l-18 18H38l-18 18V304l18 18H108", "h", "h", "h", "h"],
    sinyal(334, 106, [70, 112, 156], [[264, 106], [247, 178], [418, 32], [446, 106], [212, 8], [421, 176]]) + '<text x="26" y="36">Bab 1: Logika</text>' +
    editor(40, 232, 646, 208, KODE.slice(0, 8), 20, 66));
  var SEMPIT = susun(326, 664, [[62, 90], [188, 72], [264, 158], [152, 192], [74, 262], [104, 406], [248, 390], [248, 518], [138, 488], [62, 594]],
    "M-10 90H62", ["h", "hv", "h", "hv", "M74 262V376L104 406", "h", "v", "h", "hv"],
    sinyal(264, 152, [62, 100, 140], [[204, 168], [164, 152], [300, 244], [214, 278], [252, 14]]) + '<text x="14" y="28">Bab 1: Logika</text>' +
    editor(8, 334, 310, 322, KODE, 25, 82));

  /* Gambar tiap perangkat, kotak 72 x 72. Kelas b = badan, g = garis, t = isian, layar = bagian gelap,
   * k = isi layar, lampu = lampu indikator. Warnanya dari status modul. */
  var BADAN = {
    /* Port LAN: lampu tautan menyala atau padam, seperti benar atau salah. */
    1: '<rect class="b" x="12" y="12" width="48" height="48" rx="8"/><path class="layar" d="M20 52V32h7v-6h18v6h7v20z"/><path class="k tipis" d="M27 52v-8M31.5 52v-8M36 52v-8M40.5 52v-8M45 52v-8"/><circle class="lampu" cx="20" cy="20" r="3.5"/><circle class="lampu" cx="52" cy="20" r="3.5"/>',
    /* Switch: banyak masukan digabung. */
    2: '<rect class="b" x="4" y="22" width="64" height="30" rx="6"/><path class="layar" d="M10 36h11v10H10zM24 36h11v10H24zM38 36h11v10H38zM52 36h11v10H52z"/><circle class="lampu" cx="15.5" cy="29" r="2.5"/><circle class="lampu" cx="29.5" cy="29" r="2.5"/><circle class="lampu" cx="43.5" cy="29" r="2.5"/><circle class="lampu" cx="57.5" cy="29" r="2.5"/>',
    /* Router: kalau tujuannya ini, maka lewat sini. */
    3: '<path class="kaki" d="M18 38V16M54 38V16"/><path class="g pancar" d="M29 23a10 10 0 0 1 14 0"/><path class="g pancar" d="M24 16a17 17 0 0 1 24 0"/><rect class="b" x="6" y="36" width="60" height="22" rx="8"/><circle class="lampu" cx="17" cy="47" r="3"/><circle class="lampu" cx="27" cy="47" r="3"/><path class="g" d="M39 47h15M49 42l5 5-5 5"/>',
    /* Rak: baris dan kolom, seperti tabel. */
    4: '<rect class="b" x="12" y="6" width="48" height="60" rx="6"/><path class="layar" d="M18 13h36v13H18zM18 30h36v13H18zM18 47h36v13H18z"/>' + [19.5, 36.5, 53.5].map(function (y) { return [25, 32.5, 40, 47.5].map(function (x) { return '<circle class="lampu" cx="' + x + '" cy="' + y + '" r="2.5"/>'; }).join(""); }).join(""),
    /* Dua server kembar yang saling menyalin. */
    5: '<rect class="b" x="6" y="12" width="24" height="48" rx="5"/><rect class="b" x="42" y="12" width="24" height="48" rx="5"/><path class="g" d="M12 21h12M12 28h12M48 21h12M48 28h12"/><circle class="lampu" cx="18" cy="50" r="3.5"/><circle class="lampu" cx="54" cy="50" r="3.5"/><rect class="celah" x="28" y="26" width="16" height="20"/><path class="salin" d="M31 33h9M37 30l3 3-3 3M41 42h-9M35 39l-3 3 3 3"/>',
    /* Monitor: tampilan dipecah menjadi blok. */
    6: '<path class="kaki" d="M36 54v10M24 65h24"/><rect class="b" x="5" y="10" width="62" height="45" rx="7"/><rect class="layar" x="11" y="16" width="50" height="33" rx="3"/><g class="kf"><rect class="potong" x="15" y="20" width="19" height="11" rx="2"/><rect class="potong" x="38" y="20" width="19" height="11" rx="2"/><rect class="potong" x="15" y="34" width="19" height="11" rx="2"/><rect class="potong" x="38" y="34" width="19" height="11" rx="2"/></g>',
    /* Jendela berisi flowchart. */
    7: '<rect class="b" x="6" y="8" width="60" height="56" rx="8"/><path class="layar" d="M11 20h50v36a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z"/><path class="t" d="M13 12.5h4v3h-4zM20 12.5h4v3h-4z"/><path class="k tipis" d="M36 30v4M27 41h-7v8M45 41h7v8"/><g class="kf"><rect x="28" y="23" width="16" height="7" rx="3.5"/><path class="simpang" d="M36 34l9 7-9 7-9-7z"/><rect x="14" y="49" width="12" height="7" rx="1.5"/><rect x="46" y="49" width="12" height="7" rx="1.5"/></g>',
    /* Laptop dengan kode. */
    8: '<rect class="b" x="10" y="12" width="52" height="38" rx="6"/><rect class="layar" x="15" y="17" width="42" height="28" rx="2"/><path class="b" d="M3 52h66l-4 8a3 3 0 0 1-3 2H10a3 3 0 0 1-3-2z"/><path class="k" d="M20 23h12M24 30h17M24 37h7"/><path class="k kursor" d="M36 37h5"/>',
    /* Jendela berisi cabang, seperti cabang di Git. */
    9: '<rect class="b" x="6" y="8" width="60" height="56" rx="8"/><path class="layar" d="M11 20h50v36a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z"/><path class="t" d="M13 12.5h4v3h-4zM20 12.5h4v3h-4z"/><path class="k" d="M19 40h8c9 0 7-10 16-10h8"/><path class="k redam" d="M27 40c9 0 7 11 16 11h8"/><g class="kf"><circle cx="19" cy="40" r="4"/><circle class="ujung" cx="52" cy="30" r="4"/><circle class="ujung" cx="52" cy="51" r="4"/></g>',
    /* HP yang mengulang. */
    10: '<rect class="b" x="17" y="3" width="38" height="66" rx="8"/><rect class="layar" x="22" y="11" width="28" height="48" rx="2"/><path class="g" d="M33 64h6"/><g class="putar"><circle class="poros" cx="36" cy="35" r="13"/><path class="k" d="M45 31a10 10 0 0 0-18-1M27 39a10 10 0 0 0 18 1M46 24.5v6.5h-6.5M26 45.5V39h6.5"/></g>'
  };

  function status(n) { return LK.lulus(n) ? "selesai" : LK.terbuka(n) ? "sekarang" : "terkunci"; }
  function persen(a, b) { return (a / b * 100).toFixed(2) + "%"; }

  function kabel(d, hidup, n) {
    return '<path class="kabel" d="' + d + '"/><path class="arus' + (hidup ? " hidup" : "") + '"' + (n ? ' data-seg="' + n + '"' : "") + ' pathLength="1" d="' + d + '"/>';
  }
  function papan(t, kelas) {
    return '<svg class="peta-svg ' + kelas + '" viewBox="0 0 ' + t.w + " " + t.h + '" aria-hidden="true" focusable="false">' + t.dekor +
      t.seg.map(function (d, i) { return kabel(d, LK.lulus(i + 1), i + 1); }).reverse().join("") + kabel(t.awal, true) + "</svg>";
  }

  function perangkat(n, dipilih) {
    var m = LK.modul(n), s = status(n), p = LEBAR.pos[n - 1], q = SEMPIT.pos[n - 1];
    var ket = s === "selesai" ? "selesai" : s === "sekarang" ? "sedang dipelajari, " + LK.langkahModul(n) + " dari 3 langkah" : "terkunci";
    return '<button type="button" role="tab" id="peta-' + n + '" data-peta="' + n + '" aria-controls="peta-rinci" aria-selected="' + dipilih + '" tabindex="' + (dipilih ? 0 : -1) + '" class="simpul ' + s + (m.bab === 2 ? " di-editor" : "") + '"' +
      ' style="--x:' + persen(p[0], LEBAR.w) + ";--y:" + persen(p[1], LEBAR.h) + ";--xs:" + persen(q[0], SEMPIT.w) + ";--ys:" + persen(q[1], SEMPIT.h) + '"' +
      ' aria-label="Modul ' + n + ": " + esc(m.judul) + ", " + ket + '"><span class="badan"><svg viewBox="0 0 72 72" aria-hidden="true">' + BADAN[n] + "</svg></span>" +
      '<span class="nama">' + (s === "selesai" ? I("check") : "") + "<b>" + n + "</b> " + esc(m.pendek) + "</span></button>";
  }

  function rincian(n) {
    var m = LK.modul(n), s = status(n), l = LK.langkahModul(n), nama = ["Materi", "Latihan", "Kuis"], kini = LK.modulSekarang();
    var h = '<p class="caption">' + (s === "selesai" ? "Sudah lulus" : s === "terkunci" ? "Belum tersambung" : LK.penggunaBaru() ? "Mulai belajar" : "Sedang dipelajari") + "</p>" +
      "<h3>Modul " + n + ": " + esc(m.judul) + '</h3><p class="redup">' + esc(m.desk) + "</p>";
    if (s === "terkunci") {
      return h + '<p class="peta-kunci">' + I("lock", "ikon-sm") + "<span>Arus sampai ke sini setelah kamu lulus Modul " + (n - 1) + ".</span></p>" +
        '<div class="peta-aksi"><button type="button" class="tombol tombol-secondary" data-ke="' + kini + '">Lihat Modul ' + kini + "</button></div>";
    }
    h += '<ol class="peta-langkah" aria-label="Langkah Modul ' + n + '">' + nama.map(function (x, i) {
      return '<li class="' + (i < l ? "sudah" : "") + '"><i aria-hidden="true"></i>' + x + '<span class="sr-only">' + (i < l ? ", selesai" : ", belum") + "</span></li>";
    }).join("") + "</ol>";
    if (s === "selesai") {
      return h + '<div class="peta-aksi">' + K.tombol({ varian: "secondary", label: "Ulangi materi", href: "#/modul/" + n + "/materi" }) +
        (kini ? "" : K.tombol({ label: "Lihat sertifikat", href: "#/sertifikat" })) + "</div>";
    }
    return h + '<div class="peta-aksi">' + K.tombol({ label: l ? "Lanjutkan ke " + nama[l].toLowerCase() : "Mulai Modul " + n, href: LK.tautanLanjut(n), kelas: "tombol-lanjut" }) + "</div>";
  }

  K.peta = function () {
    var pilih = LK.modulSekarang() || 10, h = "";
    for (var n = 1; n <= 10; n++) h += perangkat(n, n === pilih);
    return '<div class="peta-luar"><div class="peta"><div class="peta-papan"><div class="peta-bidang" role="tablist" aria-label="Peta belajar">' +
      papan(LEBAR, "lebar") + papan(SEMPIT, "sempit") + h + "</div></div>" +
      '<div class="peta-rinci" id="peta-rinci" data-modul="' + pilih + '" role="tabpanel" aria-labelledby="peta-' + pilih + '">' + rincian(pilih) + "</div></div></div>";
  };

  /* Pasang perilaku peta. naik = nomor modul yang baru terbuka: arus merambat ke sana dulu. */
  K.pasangPeta = function (akar, naik) {
    var B = akar.querySelector(".peta-bidang"), R = akar.querySelector(".peta-rinci"), percik = [];
    if (!B) return;
    var simpul = function (n) { return B.querySelector('[data-peta="' + n + '"]'); };

    function pilih(n, fokus) {
      B.querySelectorAll(".simpul").forEach(function (t) {
        var on = t === simpul(n);
        t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
      });
      R.innerHTML = rincian(n); R.setAttribute("aria-labelledby", "peta-" + n); R.setAttribute("data-modul", n);
      if (fokus) simpul(n).focus();
      if (LK.kurangiGerak() || !R.animate) return;
      R.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 180 });
      simpul(n).querySelector(".badan").animate([{ transform: "none" }, { transform: "scale(.86) rotate(-3deg)", offset: 0.25 }, { transform: "scale(1.12) rotate(2deg)", offset: 0.55 },
        { transform: "scale(.98)", offset: 0.8 }, { transform: "none" }], { duration: 480, easing: "ease-out" });
    }
    B.addEventListener("click", function (e) { var t = e.target.closest(".simpul"); if (t) pilih(+t.dataset.peta); });
    B.addEventListener("keydown", function (e) {
      var t = e.target.closest(".simpul"), n = t ? +t.dataset.peta : 0, k = e.key;
      var ke = k === "ArrowRight" || k === "ArrowDown" ? n % 10 + 1 : k === "ArrowLeft" || k === "ArrowUp" ? (n + 8) % 10 + 1 : k === "Home" ? 1 : k === "End" ? 10 : 0;
      if (n && ke) { e.preventDefault(); pilih(ke, true); }
    });
    R.addEventListener("click", function (e) { var t = e.target.closest("[data-ke]"); if (t) pilih(+t.dataset.ke, true); });

    if (LK.kurangiGerak() || !B.animate) return;

    /* Paket data adalah elemen HTML yang hanya digeser dengan transform, jadi dikerjakan GPU
     * dan papan SVG-nya tidak digambar ulang. Titiknya diambil dari kabel yang sedang tampil. */
    function svgTampil() { return B.querySelector(getComputedStyle(B.querySelector(".lebar")).display === "none" ? ".sempit" : ".lebar"); }
    function lintasan(daftar) {
      var svg = svgTampil(), k = B.clientWidth / svg.viewBox.baseVal.width, titik = [], total = 0;
      daftar.forEach(function (p) {
        var L = p.getTotalLength(), n = Math.max(2, Math.ceil(L / 8));
        for (var i = titik.length ? 1 : 0; i <= n; i++) { var q = p.getPointAtLength(L * i / n); titik.push([q.x * k, q.y * k, total + L * i / n]); }
        total += L;
      });
      return { panjang: total, bingkai: titik.map(function (t) { return { transform: "translate(" + t[0].toFixed(1) + "px," + t[1].toFixed(1) + "px)", offset: Math.min(1, t[2] / total) }; }) };
    }
    function buatPercik(j, opsi, kelas) {
      var e = document.createElement("span");
      e.className = "percik " + kelas; e.setAttribute("aria-hidden", "true");
      B.insertBefore(e, simpul(1));
      var x = { el: e, gerak: e.animate(j.bingkai, opsi) };
      percik.push(x);
      return x;
    }
    function padamkan() { percik.forEach(function (x) { x.gerak.cancel(); x.el.remove(); }); percik = []; }

    var tampak = true, merambat = false, lebar = B.clientWidth;
    function mengalir() {
      padamkan();
      var hidup = [].slice.call(svgTampil().querySelectorAll(".arus.hidup")).reverse();
      var j = lintasan(hidup), lama = Math.max(1600, j.panjang / 0.13), n = Math.min(4, Math.max(1, Math.round(j.panjang / 330)));
      for (var i = 0; i < n; i++) for (var ekor = 0; ekor < 3; ekor++) buatPercik(j, { duration: lama, iterations: Infinity, delay: -lama * i / n + ekor * 95, fill: "backwards" }, "ekor-" + ekor);
      jeda();
    }
    function jeda() { percik.forEach(function (x) { if (tampak) x.gerak.play(); else x.gerak.pause(); }); }

    function merambatKe(n) {
      var baru = simpul(n), kabelBaru = svgTampil().querySelector('[data-seg="' + (n - 1) + '"]'), j = lintasan([kabelBaru]);
      var o = { duration: Math.min(1500, Math.max(800, j.panjang * 5)), delay: 900, easing: "cubic-bezier(.45,0,.3,1)", fill: "both" };
      merambat = true;
      baru.classList.add("menunggu"); simpul(n - 1).classList.add("baru-lulus");
      kabelBaru.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], o);
      buatPercik(j, o, "besar").gerak.onfinish = function () {
        padamkan();
        baru.classList.remove("menunggu"); baru.classList.add("tersambar");
        setTimeout(function () { merambat = false; if (B.isConnected) mengalir(); }, 500);
      };
      /* Di HP peta ada di bawah sapaan: gulir supaya arusnya terlihat di atas panel ringkasan.
       * Ditunda karena app.js menggulir ke atas setelah layar dipasang. */
      setTimeout(function () {
        if (!B.isConnected) return;
        var a = simpul(n - 1).getBoundingClientRect(), b = baru.getBoundingClientRect(), atas = Math.min(a.top, b.top);
        var batas = window.innerHeight - (getComputedStyle(R).position === "sticky" ? R.offsetHeight + 24 : 0);
        if (Math.max(a.bottom, b.bottom) + 24 > batas) window.scrollBy({ top: atas - 96, behavior: "smooth" });
      }, 250);
    }

    if (naik > 1 && naik <= 10 && status(naik) === "sekarang") merambatKe(naik); else mengalir();

    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        if (!B.isConnected) { ro.disconnect(); return; }
        if (Math.abs(B.clientWidth - lebar) < 1 || merambat) return;
        lebar = B.clientWidth; mengalir();
      });
      ro.observe(B);
    }
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (isi) {
        if (!B.isConnected) { io.disconnect(); return; }
        tampak = isi[isi.length - 1].isIntersecting;
        B.classList.toggle("diam", !tampak);
        if (!merambat) jeda();
      });
      io.observe(B);
    }
  };
})();
