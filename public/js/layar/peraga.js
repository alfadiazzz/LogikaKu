/* Peraga bergerak di layar Materi, gaya "Jalur arus" seperti simulator. Isi dan hitungannya di js/peraga.js.
 * Tidak menyimpan apa pun dan tidak memengaruhi progres atau nilai. */
(function () {
  var I = LK.ikon, esc = LK.esc, K = LK.k, A = LK.isiPeraga, h = A.huruf;
  var JEDA_GERBANG = 380, JEDA_BARIS = 3200, TEMPUH = 800, SINGGAH = 1700;

  var JUDUL = {
    and: ["Coba sendiri: gerbang AND", "Geser saklar p dan q. Kapan arus sampai ke lampu?"],
    or: ["Coba sendiri: gerbang OR", "Geser saklar p dan q. Kapan lampunya mati?"],
    not: ["Coba sendiri: gerbang NOT", "Geser saklar p dan lihat nilainya dibalik."],
    "de-morgan": ["Coba sendiri: dua rangkaian kembar", "Satu pasang saklar mengatur kedua rangkaian. Adakah baris yang membuat lampunya berbeda?"],
    luas: ["Coba sendiri: ikuti alurnya", "Ubah panjang dan lebar, lalu putar atau jalankan selangkah demi selangkah."],
    genap: ["Coba sendiri: jalan mana yang diambil?", "Ubah n, lalu lihat titik arus memilih Ya atau Tidak."]
  };

  LK.peraga = function (id) {
    if (!JUDUL[id]) return "";
    return '<section class="peraga" data-peraga="' + id + '" aria-labelledby="prg-judul"><div><h2 id="prg-judul">' + esc(JUDUL[id][0]) + '</h2><p class="redup">' + esc(JUDUL[id][1]) + "</p></div>" +
      (A.ALUR[id] ? htmlAlur(A.ALUR[id]) : (id === "de-morgan" ? K.segmen("hukum", "Pilih hukum De Morgan", [{ nilai: "and", label: "¬(p ∧ q)" }, { nilai: "or", label: "¬(p ∨ q)" }], "and", "mono prg-hukum") : "") + '<div class="prg-isi"></div>') + "</section>";
  };
  LK.pasangPeraga = function (akar) {
    var w = akar.querySelector("[data-peraga]"); if (!w) return;
    var id = w.getAttribute("data-peraga");
    if (A.ALUR[id]) { pasangAlur(w, A.ALUR[id]); return; }
    var isi = w.querySelector(".prg-isi"), lepas;
    function pakai(nama) { if (lepas) lepas(); lepas = pasangRangkaian(isi, A.RANGKAIAN[nama]); }
    pakai(id === "de-morgan" ? "de-morgan-and" : id);
    K.pasangSegmen(w, "hukum", function (v) { pakai("de-morgan-" + v); });
  };

  function tb(aksi, ikon, label, varian, kelas) { return K.tombol({ label: label, ikon: ikon, varian: varian, kelas: kelas, attr: ' data-prg="' + aksi + '"' }); }
  function setelMain(b, jalan, label) { b.innerHTML = I(jalan ? "pause" : "play") + "<span>" + (jalan ? "Jeda" : label) + "</span>"; }

  /* ---------- Rangkaian (Modul 2 dan 5) ---------- */
  var LEBAR_GERBANG = 56;
  function kabel(a, b) {
    var x1 = a.x + (a.jenis === "masuk" ? 17 : LEBAR_GERBANG / 2), x2 = b.x - (b.jenis === "lampu" ? 18 : LEBAR_GERBANG / 2), y2 = b.y;
    if (b.dari.length === 2) y2 += b.dari[0] === a.id ? -12 : 12;
    if (a.y === y2) return "M" + x1 + " " + a.y + "H" + x2;
    var xt = (x1 + x2) / 2, q = 7, s = y2 > a.y ? 1 : -1;
    return "M" + x1 + " " + a.y + "H" + (xt - q) + "Q" + xt + " " + a.y + " " + xt + " " + (a.y + s * q) + "V" + (y2 - s * q) + "Q" + xt + " " + y2 + " " + (xt + q) + " " + y2 + "H" + x2;
  }
  function svgRangkaian(papan) {
    var o = {}, garis = "", bentuk = "";
    papan.simpul.forEach(function (s) { o[s.id] = s; });
    papan.simpul.forEach(function (s) {
      s.dari.forEach(function (d) {
        var j = kabel(o[d], s);
        garis += '<g class="prg-kabel" data-dari="' + d + '"><path d="' + j + '"/><path class="hidup" pathLength="1" d="' + j + '"/><path class="arus" d="' + j + '"/></g>';
      });
      if (s.jenis === "masuk") bentuk += '<g class="prg-titik" data-id="' + s.id + '" data-geser="' + s.id + '"><text class="prg-nama" x="' + (s.x - 28) + '" y="' + (s.y + 5) + '">' + s.id + '</text><circle cx="' + s.x + '" cy="' + s.y + '" r="17"/><text x="' + s.x + '" y="' + (s.y + 5) + '"></text></g>';
      else if (s.jenis === "lampu") bentuk += '<g class="prg-titik prg-lampu" data-id="lampu"><circle class="pijar" cx="' + s.x + '" cy="' + s.y + '" r="23"/><circle cx="' + s.x + '" cy="' + s.y + '" r="17"/><text x="' + s.x + '" y="' + (s.y + 5) + '"></text></g>';
      else {
        bentuk += '<g class="prg-gerbang" data-id="' + s.id + '"><rect x="' + (s.x - LEBAR_GERBANG / 2) + '" y="' + (s.y - 22) + '" width="' + LEBAR_GERBANG + '" height="44" rx="10"/><text x="' + s.x + '" y="' + (s.y + 5) + '">' + s.jenis + '</text>' +
          '<text class="prg-antara" x="' + (s.x + LEBAR_GERBANG / 2 + 9) + '" y="' + (s.y - 9) + '"></text></g>';
      }
    });
    return '<svg class="prg-svg" viewBox="0 0 320 ' + papan.tinggi + '" role="img" aria-label="' + esc(papan.alt) + '">' + garis + bentuk + "</svg>";
  }

  function pasangRangkaian(w, R) {
    var m = Object.assign({}, R.awal), semua = A.baris(R), dicoba = {}, giliran = 0, jalan = false, jamTahap = null, jamBaris = null;
    w.innerHTML = '<div class="prg-saklar">' + R.masuk.map(function (x) { return K.saklar("prg-" + x, x, m[x]); }).join("") + "</div>" +
      '<div class="prg-papan' + (R.papan.length > 1 ? " dua" : "") + '">' + R.papan.map(function (p) {
        return '<figure class="prg-rangkaian"><figcaption class="mono">' + esc(p.ekspresi) + ' = <b data-hasil></b></figcaption>' + svgRangkaian(p) + "</figure>";
      }).join("") + "</div>" +
      '<p class="prg-ket" aria-live="polite"></p>' +
      '<div class="prg-kendali">' + tb("main", "play", "Putar semua nilai", "primary") + "</div>" +
      '<table class="prg-tabel"><caption></caption><thead><tr>' + R.masuk.concat(R.papan.map(function (p) { return p.ekspresi; })).map(function (t) { return '<th scope="col">' + esc(t) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      semua.map(function (b) { return "<tr>" + R.masuk.map(function (x) { return "<td>" + h(b[x]) + "</td>"; }).join("") + R.papan.map(function () { return "<td data-sel></td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
    var ket = w.querySelector(".prg-ket"), papan = w.querySelectorAll(".prg-rangkaian"), tbl = w.querySelector('[data-prg="main"]');

    function indeks() { return semua.map(function (b) { return R.masuk.every(function (x) { return b[x] === m[x]; }); }).indexOf(true); }
    function tuntas() { return Object.keys(dicoba).length === semua.length; }
    /* Arus merambat satu gerbang tiap tahap. Yang belum terlewati tetap memakai nilai lamanya. */
    function warnai(tahap) {
      var akhir = 0;
      R.papan.forEach(function (p, i) {
        var n = A.hitung(p, m), f = papan[i];
        p.simpul.forEach(function (s) {
          akhir = Math.max(akhir, n.tingkat[s.id]);
          if (n.tingkat[s.id] > tahap) return;
          var v = n.nilai[s.id], g = f.querySelector('[data-id="' + s.id + '"]');
          g.classList.toggle("nyala", v); g.lastElementChild.textContent = h(v);
          f.querySelectorAll('[data-dari="' + s.id + '"]').forEach(function (k) { k.classList.toggle("nyala", v); });
          if (s.jenis === "lampu") f.querySelector("[data-hasil]").textContent = h(v);
        });
      });
      return tahap >= akhir;
    }
    function catat() {
      var k = indeks(); dicoba[k] = 1;
      w.querySelectorAll("tbody tr").forEach(function (tr, i) {
        tr.classList.toggle("aktif", i === k);
        if (i === k) tr.setAttribute("aria-current", "true"); else tr.removeAttribute("aria-current");
        tr.querySelectorAll("[data-sel]").forEach(function (td, j) {
          var v = dicoba[i] ? A.hitung(R.papan[j], semua[i]).nilai.lampu : null;
          td.className = v ? "t" : "";
          td.innerHTML = v === null ? '<span aria-hidden="true">?</span><span class="sr-only">belum dicoba</span>' : "<b>" + h(v) + "</b>";
        });
      });
      w.querySelector("caption").textContent = "Baris yang sudah dicoba: " + Object.keys(dicoba).length + " dari " + semua.length;
      ket.textContent = R.masuk.map(function (x) { return x + " = " + h(m[x]); }).join(", ") + ". " + R.ket(m) + (tuntas() ? " " + R.tuntas : "");
    }
    function atur(baru, langsung) {
      m = Object.assign({}, baru);
      R.masuk.forEach(function (x) {
        var b = w.querySelector("#prg-" + x); b.setAttribute("aria-checked", String(m[x])); b.querySelector(".saklar-huruf").textContent = h(m[x]);
      });
      clearTimeout(jamTahap); w.classList.remove("beku", "mengalir");
      if (langsung || LK.kurangiGerak()) warnai(99);
      else {
        void w.offsetWidth; w.classList.add("mengalir");
        (function maju(t) { if (!warnai(t)) jamTahap = setTimeout(function () { maju(t + 1); }, JEDA_GERBANG); })(0);
      }
      catat();
    }
    function berhenti(beku) {
      clearTimeout(jamBaris); jalan = false; setelMain(tbl, false, "Putar semua nilai"); ket.setAttribute("aria-live", "polite");
      if (beku) { clearTimeout(jamTahap); warnai(99); w.classList.add("beku"); }
    }
    function putar() {
      if (!w.isConnected) return;
      if (giliran === semua.length) { giliran = 0; berhenti(); LK.umumkan(R.tuntas); return; }
      atur(semua[giliran++]);
      jamBaris = setTimeout(putar, JEDA_BARIS);
    }
    function main() {
      if (jalan) { berhenti(true); LK.umumkan("Dijeda. " + ket.textContent); return; }
      ket.setAttribute("aria-live", "off");
      if (LK.kurangiGerak()) {
        semua.forEach(function (b, i) { dicoba[i] = 1; }); giliran = 0;
        atur(semua[semua.length - 1]); berhenti(); LK.umumkan(R.tuntas); return;
      }
      jalan = true; setelMain(tbl, true); putar();
    }
    function klik(e) {
      if (e.target.closest('[data-prg="main"]')) { main(); return; }
      var s = e.target.closest(".saklar"), g = e.target.closest("[data-geser]"), x = s ? s.id.slice(4) : g ? g.getAttribute("data-geser") : null;
      if (!x) return;
      if (jalan) berhenti();
      giliran = 0;
      var baru = Object.assign({}, m); baru[x] = !m[x]; atur(baru);
    }
    w.addEventListener("click", klik);
    atur(m, true);
    return function () { clearTimeout(jamTahap); clearTimeout(jamBaris); w.removeEventListener("click", klik); w.classList.remove("beku", "mengalir"); };
  }

  /* ---------- Flowchart (Modul 7) ---------- */
  function svgAlur(D) {
    var garis = D.jalur.map(function (j, i) {
      var u = j.d.match(/([\d.]+)$/)[1], t = D.simpul.filter(function (s) { return s.id === j.ke; })[0];
      return '<g class="prg-jalur" data-jalur="' + i + '"><path d="' + j.d + '"/><path class="panah" d="M' + (t.x - 5) + " " + (u - 7) + "L" + t.x + " " + (u - 1) + "L" + (t.x + 5) + " " + (u - 7) + '"/><path class="hidup" pathLength="1" d="' + j.d + '"/>' +
        (j.label ? '<text x="' + j.lx + '" y="' + j.ly + '" style="text-anchor:' + j.rata + '">' + j.label + "</text>" : "") + "</g>";
    }).join("");
    var bentuk = D.simpul.map(function (s) {
      var a = s.x - s.l / 2, z = s.x + s.l / 2, b = s.y - s.t / 2, c = s.y + s.t / 2, g;
      if (s.bentuk === "io") g = '<polygon points="' + (a + 14) + "," + b + " " + z + "," + b + " " + (z - 14) + "," + c + " " + a + "," + c + '"/>';
      else if (s.bentuk === "keputusan") g = '<polygon points="' + s.x + "," + b + " " + z + "," + s.y + " " + s.x + "," + c + " " + a + "," + s.y + '"/>';
      else g = '<rect x="' + a + '" y="' + b + '" width="' + s.l + '" height="' + s.t + '" rx="' + (s.bentuk === "terminal" ? s.t / 2 : 6) + '"/>';
      var label = [].concat(s.label);
      return '<g class="prg-simbol ' + s.bentuk + '" data-id="' + s.id + '">' + g + label.map(function (t, i) { return '<text x="' + s.x + '" y="' + (s.y + 5 + (i - (label.length - 1) / 2) * 17) + '">' + esc(t) + "</text>"; }).join("") + "</g>";
    }).join("");
    return '<svg class="prg-svg prg-flow" viewBox="0 0 320 ' + D.tinggi + '" role="img" aria-label="' + esc(D.alt) + '">' + garis + bentuk + '<g class="prg-bola" visibility="hidden"><circle r="13"/><circle r="7"/></g></svg>';
  }
  function htmlAlur(D) {
    return '<div class="prg-masukan">' + D.masuk.map(function (x) {
      return '<label for="prg-' + x.id + '"><span class="mono">' + x.id + '</span><input type="text" inputmode="' + (D.min < 0 ? "text" : "numeric") + '" autocomplete="off" maxlength="7" class="mono" id="prg-' + x.id + '" value="' + x.awal + '" aria-describedby="prg-ket"></label>';
    }).join("") + "</div>" + svgAlur(D) +
      '<p class="prg-ket" id="prg-ket" aria-live="polite"></p>' +
      '<div class="prg-kendali">' + tb("ulang", "rotate-ccw", "Ulang", "secondary", "prg-ikon") + tb("mundur", "chevron-left", "Mundur", "secondary", "prg-ikon") + tb("maju", "chevron-right", "Langkah", "secondary", "prg-maju") + tb("main", "play", "Putar", "primary") + "</div>" +
      '<div class="prg-layar"><span class="label">Tampil di layar</span><output class="blok-kode" aria-live="off"></output></div>';
  }

  function pasangAlur(w, D) {
    var ket = w.querySelector(".prg-ket"), bola = w.querySelector(".prg-bola"), keluar = w.querySelector("output");
    /* k = simbol terakhir yang dicapai, f = bagian garis menuju simbol berikutnya yang sudah ditempuh. */
    var langkah = null, k = -1, f = 0, singgah = 0, mode = null, raf = 0, lalu = 0;
    function tombol(a) { return w.querySelector('[data-prg="' + a + '"]'); }
    function noJalur(i) { for (var j = 0; j < D.jalur.length; j++) if (D.jalur[j].dari === langkah[i].s && D.jalur[j].ke === langkah[i + 1].s) return j; return -1; }

    function gambarArus() {
      var isi = {};
      for (var i = 0; i < k; i++) isi[noJalur(i)] = 1;
      if (f) isi[noJalur(k)] = f;
      w.querySelectorAll(".prg-jalur").forEach(function (g, j) {
        var p = g.querySelector(".hidup"); p.style.strokeDashoffset = 1 - (isi[j] || 0); p.style.opacity = isi[j] ? 1 : 0;
        g.classList.toggle("lewat", isi[j] === 1);
      });
      if (!f) { bola.setAttribute("visibility", "hidden"); return; }
      var garis = w.querySelector('[data-jalur="' + noJalur(k) + '"] path'), t = garis.getPointAtLength(garis.getTotalLength() * f);
      bola.setAttribute("transform", "translate(" + t.x + " " + t.y + ")"); bola.setAttribute("visibility", "visible");
    }
    function gambar(pesan) {
      var pernah = {}, akhir = !!langkah && k === langkah.length - 1, tampil = "";
      for (var i = 0; i <= k; i++) { pernah[langkah[i].s] = 1; if (langkah[i].keluar) tampil = langkah[i].keluar; }
      w.querySelectorAll(".prg-simbol").forEach(function (g) {
        var id = g.getAttribute("data-id");
        g.classList.toggle("aktif", k >= 0 && !f && langkah[k].s === id); g.classList.toggle("lewat", !!pernah[id]);
      });
      keluar.innerHTML = tampil ? esc(tampil) : '<span class="prg-kosong">(belum ada)</span>';
      var teks = pesan || (k < 0 ? "Tekan Putar untuk melihat arusnya berjalan, atau Langkah untuk maju satu simbol." : langkah[k].ket);
      if (ket.textContent !== teks) ket.textContent = teks;
      ket.classList.toggle("galat", !!pesan);
      tombol("ulang").setAttribute("aria-disabled", String(k < 0)); tombol("mundur").setAttribute("aria-disabled", String(k < 0)); tombol("maju").setAttribute("aria-disabled", String(akhir));
      setelMain(tombol("main"), mode === "main", "Putar");
      gambarArus();
    }
    function berhenti() { cancelAnimationFrame(raf); mode = null; ket.setAttribute("aria-live", "polite"); }
    function siapkan() {
      if (langkah) return true;
      var v = {}, salah = null;
      D.masuk.forEach(function (x) {
        var el = w.querySelector("#prg-" + x.id); v[x.id] = A.bulat(el.value, D.min);
        if (v[x.id] === null) { el.setAttribute("aria-invalid", "true"); salah = salah || el; }
      });
      if (salah) { gambar("Isi " + salah.id.slice(4) + " dengan " + D.syarat + ", paling banyak 6 angka."); salah.focus(); return false; }
      langkah = D.jalan(v); return true;
    }
    function tiba() {
      k++; f = 0; singgah = SINGGAH;
      var akhir = k === langkah.length - 1, diputar = mode === "main";
      if (mode === "satu" || akhir) berhenti();
      gambar();
      if (akhir && diputar) LK.umumkan((keluar.textContent ? "Tampil di layar: " + keluar.textContent + ". " : "") + ket.textContent);
    }
    function detak(t) {
      if (!w.isConnected || !mode) return;
      var dt = Math.min(50, t - (lalu || t)); lalu = t;
      if (singgah > 0) singgah -= dt;
      else {
        if (!f) { f = 0.001; gambar(); }
        f += dt / TEMPUH;
        if (f >= 1) tiba(); else gambarArus();
      }
      if (mode) raf = requestAnimationFrame(detak);
    }
    function mulai(cara) {
      if (!siapkan()) return;
      cancelAnimationFrame(raf); mode = cara; lalu = 0;
      if (cara === "main") ket.setAttribute("aria-live", "off");
      if (LK.kurangiGerak()) {
        if (cara === "main") { k = langkah.length - 2; }
        tiba(); return;
      }
      if (k < 0) { tiba(); if (!mode) return; }
      else if (cara === "satu") singgah = 0;
      gambar(); raf = requestAnimationFrame(detak);
    }
    function aksi(a) {
      if (a === "main") {
        if (mode === "main") { berhenti(); gambar(); LK.umumkan("Dijeda. " + ket.textContent); return; }
        if (langkah && k === langkah.length - 1) { k = -1; f = 0; }
        mulai("main"); return;
      }
      if (a === "maju") {
        /* Ditekan lagi saat titik masih berjalan: langsung sampai. */
        if (mode === "satu" && f) { tiba(); return; }
        if (langkah && k === langkah.length - 1) return;
        mulai("satu"); return;
      }
      berhenti(); singgah = 0;
      if (a === "ulang") { k = -1; f = 0; } else if (f) f = 0; else if (k >= 0) k--;
      gambar();
    }

    w.addEventListener("click", function (e) { var b = e.target.closest("[data-prg]"); if (b && b.getAttribute("aria-disabled") !== "true") aksi(b.getAttribute("data-prg")); });
    w.addEventListener("input", function (e) { e.target.removeAttribute("aria-invalid"); berhenti(); langkah = null; k = -1; f = 0; singgah = 0; gambar(); });
    w.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest("input")) { if (e.key === "Enter") { e.preventDefault(); if (mode !== "main") aksi("main"); } return; }
      if (e.key === "ArrowRight") { e.preventDefault(); aksi("maju"); } else if (e.key === "ArrowLeft") { e.preventDefault(); aksi("mundur"); }
    });
    gambar();
  }
})();
