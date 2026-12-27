/* Penerjemah pseudocode untuk simulator Modul 8 sampai 10. Tidak menyentuh halaman dan tidak memakai eval:
 * teks dipotong jadi token, disusun jadi pohon perintah, lalu dijalankan sambil direkam per langkah.
 * Simulator hanya memutar rekaman itu, jadi langkah mundur tidak perlu menghitung ulang.
 * Pesan untuk siswa memakai `tanda` di sekitar potongan kode. */
window.LK = window.LK || {};
(function () {
  var BATAS = { langkah: 1000, baris: 60, variabel: 20, teks: 200, angka: 1e12, dalam: 5 };
  var KATA = ["BACA", "TULIS", "JIKA", "MAKA", "SELAIN", "ITU", "SELESAI", "UNTUK", "SAMPAI", "SELAMA", "LAKUKAN", "AND", "OR", "NOT", "mod"];
  var AWAL = ["BACA", "TULIS", "JIKA", "SELAIN", "SELESAI", "UNTUK", "SELAMA"];
  var BANDING = ["=", "≠", "<", ">", "≤", "≥"];
  var GANTI = { "<-": "←", "<=": "≤", ">=": "≥", "<>": "≠", "!=": "≠", "*": "×", "/": "÷", "-": "−", ":": "÷" };

  function Galat(baris, pesan, perbaikan) { this.baris = baris; this.pesan = pesan; this.perbaikan = perbaikan || null; }
  function gagal(baris, pesan, perbaikan) { throw new Galat(baris, pesan, perbaikan); }
  function kataKunci(w) {
    for (var i = 0; i < KATA.length; i++) if (KATA[i].toUpperCase() === w.toUpperCase()) return KATA[i];
    return null;
  }

  /* ---------- 1. Potong satu baris jadi token ---------- */
  var RE = /\s+|("[^"]*"|“[^”]*”)|(["“])|([0-9]+(?:[.,][0-9]+)?)|([A-Za-z_][A-Za-z0-9_]*)|(<-|<=|>=|<>|!=|[←=≠<>≤≥+\-−×÷*\/:()])|([\s\S])/g;
  function potong(teks, baris) {
    var t = [], m;
    RE.lastIndex = 0;
    while ((m = RE.exec(teks))) {
      var a = m.index, z = a + m[0].length;
      if (m[1]) t.push({ j: "teks", n: m[1].slice(1, -1), a: a, z: z });
      else if (m[2]) gagal(baris, 'Teks belum ditutup. Tambahkan " di akhir teks.');
      else if (m[3]) t.push({ j: "angka", n: parseFloat(m[3].replace(",", ".")), a: a, z: z });
      else if (m[4]) { var k = kataKunci(m[4]); t.push(k ? { j: "kunci", n: k, a: a, z: z } : { j: "nama", n: m[4], a: a, z: z }); }
      else if (m[5]) t.push({ j: "op", n: GANTI[m[5]] || m[5], a: a, z: z });
      else if (m[6]) gagal(baris, "Tanda `" + m[6] + "` tidak dikenal di pseudocode ini.");
    }
    return t;
  }

  /* Ganti simbol ketikan (<-, <=, *) dan rapikan huruf kata kunci. Isi teks dalam tanda kutip tidak disentuh. */
  function rapikan(teks) {
    return teks.replace(/\r/g, "").split("\n").map(function (b) {
      var t; try { t = potong(b, 0); } catch (e) { return b; }
      var h = "", p = 0;
      t.forEach(function (x) { h += b.slice(p, x.a) + (x.j === "kunci" || x.j === "op" ? x.n : x.j === "teks" ? '"' + x.n + '"' : b.slice(x.a, x.z)); p = x.z; });
      return h + b.slice(p);
    }).join("\n");
  }

  /* ---------- 2. Susun ekspresi ---------- */
  function sebut(x) { return x ? (x.j === "teks" ? '"' + x.n + '"' : tulis(x.n)) : ""; }
  function Ekspresi(token, baris, untuk) {
    var i = 0;
    if (!token.length) gagal(baris, untuk);
    function op(daftar) { return token[i] && token[i].j === "op" && daftar.indexOf(token[i].n) >= 0; }
    function kunci(n) { return token[i] && token[i].j === "kunci" && token[i].n === n; }
    function deret(anak, cocok) { return function () { var k = anak(); while (cocok()) { var o = token[i++].n; k = { j: "dua", o: o, k: k, r: anak() }; } return k; }; }
    function dasar() {
      var x = token[i++];
      if (!x) gagal(baris, "Hitungannya belum lengkap. Tambahkan angka atau variabel setelah `" + sebut(token[i - 2]) + "`.");
      if (x.j === "angka" || x.j === "teks") return { j: "nilai", n: x.n };
      if (x.j === "nama") return { j: "var", n: x.n };
      if (x.j === "op" && x.n === "−") return { j: "min", k: dasar() };
      if (x.j === "op" && x.n === "(") { var d = atau(); if (!op([")"])) gagal(baris, "Tanda kurung belum ditutup. Tambahkan `)`."); i++; return d; }
      if (x.j === "op" && x.n === ")") gagal(baris, "Ada tanda `)` tanpa pasangan `(`.");
      gagal(baris, x.j === "kunci" ? "`" + x.n + "` adalah kata kunci, jadi tidak bisa dipakai sebagai nilai di sini." : "Sebelum `" + sebut(x) + "` harus ada angka atau variabel.");
    }
    var kali = deret(dasar, function () { return op(["×", "÷"]) || kunci("mod"); });
    var tambah = deret(kali, function () { return op(["+", "−"]); });
    function banding() {
      var k = tambah();
      if (!op(BANDING)) return k;
      var o = token[i++].n, h = { j: "dua", o: o, k: k, r: tambah() };
      if (op(BANDING)) gagal(baris, "Bandingkan dua nilai saja, lalu sambung dengan AND. Contoh: `x > 1 AND x < 5`.");
      return h;
    }
    function bukan() { if (kunci("NOT")) { i++; return { j: "bukan", k: bukan() }; } return banding(); }
    var dan = deret(bukan, function () { return kunci("AND"); });
    var atau = deret(dan, function () { return kunci("OR"); });
    var pohon = atau();
    if (i < token.length) {
      var s = token[i];
      if (s.j === "op" && s.n === "←") gagal(baris, "Tanda ← hanya dipakai sekali, setelah nama variabel di awal baris. Untuk membandingkan, pakai =.");
      if (s.j === "op" && s.n === ")") gagal(baris, "Ada tanda `)` tanpa pasangan `(`.");
      gagal(baris, "`" + sebut(s) + "` tidak bisa langsung ditulis setelah `" + sebut(token[i - 1]) + "`. Mungkin ada tanda hitung atau tanda kutip yang tertinggal.");
    }
    return { pohon: pohon, token: token };
  }

  /* Jarak ketik (Damerau-Levenshtein sederhana), untuk menebak kata kunci yang salah ketik. */
  function jarak(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = i ? 0 : j; }
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }

  /* ---------- 3. Susun baris jadi pohon perintah ---------- */
  function bacaBaris(teks, b) {
    var t = potong(teks, b), x = t[0], inden = teks.match(/^\s*/)[0];
    function sisa(a, z) { return t.slice(a, z === undefined ? t.length : z); }
    function akhir(n) { var y = t[t.length - 1]; return y.j === "kunci" && y.n === n; }
    function cari(n) { for (var i = 1; i < t.length; i++) if (t[i].j === "kunci" && t[i].n === n) return i; return -1; }
    function syarat(dari, tutup, nama) {
      var p = cari(tutup);
      if (p < 0) gagal(b, "Tambahkan " + tutup + " di akhir baris " + nama + ".", { label: "Tambahkan " + tutup, teks: teks.replace(/\s+$/, "") + " " + tutup });
      if (!akhir(tutup)) gagal(b, "Tulis isi " + nama + " di baris baru setelah " + tutup + ".");
      return Ekspresi(sisa(dari, p), b, "Tulis syaratnya di antara " + nama + " dan " + tutup + ", misalnya `nilai ≥ 70`.");
    }
    function namaVar(y, contoh) {
      if (!y) gagal(b, "Tulis nama variabelnya, misalnya `" + contoh + "`.");
      if (y.j === "kunci") gagal(b, "`" + y.n + "` adalah kata kunci, jadi tidak bisa dipakai sebagai nama variabel.");
      if (y.j !== "nama") gagal(b, "`" + sebut(y) + "` bukan nama variabel. Nama variabel dimulai dengan huruf.");
      return y.n;
    }
    if (x.j === "kunci") {
      var y = t[1];
      if (x.n === "BACA") {
        var nm = namaVar(y, "BACA n");
        if (t.length > 2) gagal(b, "Satu BACA hanya untuk satu variabel. Tulis yang lain di baris baru.");
        return { j: "baca", nama: nm };
      }
      if (x.n === "TULIS") return { j: "tulis", e: Ekspresi(sisa(1), b, 'Tulis apa yang mau ditampilkan, misalnya `TULIS "Halo"`.') };
      if (x.n === "JIKA") return { j: "jika", e: syarat(1, "MAKA", "JIKA") };
      if (x.n === "SELAMA") return { j: "selama", e: syarat(1, "LAKUKAN", "SELAMA") };
      if (x.n === "SELAIN") {
        if (y && y.j === "kunci" && y.n === "JIKA") return { j: "selainjika", e: syarat(2, "MAKA", "SELAIN JIKA") };
        if (y && y.j === "kunci" && y.n === "ITU") { if (t.length > 2) gagal(b, "Tulis isi SELAIN ITU di baris baru."); return { j: "selainitu" }; }
        gagal(b, "Setelah SELAIN harus ada JIKA atau ITU.");
      }
      if (x.n === "SELESAI") {
        if (y && t.length === 2 && y.j === "kunci" && ["JIKA", "UNTUK", "SELAMA"].indexOf(y.n) >= 0) return { j: "selesai", blok: y.n };
        gagal(b, "Tulis apa yang selesai: SELESAI JIKA, SELESAI UNTUK, atau SELESAI SELAMA.");
      }
      if (x.n === "UNTUK") {
        var v = namaVar(y, "UNTUK i ← 1 SAMPAI 5"), p = cari("SAMPAI"), z = t[2];
        if (!z || z.j !== "op" || z.n !== "←") {
          gagal(b, "Setelah `" + v + "` tulis ← dan nilai awalnya, misalnya `UNTUK " + v + " ← 1 SAMPAI 5`.",
            z && z.n === "=" ? { label: "Ganti = jadi ←", teks: teks.slice(0, z.a) + "←" + teks.slice(z.z) } : null);
        }
        if (p < 0) gagal(b, "Tambahkan SAMPAI dan nilai akhirnya, misalnya `UNTUK " + v + " ← 1 SAMPAI 5`.");
        if (akhir("LAKUKAN")) gagal(b, "UNTUK tidak memakai LAKUKAN.", { label: "Hapus LAKUKAN", teks: teks.slice(0, t[t.length - 1].a).replace(/\s+$/, "") });
        return { j: "untuk", nama: v, dari: Ekspresi(sisa(3, p), b, "Tulis nilai awalnya setelah ←."), ke: Ekspresi(sisa(p + 1), b, "Tulis nilai akhirnya setelah SAMPAI.") };
      }
      gagal(b, "Baris tidak bisa dimulai dengan `" + x.n + "`.");
    }
    if (x.j === "nama") {
      var s = t[1];
      if (s && s.j === "op" && s.n === "←") return { j: "isi", nama: x.n, e: Ekspresi(sisa(2), b, "Tulis nilai yang mau disimpan setelah ←.") };
      if (s && s.j === "op" && s.n === "=") {
        gagal(b, "Untuk mengisi variabel, pakai ←. Tanda = hanya untuk membandingkan, misalnya di dalam JIKA.",
          { label: "Ganti = jadi ←", teks: teks.slice(0, s.a) + "←" + teks.slice(s.z) });
      }
      var dekat = AWAL.filter(function (k) { return jarak(x.n.toUpperCase(), k) <= (k.length > 4 ? 2 : 1); })[0];
      if (dekat) gagal(b, "`" + x.n + "` tidak dikenal. Maksudnya " + dekat + "?", { label: "Ganti jadi " + dekat, teks: inden + dekat + teks.slice(x.z) });
      gagal(b, s ? "`" + x.n + "` tidak dikenal. Baris dimulai dengan perintah seperti BACA atau TULIS, atau `" + x.n + " ← …` untuk mengisi variabel."
        : "`" + x.n + "` belum melakukan apa-apa. Isi dengan `" + x.n + " ← …` atau tampilkan dengan `TULIS " + x.n + "`.");
    }
    gagal(b, "Baris harus dimulai dengan perintah, misalnya BACA atau TULIS, atau dengan nama variabel.");
  }

  /* Hasilnya selalu punya pohon, juga saat ada galat, supaya kabel di layar tetap bisa digambar ketika siswa mengetik.
   * baris[i] = { d: kedalaman, j: jenis } dan ruas = potongan kabel antar baris. Nomor baris dihitung dari 0. */
  function susun(teks) {
    var asli = teks.replace(/\r/g, "").split("\n"), galat = [], baris = [], ruas = {}, tumpuk = [], masukan = [], variabel = [], tertukar = false;
    var akar = { isi: [] }, kini = akar.isi;
    var NAMA = { jika: "JIKA", untuk: "UNTUK", selama: "SELAMA" };
    function catat(e) { if (!(e instanceof Galat)) throw e; galat.push(e); }
    function kenal(n) { if (variabel.indexOf(n) < 0) variabel.push(n); }
    if (asli.length > BATAS.baris) galat.push(new Galat(BATAS.baris, "Program paling panjang " + BATAS.baris + " baris. Hapus " + (asli.length - BATAS.baris) + " baris."));
    asli.slice(0, BATAS.baris).forEach(function (t, b) {
      var s;
      if (!t.trim()) { baris.push({ d: tumpuk.length, j: "kosong" }); return; }
      try { s = bacaBaris(t, b); } catch (e) {
        catat(e);
        /* Baris rusak yang membuka blok tetap dianggap membuka blok, supaya penutupnya tidak ikut disalahkan. */
        var k = kataKunci((t.trim().match(/^[A-Za-z]+/) || [""])[0]), k2 = kataKunci((t.trim().match(/^[A-Za-z]+\s+([A-Za-z]+)/) || ["", ""])[1]);
        s = k === "JIKA" || k === "UNTUK" || k === "SELAMA" ? { j: k.toLowerCase(), rusak: true } : k === "SELAIN" && k2 === "JIKA" ? { j: "selainjika", rusak: true } : { j: "rusak", rusak: true };
      }
      s.b = b;
      var atas = tumpuk[tumpuk.length - 1];
      if (s.j === "selainjika" || s.j === "selainitu") {
        baris.push({ d: Math.max(0, tumpuk.length - 1), j: s.j === "selainitu" ? "tutup" : "syarat" });
        if (!atas || atas.s.j !== "jika") { galat.push(new Galat(b, (s.j === "selainitu" ? "SELAIN ITU" : "SELAIN JIKA") + " harus berada di dalam JIKA yang belum ditutup.")); return; }
        if (atas.s.cabang[atas.s.cabang.length - 1].itu) { galat.push(new Galat(b, "SELAIN ITU harus menjadi bagian terakhir dari JIKA di baris " + (atas.s.b + 1) + ".")); return; }
        var c = { b: b, e: s.e, isi: [], itu: s.j === "selainitu" };
        atas.s.cabang.push(c); kini = c.isi; return;
      }
      if (s.j === "selesai") {
        baris.push({ d: Math.max(0, tumpuk.length - 1), j: "tutup" });
        if (!atas) { galat.push(new Galat(b, "SELESAI " + s.blok + " ini tidak punya pasangan. Hapus barisnya, atau tambahkan " + s.blok + " di atasnya.")); return; }
        if (NAMA[atas.s.j] !== s.blok && (tertukar = true)) galat.push(new Galat(b, "Di sini seharusnya SELESAI " + NAMA[atas.s.j] + ", karena yang terakhir dibuka adalah " + NAMA[atas.s.j] + " di baris " + (atas.s.b + 1) + ".",
          { label: "Ganti jadi SELESAI " + NAMA[atas.s.j], teks: t.match(/^\s*/)[0] + "SELESAI " + NAMA[atas.s.j] }));
        atas.s.tutup = b; tumpuk.pop(); kini = atas.induk; return;
      }
      baris.push({ d: tumpuk.length, j: s.j === "jika" || s.j === "untuk" || s.j === "selama" ? "syarat" : "biasa" });
      kini.push(s);
      if (s.j === "baca") { if (masukan.indexOf(s.nama) < 0) masukan.push(s.nama); }
      if (s.nama) kenal(s.nama);
      if (NAMA[s.j]) {
        tumpuk.push({ s: s, induk: kini });
        if (s.j === "jika") { s.cabang = [{ b: b, e: s.e, isi: [] }]; kini = s.cabang[0].isi; } else { s.isi = []; kini = s.isi; }
        if (tumpuk.length === BATAS.dalam + 1) galat.push(new Galat(b, "Blok bertumpuk paling dalam " + BATAS.dalam + " tingkat."));
      }
    });
    while (tumpuk.length) {
      var p = tumpuk.pop().s; p.tutup = null;
      /* Kalau ada penutup yang tertukar, blok luar yang tampak terbuka hanya akibatnya. */
      if (!tertukar) galat.push(new Galat(p.b, NAMA[p.j] + " di baris ini belum ditutup. Tambahkan SELESAI " + NAMA[p.j] + " setelah isinya."));
    }
    if (variabel.length > BATAS.variabel) galat.push(new Galat(0, "Program memakai " + variabel.length + " variabel. Paling banyak " + BATAS.variabel + "."));
    if (!akar.isi.length && !galat.length) galat.push(new Galat(0, 'Programnya masih kosong. Coba tulis `TULIS "Halo"`.'));
    galat.sort(function (a, b) { return a.baris - b.baris; });
    sambung(akar.isi, 0);

    /* Ruas kabel: lurus (n, balik, f), berpindah kedalaman (masuk, keluar), atau melompati cabang lain (lompat). */
    function ujung(s) { return s.tutup === undefined || s.tutup === null ? s.b : s.tutup; }
    function sambung(daftar, d) {
      daftar.forEach(function (s, i) {
        if (i) ruas["n" + s.b] = { j: "lurus", a: ujung(daftar[i - 1]), z: s.b, d: d };
        if (s.tutup === undefined || s.tutup === null) { (s.isi ? [s] : s.cabang || []).forEach(function (c) { if (c.isi.length) { ruas["masuk" + c.b] = { j: "pindah", a: c.b, z: c.isi[0].b, d: d, ke: d + 1 }; sambung(c.isi, d + 1); } }); return; }
        if (s.isi) {
          ruas["balik" + s.b] = { j: "balik", a: s.tutup, z: s.b, d: d };
          badan(s, s.tutup, true, d);
        }
        (s.cabang || []).forEach(function (c, q) {
          var akhir = q === s.cabang.length - 1, lanjut = akhir ? s.tutup : s.cabang[q + 1].b;
          if (!c.itu) ruas["f" + c.b] = { j: "lurus", a: c.b, z: lanjut, d: d };
          badan(c, s.tutup, akhir, d);
          c.lanjut = lanjut;
        });
      });
    }
    function badan(c, tutup, akhir, d) {
      if (!c.isi.length) { ruas["lompat" + c.b] = { j: akhir ? "lurus" : "lompat", a: c.b, z: tutup, d: d, ke: d }; return; }
      ruas["masuk" + c.b] = { j: "pindah", a: c.b, z: c.isi[0].b, d: d, ke: d + 1 };
      sambung(c.isi, d + 1);
      ruas["keluar" + c.b] = { j: akhir ? "pindah" : "lompat", a: ujung(c.isi[c.isi.length - 1]), z: tutup, d: d + 1, ke: d };
    }
    return { teks: asli, akar: akar.isi, baris: baris, ruas: ruas, galat: galat, masukan: masukan, variabel: variabel };
  }

  /* ---------- 4. Nilai ---------- */
  function tulis(v) {
    if (v === true) return "T"; if (v === false) return "F";
    if (typeof v === "number") return String(Number(v.toPrecision(12))).replace(".", ",").replace("-", "−");
    return String(v);
  }
  /* Bentuk nilai di dalam penjelasan dan tabel variabel: teks diberi tanda kutip supaya beda dari angka. */
  function tampil(v) { return typeof v === "string" ? '"' + v + '"' : tulis(v); }
  function bacaMasukan(s) {
    var t = String(s).trim();
    return /^[-−]?\d+([.,]\d+)?$/.test(t) ? parseFloat(t.replace("−", "-").replace(",", ".")) : t;
  }
  var KERJA = { "+": "ditambah", "−": "dikurangi", "×": "dikali", "÷": "dibagi", mod: "dihitung sisa baginya", "<": "dibandingkan dengan <", ">": "dibandingkan dengan >", "≤": "dibandingkan dengan ≤", "≥": "dibandingkan dengan ≥" };
  function hitung(e, v, b) {
    function sebutan(x, n) { return x.j === "var" ? "`" + x.n + "`" : "`" + tampil(n) + "`"; }
    function angka(x, o) {
      var n = nilai(x);
      if (typeof n !== "number") gagal(b, sebutan(x, n) + (typeof n === "string" ? " berisi teks" : " bernilai " + tulis(n)) + ", jadi tidak bisa " + KERJA[o] + ".");
      return n;
    }
    function logika(x, o) {
      var n = nilai(x);
      if (typeof n !== "boolean") gagal(b, o + " butuh syarat yang bernilai T atau F, tetapi " + sebutan(x, n) + " bukan syarat.");
      return n;
    }
    function nilai(x) {
      if (x.j === "nilai") return x.n;
      if (x.j === "var") {
        if (!v.has(x.n)) {
          var mirip = Array.from(v.keys()).filter(function (n) { return n.toLowerCase() === x.n.toLowerCase(); })[0];
          gagal(b, "`" + x.n + "` belum punya nilai. " + (mirip ? "Yang sudah ada `" + mirip + "`: huruf besar dan kecil dianggap berbeda." : "Isi dulu di atasnya, misalnya `" + x.n + " ← 0`."));
        }
        return v.get(x.n);
      }
      if (x.j === "min") return -angka(x.k, "−");
      if (x.j === "bukan") return !logika(x.k, "NOT");
      if (x.o === "AND") return logika(x.k, "AND") && logika(x.r, "AND");
      if (x.o === "OR") return logika(x.k, "OR") || logika(x.r, "OR");
      if (x.o === "=" || x.o === "≠") { var s = nilai(x.k) === nilai(x.r); return x.o === "=" ? s : !s; }
      if (x.o === "+") {
        var p = nilai(x.k), q = nilai(x.r);
        if (typeof p === "string" || typeof q === "string") return batasi(tulis(p) + tulis(q));
      }
      var k = angka(x.k, x.o), r = angka(x.r, x.o);
      switch (x.o) {
        case "+": return batasi(k + r);
        case "−": return batasi(k - r);
        case "×": return batasi(k * r);
        case "<": return k < r;
        case ">": return k > r;
        case "≤": return k <= r;
        case "≥": return k >= r;
      }
      if (r === 0) gagal(b, "Tidak bisa membagi dengan 0." + (x.r.j === "var" ? " Cek isi `" + x.r.n + "`." : ""));
      return batasi(x.o === "÷" ? k / r : ((k % r) + r) % r);
    }
    function batasi(n) {
      if (typeof n === "string") { if (n.length > BATAS.teks) gagal(b, "Teksnya terlalu panjang. Paling banyak " + BATAS.teks + " huruf."); return n; }
      if (Math.abs(n) > BATAS.angka) gagal(b, "Angkanya terlalu besar. Paling besar 1 triliun.");
      /* 0,1 + 0,2 harus sama dengan 0,3 bagi siswa. */
      return Number(n.toPrecision(12)) + 0;
    }
    return nilai(e.pohon);
  }
  /* Ekspresi dengan variabel yang sudah diganti nilainya, misalnya "4 mod 2 = 0". */
  function ganti(e, v) {
    return e.token.map(function (x) { return x.j === "teks" ? tampil(x.n) : x.j === "nama" && v.has(x.n) ? tampil(v.get(x.n)) : x.j === "angka" ? tulis(x.n) : x.n; })
      .join(" ").replace(/\( /g, "(").replace(/ \)/g, ")");
  }
  function polos(e) { return e.token.length === 1 && e.token[0].j !== "nama"; }

  /* ---------- 5. Jalankan sambil merekam ---------- */
  function jalankan(prog, masukan) {
    var v = new Map(), rekam = [], keluaran = [], jalur = [], putaranAktif = [], masuk = masukan || {}, HABIS = {};
    if (prog.galat.length) return { rekam: rekam, keluaran: keluaran, galat: prog.galat[0] };
    function langkah(b, o) {
      if (rekam.length >= BATAS.langkah) throw HABIS;
      var isi = {}; v.forEach(function (n, k) { isi[k] = n; });
      rekam.push(Object.assign({ b: b, v: isi, jalur: jalur, keluar: keluaran.length }, o)); jalur = [];
    }
    function simpan(b, nama, n, o) { var lama = v.get(nama), ada = v.has(nama); v.set(nama, n); langkah(b, Object.assign({ ubah: nama, lama: ada ? lama : undefined }, o)); }
    function syarat(e, b, nama) {
      var n = hitung(e, v, b);
      if (typeof n !== "boolean") gagal(b, "Syarat " + nama + " harus bernilai T atau F, misalnya `" + (e.pohon.j === "var" ? e.pohon.n : "nilai") + " > 0`.");
      return n;
    }
    function blok(daftar) { daftar.forEach(function (s, i) { if (i) jalur.push("n" + s.b); perintah(s); }); }
    function lewati(c) { if (c.isi.length) { jalur.push("masuk" + c.b); blok(c.isi); jalur.push("keluar" + c.b); } else jalur.push("lompat" + c.b); }
    function perintah(s) {
      var b = s.b, n, t;
      if (s.j === "baca") {
        t = masuk[s.nama] === undefined ? "" : String(masuk[s.nama]);
        if (!t.trim()) { var g = new Galat(b, "Isi dulu kotak Masukan `" + s.nama + "`."); g.masukan = s.nama; throw g; }
        n = bacaMasukan(t.slice(0, BATAS.teks));
        if (typeof n === "number" && Math.abs(n) > BATAS.angka) gagal(b, "Angkanya terlalu besar. Paling besar 1 triliun.");
        simpan(b, s.nama, n, { ket: "`" + tampil(n) + "` dari kotak Masukan disimpan ke `" + s.nama + "`." });
      } else if (s.j === "isi") {
        t = ganti(s.e, v); n = hitung(s.e, v, b);
        simpan(b, s.nama, n, { ket: polos(s.e) ? "`" + s.nama + "` diisi `" + tampil(n) + "`." : t === tampil(n) ? "`" + t + "` disimpan ke `" + s.nama + "`." : "`" + t + "` hasilnya `" + tampil(n) + "`, lalu disimpan ke `" + s.nama + "`." });
      } else if (s.j === "tulis") {
        n = tulis(hitung(s.e, v, b));
        if (rekam.length < BATAS.langkah) keluaran.push(n);
        langkah(b, { tulis: true, ket: "`" + n + "` ditulis ke keluaran." });
      } else if (s.j === "jika") {
        for (var i = 0; i < s.cabang.length; i++) {
          var c = s.cabang[i], lanjut = s.cabang[i + 1];
          if (c.itu) { lewati(c); return; }
          t = ganti(c.e, v); n = syarat(c.e, c.b, i ? "SELAIN JIKA" : "JIKA");
          langkah(c.b, { syarat: n, ket: "`" + t + "` bernilai " + tulis(n) + ". " + (n ? "Masuk ke isi " + (i ? "SELAIN JIKA." : "JIKA.") : lanjut ? "Lanjut ke " + (lanjut.itu ? "SELAIN ITU." : "SELAIN JIKA berikutnya.") : "Isinya dilewati.") });
          if (n) { lewati(c); return; }
          jalur.push("f" + c.b);
        }
      } else {
        var P = { s: s, n: 0 }, u = s.j === "untuk", ke;
        putaranAktif.push(P);
        if (u) {
          n = hitung(s.dari, v, b); ke = hitung(s.ke, v, b);
          if (typeof n !== "number" || typeof ke !== "number") gagal(b, "Nilai awal dan akhir UNTUK harus angka.");
        }
        for (;;) {
          var ya;
          if (u) {
            ya = n <= ke;
            simpan(b, s.nama, n, { syarat: ya, ket: ya ? "`" + s.nama + "` sekarang " + tulis(n) + ", belum lewat dari " + tulis(ke) + ". Masuk putaran ke-" + (P.n + 1) + "." : "`" + s.nama + "` sekarang " + tulis(n) + ", sudah lewat dari " + tulis(ke) + ". Perulangan berhenti." });
          } else {
            t = ganti(s.e, v); ya = syarat(s.e, b, "SELAMA");
            langkah(b, { syarat: ya, ket: "`" + t + "` bernilai " + tulis(ya) + ". " + (ya ? "Masuk putaran ke-" + (P.n + 1) + "." : "Perulangan berhenti.") });
          }
          if (!ya) break;
          P.n++; lewati(s); jalur.push("balik" + b);
          if (u) { n = v.get(s.nama); if (typeof n !== "number") gagal(b, "`" + s.nama + "` berisi teks, jadi UNTUK tidak bisa menambahnya."); n = Number((n + 1).toPrecision(12)); }
        }
        jalur.push("balik" + b); putaranAktif.pop();
      }
    }
    try { blok(prog.akar); } catch (e) {
      if (e === HABIS) return { rekam: rekam, keluaran: keluaran, galat: sekring(putaranAktif, rekam[rekam.length - 1].b) };
      if (!(e instanceof Galat)) throw e;
      return { rekam: rekam, keluaran: keluaran, galat: e };
    }
    return { rekam: rekam, keluaran: keluaran, galat: null };
  }

  /* Perulangan mana yang membuat program tidak selesai, dan kenapa. "Tidak ada yang mengubah" hanya
   * disebut setelah semua isi perulangan diperiksa. BACA dihitung tidak mengubah: isinya selalu dari kotak yang sama. */
  function sekring(aktif, b) {
    var dugaan = null;
    function pengubah(daftar, h) { daftar.forEach(function (s) { if ((s.j === "isi" || s.j === "untuk") && s.nama) h[s.nama] = 1; if (s.isi) pengubah(s.isi, h); (s.cabang || []).forEach(function (c) { pengubah(c.isi, h); }); }); return h; }
    aktif.forEach(function (p) {
      if (dugaan || p.s.j !== "selama") return;
      var h = pengubah(p.s.isi, {}), nama = p.s.e.token.filter(function (x) { return x.j === "nama"; }).map(function (x) { return x.n; }).filter(function (n, i, a) { return a.indexOf(n) === i; });
      if (!nama.some(function (n) { return h[n]; })) dugaan = { p: p, nama: nama };
    });
    var p = dugaan ? dugaan.p : aktif.filter(function (x) { return x.s.j === "selama"; }).pop() || aktif[0];
    var g = new Galat(p ? p.s.b : b, "Program ini butuh lebih dari " + ribuan(BATAS.langkah) + " langkah. Kurangi jumlah putarannya.");
    g.sekring = true;
    if (!p) return g;
    var teks = p.s.j === "selama" ? "SELAMA di baris " + (p.s.b + 1) + " " : "UNTUK di baris " + (p.s.b + 1) + " ";
    if (dugaan && !dugaan.nama.length) teks += "terus berputar karena syaratnya tidak memakai variabel, jadi selalu T.";
    else if (dugaan) teks += "terus berputar karena tidak ada baris di dalamnya yang mengubah " + dugaan.nama.map(function (n) { return "`" + n + "`"; }).join(" atau ") + ". Tambahkan baris yang mengubahnya sebelum SELESAI SELAMA, sampai syaratnya jadi F.";
    else if (p.s.j === "selama") teks += "sudah masuk " + ribuan(p.n) + " putaran dan syaratnya masih T. Cek apakah isinya memang membuat syarat itu jadi F.";
    else teks += "sudah masuk " + ribuan(p.n) + " putaran dan belum selesai. Kecilkan nilai akhirnya.";
    g.pesan = teks; return g;
  }
  function ribuan(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, "."); }

  LK.pseudo = { BATAS: BATAS, KATA: KATA, potong: potong, rapikan: rapikan, susun: susun, jalankan: jalankan, tulis: tulis, tampil: tampil, ribuan: ribuan };
})();
