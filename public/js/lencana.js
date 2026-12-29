/* Gambar 10 lencana modul. Bentuk luarnya beda tiap modul, jadi siluetnya pun bisa dikenali.
 * Warna ditulis langsung karena lencana tampil sama di mode terang dan gelap; siluet memakai token lewat CSS. */
window.LK = window.LK || {};
(function () {
  var EMAS = "#FFC233", TEPI = "#B87A00", BIRU = "#1F4FD1", MALAM = "#14213D", PUTIH = "#FFFFFF";
  /* LED padam dan garis kedua: cukup terang di atas biru (Bab 1) maupun biru malam (Bab 2). */
  var REDUP = "#8FA8EE";

  function led(x, y, r, nyala) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" ' + (nyala ? 'fill="' + EMAS + '"' : 'fill="none" stroke="' + REDUP + '" stroke-width="2.5"') + "/>";
  }
  function garis(d, warna, tebal) {
    return '<path d="' + d + '" fill="none" stroke="' + (warna || PUTIH) + '" stroke-width="' + (tebal || 4) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function isi(d, warna) { return '<path d="' + d + '" fill="' + warna + '"/>'; }
  function melingkar(n, r, sudutAwal, fn) {
    var h = "";
    for (var i = 0; i < n; i++) {
      var a = ((sudutAwal + (i * 360) / n) * Math.PI) / 180;
      h += fn((48 + r * Math.cos(a)).toFixed(1), (48 + r * Math.sin(a)).toFixed(1), i);
    }
    return h;
  }
  function tabel() {
    var h = garis("M58 22V74", REDUP, 2.5);
    [[1, 1], [1, 0], [0, 1], [0, 0]].forEach(function (b, i) {
      var y = 26 + i * 14.6;
      h += led(28, y, 4.5, b[0]) + led(45, y, 4.5, b[1]) + led(71, y, 4.5, b[0] && b[1]);
    });
    return h;
  }

  var GAMBAR = {
    /* Proposisi: satu kalimat, bernilai T atau F. */
    1: { luar: "M20 12H76a11 11 0 0 1 11 11V59a11 11 0 0 1-11 11H48L30 87V70H20A11 11 0 0 1 9 59V23A11 11 0 0 1 20 12Z",
      isi: led(31, 41, 14, 1) + garis("M25.5 35H36.5M31 35V47.5", MALAM) + led(65, 41, 13, 0) + garis("M61.5 47.5V35H70M61.5 41.5H68.5", PUTIH) },
    /* Operator Logika: gerbang AND, dua masukan menyala dan keluarannya ikut menyala. */
    2: { luar: "M12 85V45a36 36 0 0 1 72 0V85Z",
      isi: garis("M21 45H34M21 61H34M60 53H70", EMAS) + isi("M33 35H46A18 18 0 0 1 46 71H33Z", PUTIH) + led(71, 53, 6.5, 1) },
    /* Implikasi dan Biimplikasi: p maka q, dan sebaliknya. */
    3: { luar: "M48 22.5A29 29 0 1 1 48 73.5A29 29 0 1 1 48 22.5Z",
      isi: led(23, 48, 8.5, 1) + led(73, 48, 8.5, 1) + garis("M38 42H58M52 36L58 42L52 48", PUTIH, 3.5) + garis("M58 56H38M44 50L38 56L44 62", REDUP, 3.5) },
    /* Tabel Kebenaran: kolom p, q, dan p AND q. */
    4: { luar: "M22 9H74A13 13 0 0 1 87 22V74A13 13 0 0 1 74 87H22A13 13 0 0 1 9 74V22A13 13 0 0 1 22 9Z", isi: tabel() },
    /* Ekuivalensi: dua bentuk kembar dengan tanda setara. */
    5: { luar: "M31 19L48 36L65 19L92 48L65 77L48 60L31 77L4 48Z",
      isi: led(26, 48, 9, 1) + led(70, 48, 9, 1) + garis("M42 41H54M42 48H54M42 55H54", PUTIH) },
    /* Berpikir Komputasional: satu masalah besar dipecah jadi tiga bagian. */
    6: { luar: "M48 7L84 27.5V68.5L48 89L12 68.5V27.5Z",
      isi: isi("M48 17L72 30.7L48 44.4L24 30.7Z", EMAS) + isi("M20.5 38L45 52V78.5L20.5 64.5Z", PUTIH) + isi("M75.5 38L51 52V78.5L75.5 64.5Z", REDUP) },
    /* Flowchart: mulai, keputusan, dan jalurnya. */
    7: { luar: "M48 5L91 48L48 91L5 48Z",
      isi: garis("M48 30V37M37 48H28M59 48H68M48 59V67", PUTIH, 3) + isi("M48 35.5L60.5 48L48 60.5L35.5 48Z", EMAS) +
        garis("M43 26H53M43 71H53", PUTIH, 8) + isi("M17 43H29V53H17Z", REDUP) + isi("M67 43H79V53H67Z", REDUP) },
    /* Pseudocode dan Variabel: lembar kode dengan satu baris pengisian variabel. */
    8: { luar: "M25 7H59L81 29V78A11 11 0 0 1 70 89H25A11 11 0 0 1 14 78V18A11 11 0 0 1 25 7Z",
      isi: garis("M58 10V30H78", EMAS, 3) + garis("M27 26H44", PUTIH) + isi("M25 36.5H38V49.5H25Z", EMAS) + garis("M58 43H45M50 38L45 43L50 48", PUTIH, 3.5) + led(68, 43, 4, 1) +
        garis("M35 60H66M35 69H56", REDUP) + garis("M27 78H40", PUTIH) },
    /* Percabangan: dari satu keputusan, hanya satu jalur yang dialiri arus. */
    9: { luar: "M31 8H65L88 31V65L65 88H31L8 65V31Z",
      isi: garis("M48 60L66 44V39", REDUP) + garis("M48 78V60L30 44V39", EMAS, 5) + isi("M48 49L59 60L48 71L37 60Z", PUTIH) + led(30, 33, 8, 1) + led(66, 33, 7, 0) },
    /* Perulangan: putaran LED, langkah demi langkah. */
    10: { luar: "M" + melingkar(8, 36, -112.5, function (x, y, i) { return (i ? "A15 15 0 0 1 " : "") + x + " " + y; }) + "A15 15 0 0 1 " + "34.2 14.7Z",
      isi: melingkar(8, 27, -90, function (x, y, i) { return led(x, y, i < 6 ? 5 : 4, i < 6); }) + garis("M57 44A10 10 0 1 0 57 53M58 37V45H50", PUTIH, 3.5) }
  };

  function svg(kelas, dalam) { return '<svg class="' + kelas + '" viewBox="0 0 96 96" aria-hidden="true" focusable="false">' + dalam + "</svg>"; }
  function badan(n) { return n <= 5 ? BIRU : MALAM; }
  function muka(n) {
    var g = GAMBAR[n];
    return '<path d="' + g.luar + '" fill="' + badan(n) + '" stroke="' + EMAS + '" stroke-width="5" stroke-linejoin="round"/>' + g.isi;
  }
  function pelat(n, warna) { return '<path d="' + GAMBAR[n].luar + '" fill="' + warna + '" stroke="' + warna + '" stroke-width="5" stroke-linejoin="round"/>'; }

  /* Lencana datar untuk Rekap. Yang belum didapat hanya siluetnya. */
  LK.gambarLencana = function (n, dapat) {
    if (!dapat) return svg("gambar-lencana siluet", '<path d="' + GAMBAR[n].luar + '"/>');
    return svg("gambar-lencana", '<g transform="translate(0 3)">' + pelat(n, TEPI) + "</g>" + muka(n));
  };

  /* Lencana 3D untuk modal: muka, punggung bernomor modul, dan beberapa pelat di antaranya sebagai tebalnya.
   * Id clipPath hanya boleh ada satu di halaman, jadi pakai ini hanya di modal. */
  LK.lencana3D = function (n) {
    var h = "", TEBAL = 6;
    for (var z = -TEBAL + 2; z < TEBAL; z += 2) h += '<span class="l3-lapis" style="transform:translateZ(' + z + 'px)">' + svg("gambar-lencana", pelat(n, TEPI)) + "</span>";
    var kilau = '<clipPath id="potong-kilau"><path d="' + GAMBAR[n].luar + '"/></clipPath><g clip-path="url(#potong-kilau)"><g class="l3-kilau"><path d="M30 -60H52L22 156H0Z" fill="#fff" opacity=".34"/><path d="M60 -60H67L37 156H30Z" fill="#fff" opacity=".22"/></g></g>';
    return '<span class="l3" aria-hidden="true"><span class="l3-miring"><span class="l3-putar">' + h +
      '<span class="l3-lapis l3-punggung" style="transform:translateZ(-' + TEBAL + 'px) rotateY(180deg)">' +
      svg("gambar-lencana", '<g transform="translate(96 0) scale(-1 1)"><path d="' + GAMBAR[n].luar + '" fill="' + badan(n) + '" stroke="' + EMAS + '" stroke-width="5" stroke-linejoin="round"/></g><text x="48" y="59" text-anchor="middle" fill="' + EMAS + '">' + n + "</text>") + "</span>" +
      '<span class="l3-lapis l3-muka" style="transform:translateZ(' + TEBAL + 'px)">' + svg("gambar-lencana", muka(n) + kilau) + "</span></span></span></span>";
  };
})();
