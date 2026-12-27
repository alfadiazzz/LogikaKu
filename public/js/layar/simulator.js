/* Simulator pseudocode Modul 8 sampai 10, tampilan "Jalur arus". Siswa mengubah kode langsung di barisnya:
 * textarea tembus pandang duduk tepat di atas baris yang diwarnai. Kabel di kiri digambar dari susunan blok,
 * lalu menyala mengikuti rekaman langkah dari pseudocode.js. Tidak memengaruhi progres modul. */
(function () {
  var I = LK.ikon, esc = LK.esc, K = LK.k, P = LK.pseudo;
  var SIMPAN = "logikaku-simulator", BATAS_KELUAR = 200, sempit = window.matchMedia("(max-width: 1023.98px)");

  /* Kode yang diubah siswa, dipisah per akun karena satu komputer lab bisa dipakai beberapa siswa. */
  function bacaSimpanan() { try { return JSON.parse(localStorage.getItem(SIMPAN) || "{}") || {}; } catch (e) { return {}; } }
  function simpanan(id) { var a = bacaSimpanan()[LK.sesi.email || "-"]; return (a && a[id]) || null; }
  function tulisSimpanan(id, isi) {
    var s = bacaSimpanan(), e = LK.sesi.email || "-", a = s[e] || (s[e] = {});
    if (isi) a[id] = isi; else delete a[id];
    if (!Object.keys(a).length) delete s[e];
    try { localStorage.setItem(SIMPAN, JSON.stringify(s)); } catch (x) { /* penyimpanan diblokir: kode hanya bertahan selama halaman terbuka */ }
  }

  /* `kode` di dalam pesan menjadi huruf mono. */
  function pesan(t) { return esc(t).replace(/`([^`]*)`/g, '<span class="mono">$1</span>'); }
  function polos(t) { return t.replace(/`/g, ""); }
  function warnai(t, b) {
    var tk; try { tk = P.potong(t, b); } catch (e) { return esc(t); }
    var h = "", p = 0;
    tk.forEach(function (x) { h += esc(t.slice(p, x.a)); var s = esc(t.slice(x.a, x.z)); h += x.j === "kunci" ? '<span class="sim-kk">' + s + "</span>" : x.j === "teks" ? '<span class="sim-str">' + s + "</span>" : s; p = x.z; });
    return h + esc(t.slice(p));
  }

  /* ---------- Kabel ---------- */
  function ukuran(dalam) {
    var m = sempit.matches, L = m ? 17 : 26, X = m ? 18 : 30;
    return { T: m ? 38 : 44, L: L, X: X, lebar: X + dalam * L + (m ? 14 : 24) };
  }
  function gambarRuas(u, r) {
    function x(d) { return u.X + d * u.L; }
    function y(b) { return b * u.T + u.T / 2; }
    function siku(x1, ym, x2, q) { var s = x2 > x1 ? 1 : -1; return "V" + (ym - q) + "Q" + x1 + " " + ym + " " + (x1 + s * q) + " " + ym + "H" + (x2 - s * q) + "Q" + x2 + " " + ym + " " + x2 + " " + (ym + q); }
    var x1 = x(r.d), x2 = x(r.ke === undefined ? r.d : r.ke), q = 7;
    if (r.j === "lurus" || r.j === "balik") return "M" + x1 + " " + y(r.a) + "V" + y(r.z);
    if (r.j === "pindah") return "M" + x1 + " " + y(r.a) + siku(x1, x2 > x1 ? y(r.a) + u.T / 2 : y(r.z) - u.T / 2, x2, q) + "V" + y(r.z);
    /* lompat: keluar dari satu cabang JIKA, turun di sisi kiri cabang lain, lalu bergabung di SELESAI JIKA. */
    var xl = x2 - Math.round(u.L * 0.5), q2 = Math.min(4, q);
    return "M" + x1 + " " + y(r.a) + siku(x1, y(r.a) + u.T / 2, xl, q2) + siku(xl, y(r.z) - u.T / 2, x2, q2) + "V" + y(r.z);
  }
  /* Ruas dan baris yang sudah dilewati sampai langkah k. Masuk putaran baru memadamkan isi perulangan itu dulu. */
  function telusuri(prog, rekam, k) {
    var ruas = {}, baris = {}, tutup = {};
    (function cari(d) { d.forEach(function (s) { if (s.isi) tutup[s.b] = s.tutup; if (s.isi) cari(s.isi); (s.cabang || []).forEach(function (c) { cari(c.isi); }); }); })(prog.akar);
    for (var i = 0; i <= k; i++) {
      var r = rekam[i], dari = i ? rekam[i - 1].b : -1;
      if (tutup[dari] !== undefined) {
        Object.keys(ruas).forEach(function (n) { var x = prog.ruas[n]; if (x.j !== "balik" ? Math.max(x.a, x.z) <= tutup[dari] && Math.min(x.a, x.z) >= dari : Math.min(x.a, x.z) > dari && Math.max(x.a, x.z) < tutup[dari]) delete ruas[n]; });
        Object.keys(baris).forEach(function (b) { if (+b > dari && +b < tutup[dari]) delete baris[b]; });
      }
      r.jalur.forEach(function (n) { ruas[n] = 1; }); baris[r.b] = 1;
    }
    return { ruas: ruas, baris: baris };
  }
  function gambarKabel(u, s) {
    var prog = s.prog, r = s.hasil && s.k >= 0 ? s.hasil.rekam[s.k] : null, g = galatTampil(s);
    var l = r ? telusuri(prog, s.hasil.rekam, s.k) : { ruas: {}, baris: {} }, h = "", nama = Object.keys(prog.ruas);
    var putus = g && g.sekring ? "balik" + g.baris : null;
    [0, 1].forEach(function (hidup) {
      nama.forEach(function (n) {
        if (n === putus || !!l.ruas[n] !== !!hidup) return;
        h += '<path class="sim-kabel' + (hidup ? " hidup" : "") + '" d="' + gambarRuas(u, prog.ruas[n]) + '"/>';
      });
    });
    if (putus && prog.ruas[putus]) h += '<path class="sim-kabel putus" d="' + gambarRuas(u, prog.ruas[putus]) + '"/>';
    if (r && !putus) r.jalur.forEach(function (n, i) {
      var x = prog.ruas[n], dari = i ? prog.ruas[r.jalur[i - 1]].z : s.hasil.rekam[s.k - 1].b;
      /* Keluar dari perulangan memakai ruas balik ke arah bawah. */
      if (x.j === "balik" && x.z === dari) x = { j: "lurus", a: x.z, z: x.a, d: x.d };
      h += '<path class="sim-arus" d="' + gambarRuas(u, x) + '"/>';
    });
    nama.forEach(function (n) {
      var x = prog.ruas[n]; if (x.j !== "balik" || n === putus || x.a - x.z < 2) return;
      var cx = u.X + x.d * u.L, cy = ((x.a + x.z) / 2) * u.T + u.T / 2;
      h += '<path class="sim-panah' + (l.ruas[n] ? " hidup" : "") + '" d="M' + (cx - 6) + " " + (cy + 4) + 'l6 -7l6 7"/>';
    });
    prog.baris.forEach(function (b, i) {
      if (b.j === "tutup" || b.j === "kosong") return;
      var on = r && r.b === i && !g, salah = g && g.baris === i, cx = u.X + b.d * u.L, cy = i * u.T + u.T / 2;
      var kelas = "sim-simpul" + (on ? " aktif" : salah ? " galat" : l.baris[i] ? " pernah" : "");
      if (on) h += '<circle class="sim-pijar" cx="' + cx + '" cy="' + cy + '" r="' + (sempit.matches ? 13 : 15) + '"/>';
      if (b.j === "syarat") { var z = on || salah ? 10 : 8; h += '<path class="' + kelas + '" d="M' + cx + " " + (cy - z) + "l" + z + " " + z + "l-" + z + " " + z + "l-" + z + " -" + z + 'z"/>'; }
      else h += '<circle class="' + kelas + '" cx="' + cx + '" cy="' + cy + '" r="' + (on || salah ? 8 : 6) + '"/>';
    });
    return h;
  }

  /* Galat penulisan tampil setelah siswa berhenti mengetik; galat saat jalan tampil di langkah terakhir. */
  function galatTampil(s) {
    if (s.prog.galat.length) return s.tampilGalat ? s.prog.galat[0] : null;
    return s.hasil && s.hasil.galat && s.k === s.hasil.rekam.length - 1 ? s.hasil.galat : null;
  }

  LK.tautanSimulator = function (n) {
    return n < 8 ? "" : '<p class="sim-tautan">' + K.tautan("#/modul/" + n + "/simulator", "Ubah dan jalankan sendiri di simulator", "play") + "</p>";
  };

  LK.rute("/modul/(8|9|10)/simulator", function (ctx) {
    var n = parseInt(ctx.p[0], 10);
    if (LK.statusModul(n) === "terkunci" && !ctx.q.paksa) return LK.layarTerkunci(n);
    var daftar = LK.data.simulator.filter(function (x) { return x.modul <= n; });
    var awal = daftar.filter(function (x) { return x.id === ctx.q.program; })[0] || daftar.filter(function (x) { return x.modul === n && x.bawaan; })[0];
    var opsi = [8, 9, 10].filter(function (m) { return m <= n; }).map(function (m) {
      return '<optgroup label="Modul ' + m + '">' + daftar.filter(function (x) { return x.modul === m && x.kode; }).map(function (x) { return '<option value="' + x.id + '"' + (x === awal ? " selected" : "") + ">" + esc(x.nama) + "</option>"; }).join("") + "</optgroup>";
    }).join("") + daftar.filter(function (x) { return !x.kode; }).map(function (x) { return '<option value="' + x.id + '"' + (x === awal ? " selected" : "") + ">" + esc(x.nama) + "</option>"; }).join("");
    function tb(aksi, ikon, label, kelas, varian, kanan) {
      return '<button type="button" class="tombol tombol-' + varian + " " + kelas + '" data-sim="' + aksi + '">' + (kanan ? "" : I(ikon)) + "<span>" + label + "</span>" + (kanan ? I(ikon) : "") + "</button>";
    }
    var html = '<div class="sim">' +
      '<div class="sim-kepala"><div><h1>Simulator pseudocode</h1>' + '<a class="tautan sim-kembali" href="#/modul/' + n + '/latihan">' + I("arrow-left", "ikon-sm") + "Latihan Modul " + n + "</a></div>" +
      '<div class="sim-atur"><label class="sim-pilih"><span class="label">Program</span><select id="sim-program">' + opsi + '</select></label><div class="sim-masukan" id="sim-masukan"></div></div></div>' +
      '<div class="p-panel sim-panel"><div class="sim-kiri">' +
      '<div class="sim-kode" id="sim-kode"><div class="sim-isi"><svg class="sim-rel" aria-hidden="true"></svg><ol aria-hidden="true"></ol>' +
      '<textarea id="sim-teks" aria-label="Pseudocode" aria-describedby="sim-bantuan" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea></div></div>' +
      '<p class="sr-only" id="sim-bantuan">Ketik langsung untuk mengubah kode. Ctrl dan Enter untuk menjalankan. Di luar kotak ini, panah kanan dan kiri untuk pindah langkah.</p>' +
      '<div class="sim-sisip" role="group" aria-label="Sisipkan simbol">' + ["←", "=", "≠", "≤", "≥", "×", "÷", "mod"].map(function (t) { return '<button type="button" data-sisip="' + t + '">' + t + "</button>"; }).join("") + "</div>" +
      '<div class="sim-jelas" id="sim-jelas" aria-live="polite"></div>' +
      '<div class="sim-kendali">' + tb("ulang", "rotate-ccw", "Ulang", "sim-ikon", "secondary") + tb("mundur", "chevron-left", "Mundur", "sim-ikon", "secondary") + tb("maju", "chevron-right", "Langkah", "sim-lebar", "secondary", true) + tb("main", "play", "Jalankan", "sim-lebar", "primary") + '<span class="sim-hitung" id="sim-hitung"></span></div>' +
      '</div><div class="sim-samping"><h2 class="sim-judul-var">Variabel</h2><div class="sim-var" id="sim-var"></div><h2 class="sim-judul-keluar">Keluaran</h2><div class="blok-kode keluaran sim-lcd" id="sim-keluar" role="region" aria-label="Keluaran program" tabindex="0"></div>' +
      '<p class="sim-pulih" id="sim-pulih" hidden><button type="button" class="tautan" data-sim="pulih">Kembalikan program awal</button></p></div></div></div>';

    return {
      judul: "Simulator pseudocode", aktif: "modul-" + n, topbar: { judul: "Simulator pseudocode", kembali: "#/modul/" + n + "/latihan" }, html: html,
      pasang: function (w) {
        function el(id) { return w.querySelector("#" + id); }
        var teks = el("sim-teks"), wadah = el("sim-kode"), ol = wadah.querySelector("ol"), rel = wadah.querySelector("svg");
        var s = { program: awal, prog: null, hasil: null, k: -1, tampilGalat: false, masukan: {} }, jam = null, tungguGalat = null;

        /* ---------- Gambar ---------- */
        function gambar() {
          var baris = s.prog.teks, r = s.hasil && s.k >= 0 ? s.hasil.rekam[s.k] : null, g = galatTampil(s);
          var dalam = s.prog.baris.reduce(function (m, b) { return Math.max(m, b.j === "kosong" ? 0 : b.d); }, 0), u = ukuran(dalam);
          var panjang = baris.reduce(function (m, b) { return Math.max(m, b.length); }, 0);
          wadah.style.setProperty("--sim-rel", u.lebar + "px"); wadah.style.setProperty("--sim-t", u.T + "px"); wadah.style.setProperty("--sim-n", panjang + 1);
          rel.setAttribute("width", u.lebar); rel.setAttribute("height", baris.length * u.T);
          rel.innerHTML = gambarKabel(u, s);
          var akhir = {}, pernah = {};
          if (r) for (var i = 0; i <= s.k; i++) { akhir[s.hasil.rekam[i].b] = s.hasil.rekam[i]; pernah[s.hasil.rekam[i].b] = 1; }
          ol.innerHTML = baris.map(function (b, i) {
            var on = r && r.b === i && !g, salah = g && g.baris === i, x = akhir[i], j = s.prog.baris[i] ? s.prog.baris[i].j : "biasa", nilai = "";
            if (x && x.ubah) nilai = (sempit.matches ? "= " : esc(x.ubah) + " = ") + esc(P.tampil(x.v[x.ubah]));
            else if (x && x.syarat !== undefined) nilai = '<span class="sim-tf' + (x.syarat ? " t" : "") + '">' + (x.syarat ? "T" : "F") + "</span>";
            return '<li class="' + (on ? "aktif" : salah ? "galat" : r && !pernah[i] && (j === "biasa" || j === "syarat") ? "belum" : "") + '"><span class="sim-no">' + (i + 1) + '</span><span class="sim-baris">' + warnai(b, i) + '</span><span class="sim-nilai">' + nilai + "</span></li>";
          }).join("");

          var v = r ? r.v : {}, nama = s.prog.variabel;
          el("sim-var").innerHTML = nama.length ? "<dl>" + nama.map(function (m) {
            var ubah = r && r.ubah === m, ada = Object.prototype.hasOwnProperty.call(v, m);
            return '<div class="' + (ubah ? "ubah" : "") + '"><dt>' + esc(m) + "</dt><dd>" + (ubah && r.lama !== undefined && r.lama !== v[m] ? "<s>" + esc(P.tampil(r.lama)) + '</s><span class="sr-only"> menjadi </span>' : "") + "<b>" + (ada ? esc(P.tampil(v[m])) : '<span aria-hidden="true">–</span><span class="sr-only">kosong</span>') + "</b></dd></div>";
          }).join("") + "</dl>" : '<p class="redup">Program ini tidak memakai variabel.</p>';

          var jml = r ? r.keluar : 0, lcd = el("sim-keluar"), mulai = Math.max(0, jml - BATAS_KELUAR);
          lcd.innerHTML = jml ? (mulai ? '<span class="sim-lcd-ket">' + mulai + " baris sebelumnya tidak ditampilkan</span>\n" : "") + esc(s.hasil.keluaran.slice(mulai, jml).join("\n")) : '<span class="sim-lcd-ket">(belum ada)</span>';
          lcd.scrollTop = lcd.scrollHeight;

          var jelas;
          if (g) {
            jelas = '<div class="sim-galat">' + I("alert-triangle") + "<div><strong>" + (g.sekring ? "Sekring putus di langkah " + P.ribuan(P.BATAS.langkah) : g.masukan ? "Masukan masih kosong" : "Baris " + (g.baris + 1) + " belum bisa dijalankan") + "</strong><p>" + pesan(g.pesan) + "</p>" +
              (g.perbaikan ? '<button type="button" class="tombol tombol-secondary" data-sim="perbaiki">' + esc(g.perbaikan.label) + "</button>" : "") + "</div></div>";
          } else if (r) jelas = "<p><b>Baris " + (r.b + 1) + ".</b> " + pesan(r.ket) + (s.k === s.hasil.rekam.length - 1 ? " <b>Program selesai.</b>" : "") + "</p>";
          else jelas = '<p class="redup">Tekan Langkah untuk menjalankan satu baris, atau Jalankan untuk memutar semuanya. Kodenya boleh kamu ubah.</p>';
          if (el("sim-jelas").innerHTML !== jelas) el("sim-jelas").innerHTML = jelas;

          el("sim-hitung").innerHTML = g && s.prog.galat.length ? "Perbaiki baris " + (g.baris + 1) + " dulu" : r ? "Langkah <b>" + P.ribuan(s.k + 1) + "</b> dari " + P.ribuan(s.hasil.rekam.length) : "Belum dijalankan";
          tombol("mundur", s.k < 0); tombol("ulang", s.k < 0);
          tombol("maju", !!s.hasil && !s.hasil.rekam.length ? false : !!s.hasil && s.k === s.hasil.rekam.length - 1);
          var m = w.querySelector('[data-sim="main"]');
          m.innerHTML = I(jam ? "pause" : "play") + "<span>" + (jam ? "Jeda" : "Jalankan") + "</span>";
          el("sim-pulih").hidden = !s.program.kode || teks.value === s.program.kode;
          if (r && !wadah.contains(document.activeElement)) { var li = ol.children[r.b]; if (li) li.scrollIntoView({ block: "nearest", inline: "nearest" }); }
        }
        /* aria-disabled, bukan disabled, supaya fokus keyboard tidak hilang di langkah pertama dan terakhir. */
        function tombol(a, mati) { w.querySelector('[data-sim="' + a + '"]').setAttribute("aria-disabled", String(mati)); }

        /* ---------- Kode dan masukan ---------- */
        function gambarMasukan() {
          var m = el("sim-masukan"), kunci = s.prog.masukan.join("|");
          if (m.getAttribute("data-nama") === kunci) return;
          m.setAttribute("data-nama", kunci);
          m.innerHTML = s.prog.masukan.map(function (x) { return '<label><span class="label">Masukan <span class="mono">' + esc(x) + '</span></span><input type="text" class="mono" autocomplete="off" autocapitalize="off" maxlength="40" data-masukan="' + esc(x) + '" value="' + esc(s.masukan[x] === undefined ? "" : s.masukan[x]) + '"></label>'; }).join("");
        }
        function simpan() {
          var sama = teks.value === s.program.kode && Object.keys(s.masukan).every(function (x) { return s.masukan[x] === s.program.masukan[x]; });
          tulisSimpanan(s.program.id, sama ? null : { kode: teks.value, masukan: s.masukan });
        }
        /* Kode atau masukan berubah: rekaman lama tidak berlaku lagi. */
        function berubah() {
          berhenti(); s.hasil = null; s.k = -1; s.tampilGalat = false;
          s.prog = P.susun(teks.value); gambarMasukan(); simpan(); gambar();
        }
        function muat(program, kode, masukan) {
          s.program = program; s.masukan = Object.assign({}, program.masukan, masukan || {});
          teks.value = kode === undefined ? program.kode : kode;
          el("sim-masukan").removeAttribute("data-nama");
          clearTimeout(tungguGalat); berhenti(); s.hasil = null; s.k = -1; s.tampilGalat = false;
          s.prog = P.susun(teks.value); gambarMasukan(); gambar();
        }
        function ketik(isi) {
          teks.focus();
          /* execCommand menjaga riwayat Undo browser; setRangeText cadangannya. */
          var ok = false; try { ok = document.execCommand("insertText", false, isi); } catch (e) { ok = false; }
          if (!ok) { teks.setRangeText(isi, teks.selectionStart, teks.selectionEnd, "end"); teks.dispatchEvent(new Event("input", { bubbles: true })); }
        }
        function gantiBaris(b, isi) {
          var l = teks.value.split("\n"), a = l.slice(0, b).join("\n").length + (b ? 1 : 0);
          teks.focus(); teks.setSelectionRange(a, a + (l[b] || "").length); ketik(isi);
        }

        /* ---------- Putar rekaman ---------- */
        function siapkan() {
          if (s.hasil) return true;
          clearTimeout(tungguGalat);
          var rapi = P.rapikan(teks.value);
          if (rapi !== teks.value) { teks.value = rapi; s.prog = P.susun(rapi); simpan(); }
          if (s.prog.galat.length) { s.tampilGalat = true; gambar(); LK.umumkan("Baris " + (s.prog.galat[0].baris + 1) + ". " + polos(s.prog.galat[0].pesan)); return false; }
          s.hasil = P.jalankan(s.prog, s.masukan);
          if (!s.hasil.rekam.length) {
            gambar();
            var g = s.hasil.galat, kotak = g && g.masukan ? w.querySelector('[data-masukan="' + g.masukan + '"]') : null;
            if (kotak) kotak.focus();
            return false;
          }
          return true;
        }
        function ke(k) { s.k = Math.max(-1, Math.min(s.hasil.rekam.length - 1, k)); gambar(); }
        function berhenti() { if (!jam) return; clearInterval(jam); jam = null; el("sim-jelas").setAttribute("aria-live", "polite"); }
        function main() {
          if (jam) { berhenti(); gambar(); return; }
          if (!siapkan()) return;
          var akhir = s.hasil.rekam.length - 1;
          if (s.k >= akhir) s.k = -1;
          if (LK.kurangiGerak()) { ke(akhir); return; }
          /* Program panjang dipercepat supaya seluruh putaran selesai sekitar 12 detik. */
          var total = akhir - s.k, jeda = Math.max(40, Math.min(650, 12000 / total)), lompat = Math.max(1, Math.round(total * jeda / 12000));
          el("sim-jelas").setAttribute("aria-live", "off");
          jam = setInterval(function () {
            if (!w.isConnected) { clearInterval(jam); jam = null; return; }
            if (s.k + lompat >= akhir) { berhenti(); ke(akhir); LK.umumkan(el("sim-jelas").innerText); return; }
            ke(s.k + lompat);
          }, jeda);
          ke(s.k + 1);
          if (s.k === akhir) { berhenti(); gambar(); }
        }
        function aksi(a) {
          if (a === "main") { main(); return; }
          if (a === "pulih") { tulisSimpanan(s.program.id, null); muat(s.program); teks.focus({ preventScroll: true }); LK.umumkan("Program dikembalikan seperti awal."); return; }
          if (a === "perbaiki") { var g = galatTampil(s); if (g && g.perbaikan) { gantiBaris(g.baris, g.perbaikan.teks); clearTimeout(tungguGalat); if (s.prog.galat.length) { s.tampilGalat = true; gambar(); } } return; }
          berhenti();
          if (a === "maju") { if (siapkan()) ke(s.k + 1); }
          else if (s.hasil && s.k >= 0) ke(a === "mundur" ? s.k - 1 : -1);
        }

        w.addEventListener("click", function (e) {
          var b = e.target.closest("[data-sim]"), t = e.target.closest("[data-sisip]");
          if (t) { ketik(t.getAttribute("data-sisip")); return; }
          if (b) { if (b.getAttribute("aria-disabled") !== "true") aksi(b.getAttribute("data-sim")); if (b.getAttribute("data-sim") !== "perbaiki") wadah.parentNode.classList.remove("mengubah"); }
        });
        /* Tombol simbol tidak merebut fokus, supaya papan ketik HP tetap terbuka. */
        w.addEventListener("mousedown", function (e) { if (e.target.closest("[data-sisip]")) e.preventDefault(); });
        teks.addEventListener("focus", function () { wadah.parentNode.classList.add("mengubah"); });
        teks.addEventListener("input", function (e) {
          /* Simbol ketikan langsung diganti, kecuali di dalam tanda kutip. */
          var p = teks.selectionStart, dua = teks.value.slice(p - 2, p), satu = teks.value.charAt(p - 1);
          var baru = { "<-": "←", "<=": "≤", ">=": "≥", "<>": "≠", "!=": "≠" }[dua], panjang = 2;
          if (!baru && (satu === "*" || satu === "/")) { baru = satu === "*" ? "×" : "÷"; panjang = 1; }
          var kiri = teks.value.slice(teks.value.lastIndexOf("\n", p - 1) + 1, p);
          if (baru && e.inputType === "insertText" && (kiri.match(/"/g) || []).length % 2 === 0) { teks.setSelectionRange(p - panjang, p); ketik(baru); return; }
          berubah();
          clearTimeout(tungguGalat);
          tungguGalat = setTimeout(function () { if (w.isConnected && !s.hasil && teks.value.trim() && s.prog.galat.length) { s.tampilGalat = true; gambar(); } }, 1500);
        });
        teks.addEventListener("keydown", function (e) {
          if (e.isComposing) return;
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); main(); return; }
          if (e.key !== "Enter") return;
          /* Baris baru ikut menjorok, dan masuk satu tingkat setelah pembuka blok. */
          var awalBaris = teks.value.lastIndexOf("\n", teks.selectionStart - 1) + 1, kiri = teks.value.slice(awalBaris, teks.selectionStart);
          var buka = /^\s*(JIKA|SELAIN|UNTUK|SELAMA)\b/i.test(kiri);
          e.preventDefault(); ketik("\n" + kiri.match(/^\s*/)[0] + (buka ? (sempit.matches ? "  " : "    ") : ""));
        });
        el("sim-masukan").addEventListener("input", function (e) { s.masukan[e.target.getAttribute("data-masukan")] = e.target.value; berubah(); });
        el("sim-masukan").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); main(); } });
        el("sim-program").addEventListener("change", function (e) { var p = daftar.filter(function (x) { return x.id === e.target.value; })[0], t = simpanan(p.id) || {}; muat(p, t.kode, t.masukan); });
        w.addEventListener("keydown", function (e) {
          if (e.target.closest("input, textarea, select, #sim-keluar") || e.altKey || e.ctrlKey || e.metaKey) return;
          if (e.key === "ArrowRight") { e.preventDefault(); if (!(s.hasil && s.k === s.hasil.rekam.length - 1)) aksi("maju"); }
          else if (e.key === "ArrowLeft") { e.preventDefault(); aksi("mundur"); }
        });
        function ubahLebar() { if (!w.isConnected) { sempit.removeEventListener("change", ubahLebar); return; } gambar(); }
        sempit.addEventListener("change", ubahLebar);

        var t = simpanan(awal.id) || {}; muat(awal, t.kode, t.masukan);
      }
    };
  });
})();
