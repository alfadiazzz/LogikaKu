/* Isi peraga di layar Materi: rangkaian logika (Modul 2 dan 5) dan flowchart (Modul 7).
 * Berkas ini hanya data dan hitungan, tidak menyentuh halaman, supaya kebenaran materinya bisa dites
 * tanpa browser (tests/js/peraga.test.mjs). Gambarnya ada di js/layar/peraga.js. */
window.LK = window.LK || {};
(function () {
  function h(v) { return v ? "T" : "F"; }

  /* ---------- Rangkaian ----------
   * simpul: jenis masuk, AND, OR, NOT, atau lampu. dari = simpul yang mengirim arus ke situ. x dan y = titik tengah. */
  function masuk(id, y) { return { id: id, jenis: "masuk", dari: [], x: 38, y: y }; }
  var DUA = [masuk("p", 36), masuk("q", 104)];
  function satuGerbang(jenis) {
    return { tinggi: 140, simpul: DUA.concat([{ id: "g", jenis: jenis, dari: ["p", "q"], x: 168, y: 70 }, { id: "lampu", jenis: "lampu", dari: ["g"], x: 290, y: 70 }]) };
  }
  /* NOT dari gabungan p dan q, dan gabungan dari ¬p dan ¬q. */
  function kiri(jenis) {
    return { tinggi: 140, simpul: DUA.concat([{ id: "g", jenis: jenis, dari: ["p", "q"], x: 128, y: 70 }, { id: "n", jenis: "NOT", dari: ["g"], x: 216, y: 70 }, { id: "lampu", jenis: "lampu", dari: ["n"], x: 296, y: 70 }]) };
  }
  function kanan(jenis) {
    return { tinggi: 140, simpul: DUA.concat([{ id: "np", jenis: "NOT", dari: ["p"], x: 116, y: 36 }, { id: "nq", jenis: "NOT", dari: ["q"], x: 116, y: 104 }, { id: "g", jenis: jenis, dari: ["np", "nq"], x: 216, y: 70 }, { id: "lampu", jenis: "lampu", dari: ["g"], x: 296, y: 70 }]) };
  }
  function lampu(v) { return v ? "Lampu menyala (T)." : "Lampu mati (F)."; }
  function deMorgan(dalam, luar, simbol, balik) {
    return {
      masuk: ["p", "q"], awal: { p: true, q: false },
      papan: [
        Object.assign({ ekspresi: "¬(p " + simbol + " q)", alt: "Saklar p dan q masuk ke gerbang " + dalam + ", lalu NOT, lalu lampu." }, kiri(dalam)),
        Object.assign({ ekspresi: "¬p " + balik + " ¬q", alt: "Saklar p dan q masing-masing dibalik NOT, lalu masuk ke gerbang " + luar + ", lalu lampu." }, kanan(luar))
      ],
      ket: function (m) {
        var g = dalam === "AND" ? m.p && m.q : m.p || m.q;
        return "p " + simbol + " q = " + h(g) + ", dibalik NOT menjadi " + h(!g) + ". ¬p = " + h(!m.p) + " dan ¬q = " + h(!m.q) + ", digabung " + luar + " menjadi " + h(!g) + ". " +
          (g ? "Kedua lampu mati." : "Kedua lampu menyala.");
      },
      tuntas: "Kedua lampu sama di keempat baris, jadi ¬(p " + simbol + " q) ≡ ¬p " + balik + " ¬q."
    };
  }

  var RANGKAIAN = {
    and: {
      masuk: ["p", "q"], awal: { p: true, q: false },
      papan: [Object.assign({ ekspresi: "p ∧ q", alt: "Saklar p dan q masuk ke gerbang AND, lalu lampu." }, satuGerbang("AND"))],
      ket: function (m) {
        var v = m.p && m.q;
        return (v ? "p dan q sama-sama T, jadi AND meneruskan arus. " : m.p || m.q ? (m.p ? "q" : "p") + " masih F, padahal AND butuh p dan q sama-sama T. " : "p dan q sama-sama F, jadi AND tidak meneruskan arus. ") + lampu(v);
      },
      tuntas: "Dari empat baris, p ∧ q hanya T saat p dan q sama-sama T."
    },
    or: {
      masuk: ["p", "q"], awal: { p: true, q: false },
      papan: [Object.assign({ ekspresi: "p ∨ q", alt: "Saklar p dan q masuk ke gerbang OR, lalu lampu." }, satuGerbang("OR"))],
      ket: function (m) {
        var v = m.p || m.q;
        return (m.p && m.q ? "p dan q sama-sama T, dan OR tetap T. " : v ? "Cukup " + (m.p ? "p" : "q") + " yang T, OR sudah meneruskan arus. " : "p dan q sama-sama F, jadi OR tidak meneruskan arus. ") + lampu(v);
      },
      tuntas: "Dari empat baris, p ∨ q hanya F saat p dan q sama-sama F."
    },
    not: {
      masuk: ["p"], awal: { p: true },
      papan: [{ ekspresi: "¬p", alt: "Saklar p masuk ke gerbang NOT, lalu lampu.", tinggi: 84, simpul: [masuk("p", 46), { id: "g", jenis: "NOT", dari: ["p"], x: 168, y: 46 }, { id: "lampu", jenis: "lampu", dari: ["g"], x: 290, y: 46 }] }],
      ket: function (m) { return "p bernilai " + h(m.p) + ", lalu NOT membaliknya menjadi " + h(!m.p) + ". " + lampu(!m.p); },
      tuntas: "NOT selalu membalik: T menjadi F, dan F menjadi T."
    },
    "de-morgan-and": deMorgan("AND", "OR", "∧", "∨"),
    "de-morgan-or": deMorgan("OR", "AND", "∨", "∧")
  };

  /* Nilai tiap simpul, dan tingkat = berapa gerbang yang sudah dilewati arus sampai di situ. */
  function hitung(papan, m) {
    var nilai = {}, tingkat = {};
    papan.simpul.forEach(function (s) {
      var d = s.dari.map(function (i) { return nilai[i]; });
      nilai[s.id] = s.jenis === "masuk" ? !!m[s.id] : s.jenis === "NOT" ? !d[0] : s.jenis === "AND" ? d[0] && d[1] : s.jenis === "OR" ? d[0] || d[1] : d[0];
      tingkat[s.id] = s.jenis === "masuk" ? 0 : Math.max.apply(null, s.dari.map(function (i) { return tingkat[i]; })) + 1;
    });
    return { nilai: nilai, tingkat: tingkat };
  }
  /* Urutan baris sama dengan Modul 4: TT, TF, FT, FF. */
  function baris(r) {
    return r.masuk.length === 1 ? [{ p: true }, { p: false }] : [{ p: true, q: true }, { p: true, q: false }, { p: false, q: true }, { p: false, q: false }];
  }

  /* ---------- Flowchart ----------
   * jalur: dari, ke, dan garisnya. jalan(masukan) mengembalikan simbol yang dilewati berurutan. */
  function bulat(teks, min) {
    var t = String(teks).trim().replace(/^[−–]/, "-");
    return /^-?\d{1,6}$/.test(t) && +t >= min ? +t : null;
  }
  var ALUR = {
    luas: {
      tinggi: 316, masuk: [{ id: "panjang", awal: "5" }, { id: "lebar", awal: "3" }], min: 1, syarat: "bilangan bulat mulai dari 1",
      alt: "Flowchart dari atas ke bawah: Mulai, input panjang dan lebar, proses luas ← panjang × lebar, output luas, Selesai.",
      simpul: [
        { id: "mulai", bentuk: "terminal", label: "Mulai", x: 160, y: 22, l: 112, t: 36 },
        { id: "input", bentuk: "io", label: "Input panjang, lebar", x: 160, y: 90, l: 204, t: 42 },
        { id: "proses", bentuk: "proses", label: "luas ← panjang × lebar", x: 160, y: 160, l: 200, t: 42 },
        { id: "output", bentuk: "io", label: "Output luas", x: 160, y: 230, l: 150, t: 42 },
        { id: "selesai", bentuk: "terminal", label: "Selesai", x: 160, y: 296, l: 112, t: 36 }
      ],
      jalur: [
        { dari: "mulai", ke: "input", d: "M160 40V69" }, { dari: "input", ke: "proses", d: "M160 111V139" },
        { dari: "proses", ke: "output", d: "M160 181V209" }, { dari: "output", ke: "selesai", d: "M160 251V278" }
      ],
      jalan: function (v) {
        var luas = v.panjang * v.lebar;
        return [
          { s: "mulai", ket: "Alur dimulai dari Mulai." },
          { s: "input", ket: "Input: panjang diisi " + v.panjang + " dan lebar diisi " + v.lebar + "." },
          { s: "proses", ket: "Proses: " + v.panjang + " × " + v.lebar + " = " + luas + ", lalu disimpan ke luas." },
          { s: "output", ket: "Output: isi luas ditampilkan.", keluar: String(luas) },
          { s: "selesai", ket: "Alur berakhir di Selesai. Setiap langkah dijalankan tepat satu kali." }
        ];
      }
    },
    genap: {
      tinggi: 384, masuk: [{ id: "n", awal: "7" }], min: -999999, syarat: "bilangan bulat",
      alt: "Flowchart: Mulai, input n, lalu keputusan n mod 2 = 0. Jalan Ya menampilkan Genap, jalan Tidak menampilkan Ganjil. Kedua jalan bergabung lagi sebelum Selesai.",
      simpul: [
        { id: "mulai", bentuk: "terminal", label: "Mulai", x: 160, y: 22, l: 112, t: 36 },
        { id: "input", bentuk: "io", label: "Input n", x: 160, y: 88, l: 124, t: 40 },
        { id: "cek", bentuk: "keputusan", label: "n mod 2 = 0?", x: 160, y: 178, l: 156, t: 84 },
        { id: "genap", bentuk: "io", label: ["Tampilkan", "\"Genap\""], x: 72, y: 268, l: 128, t: 50 },
        { id: "ganjil", bentuk: "io", label: ["Tampilkan", "\"Ganjil\""], x: 248, y: 268, l: 128, t: 50 },
        { id: "selesai", bentuk: "terminal", label: "Selesai", x: 160, y: 362, l: 112, t: 36 }
      ],
      jalur: [
        { dari: "mulai", ke: "input", d: "M160 40V68" }, { dari: "input", ke: "cek", d: "M160 108V136" },
        { dari: "cek", ke: "genap", d: "M82 178H80Q72 178 72 186V243", label: "Ya", lx: 62, ly: 215, rata: "end" },
        { dari: "cek", ke: "ganjil", d: "M238 178H240Q248 178 248 186V243", label: "Tidak", lx: 258, ly: 215, rata: "start" },
        { dari: "genap", ke: "selesai", d: "M72 293V310Q72 318 80 318H152Q160 318 160 326V344" },
        { dari: "ganjil", ke: "selesai", d: "M248 293V310Q248 318 240 318H168Q160 318 160 326V344" }
      ],
      jalan: function (v) {
        /* Sisa pembagian selalu 0 atau 1, juga untuk n negatif. */
        var sisa = ((v.n % 2) + 2) % 2, ya = sisa === 0;
        return [
          { s: "mulai", ket: "Alur dimulai dari Mulai." },
          { s: "input", ket: "Input: n diisi " + v.n + "." },
          { s: "cek", ket: "Keputusan: " + v.n + " mod 2 = " + sisa + ", jadi jawabannya " + (ya ? "Ya. Alur mengambil jalan kiri." : "Tidak. Alur mengambil jalan kanan.") },
          { s: ya ? "genap" : "ganjil", ket: "Output: " + (ya ? "\"Genap\"" : "\"Ganjil\"") + " ditampilkan. Jalan " + (ya ? "Tidak" : "Ya") + " tidak dilewati.", keluar: ya ? "Genap" : "Ganjil" },
          { s: "selesai", ket: "Kedua jalan bergabung lagi, lalu alur berakhir di Selesai." }
        ];
      }
    }
  };

  LK.isiPeraga = { RANGKAIAN: RANGKAIAN, ALUR: ALUR, hitung: hitung, baris: baris, bulat: bulat, huruf: h };
})();
