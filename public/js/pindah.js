/* Perpindahan antarlayar dengan View Transitions. Gayanya di css/gerak.css, bagian "Pindah layar".
 *
 * Sidebar dan top bar diam. Isi halaman (gambar "root") bergeser, dan kartu modul di Beranda membesar
 * menjadi kepala modul (di HP: menjadi seluruh isi halaman, karena di sana kepalanya hanya deretan langkah).
 * Browser tanpa dukungan, mode "Kurangi animasi", dan layar tanpa sidebar berpindah seperti biasa. */
window.LK = window.LK || {};
(function () {
  var r = document.documentElement;
  var berjalan = null, nomor = 0, bernama = [], klikTerakhir = null, tertahan = false, gerakBrowser = false;

  /* ---------- Arah ----------
   * Hasil: "buka" (Beranda ke modul), "tutup" (modul ke Beranda), "maju", "mundur",
   * "biasa" (memudar), atau null kalau layarnya sama dan tidak perlu animasi. */
  var URUTAN = { materi: 1, latihan: 2, simulator: 3, kuis: 4, hasil: 5, ulang: 6 };
  function urai(t) {
    var m = /^\/modul\/(\d+)\/(\w+)$/.exec(t.jalur);
    return m ? { n: +m[1], langkah: URUTAN[m[2]] || 0, bagian: m[2] === "materi" ? parseInt(t.q.bagian, 10) || 1 : 0 } : null;
  }
  LK.arahPindah = function (dari, ke) {
    var a = urai(dari), b = urai(ke);
    if (a && b) {
      var d = b.n - a.n || b.langkah - a.langkah || b.bagian - a.bagian;
      return d ? (d > 0 ? "maju" : "mundur") : null;
    }
    if (dari.jalur === ke.jalur) return null;
    if (b && dari.jalur === "/beranda") return "buka";
    if (a && ke.jalur === "/beranda") return "tutup";
    if (ke.jalur.indexOf(dari.jalur + "/") === 0) return "maju";
    if (dari.jalur.indexOf(ke.jalur + "/") === 0) return "mundur";
    return "biasa";
  };

  /* ---------- Elemen yang menyambung ---------- */
  function namai(el) { if (el) { el.style.viewTransitionName = "lk-modul"; bernama.push(el); } }
  function lepasNama() { bernama.forEach(function (el) { el.style.viewTransitionName = ""; }); bernama = []; }
  function terlihat(el) {
    if (!el) return false;
    var k = el.getBoundingClientRect(), bar = document.querySelector(".topbar"), atas = bar ? bar.getBoundingClientRect().bottom : 0;
    return k.height > 0 && k.bottom > atas + 8 && k.top < window.innerHeight - 8;
  }
  function kartu(akar, n) {
    var semua = Array.prototype.filter.call(akar.querySelectorAll('[data-modul="' + n + '"]'), terlihat);
    return semua.filter(function (el) { return klikTerakhir && el.contains(klikTerakhir); })[0] || semua[0] || null;
  }
  function kepala(akar, arah) {
    var hp = window.innerWidth < 1024 && (arah === "buka" || arah === "tutup");
    var el = akar.querySelector(hp ? ".hal-modul" : ".mod-kepala");
    return terlihat(el) ? el : null;
  }

  /* ---------- Sidebar: posisi gulir tetap, penanda menu meluncur ---------- */
  function catatSidebar(akar) {
    var s = akar.querySelector(".sidebar"), a = s && s.querySelector('[aria-current="page"]');
    return s ? { gulir: s.scrollTop, aktif: a && a.offsetHeight ? { y: a.offsetTop, t: a.offsetHeight } : null } : null;
  }
  function pulihkanSidebar(akar, lama, halus) {
    var s = akar.querySelector(".sidebar"), a = s && s.querySelector('[aria-current="page"]');
    if (!s || !lama) return;
    s.scrollTop = lama.gulir;
    if (!a || !a.offsetHeight) return;
    var y = a.offsetTop, t = a.offsetHeight;
    if (y < s.scrollTop) s.scrollTop = y - 12;
    else if (y + t > s.scrollTop + s.clientHeight) s.scrollTop = y + t - s.clientHeight + 12;
    if (!halus || !lama.aktif || lama.aktif.y === y) return;
    var gaya = getComputedStyle(r);
    a.animate([{ transform: "translateY(" + (lama.aktif.y - y) + "px) scaleY(" + lama.aktif.t / t + ")" }, { transform: "none" }],
      { duration: parseFloat(gaya.getPropertyValue("--dur-slow")) || 400, easing: gaya.getPropertyValue("--ease-out").trim() || "ease-out", pseudoElement: "::before" });
  }

  /* ---------- Pindah ----------
   * gambar(halus) mengganti isi #akar. halus = perpindahannya beranimasi, jadi panel layar tujuan
   * langsung di tempat dan tidak masuk bergiliran lagi. */
  LK.pindah = function (akar, dari, ke, bersidebar, gambar) {
    var arah = dari && bersidebar && akar.querySelector(".app") ? LK.arahPindah(dari, ke) : null;
    var ini = ++nomor, dariBrowser = gerakBrowser;
    gerakBrowser = false;
    lepasNama();
    if (!arah || dariBrowser || !document.startViewTransition || LK.kurangiGerak()) {
      if (berjalan) berjalan.skipTransition();
      var diam = catatSidebar(akar);
      gambar(false);
      pulihkanSidebar(akar, diam, false);
      return;
    }

    var n = (urai(arah === "tutup" ? dari : ke) || {}).n;
    if (arah === "buka") namai(kartu(akar, n));
    else if (urai(dari)) namai(kepala(akar, arah));
    r.setAttribute("data-pindah", arah);

    var vt = document.startViewTransition(function () {
      /* Layar lain sudah diminta sebelum yang ini sempat digambar. */
      if (ini !== nomor) return;
      var lama = catatSidebar(akar), adaLama = bernama.length > 0;
      lepasNama();
      gambar(true);
      pulihkanSidebar(akar, lama, true);
      if (adaLama && urai(ke)) namai(kepala(akar, arah));
      else if (adaLama && arah === "tutup") namai(kartu(akar, n));
      /* Tidak ada pasangannya di layar: kartu atau kepala tidak menyambung, jadi cukup bergeser. */
      if (!bernama.length && (arah === "buka" || arah === "tutup")) r.setAttribute("data-pindah", arah === "buka" ? "maju" : "mundur");
    });
    berjalan = vt;
    vt.ready.catch(function () { /* dilewati: layar tetap berganti tanpa animasi */ });
    function selesai() {
      if (berjalan !== vt) return;
      berjalan = null;
      lepasNama();
      r.removeAttribute("data-pindah");
    }
    vt.finished.then(selesai, selesai);
  };

  /* ---------- Ketukan selama animasi ----------
   * Selama transisi, browser mengarahkan ketukan ke <html>, bukan ke tombol di bawahnya. Ketukan
   * menghentikan animasi, lalu kliknya diteruskan ke elemen di titik itu. */
  document.addEventListener("pointerdown", function () {
    tertahan = !!berjalan;
    if (berjalan) berjalan.skipTransition();
  }, true);
  document.addEventListener("click", function (e) {
    klikTerakhir = e.target;
    if (!tertahan || !e.isTrusted) return;
    tertahan = false;
    if (e.target !== r) return;
    var el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || el === r || el.closest(":disabled")) return;
    var isian = el.closest("input, select, textarea");
    if (isian) isian.focus();
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, clientX: e.clientX, clientY: e.clientY }));
  }, true);

  /* Geser-untuk-kembali di Safari sudah punya animasi sendiri. */
  window.addEventListener("popstate", function (e) { gerakBrowser = !!e.hasUAVisualTransition; });
})();
