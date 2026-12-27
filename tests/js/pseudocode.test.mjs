/* Tes penerjemah pseudocode. Jalankan: npm run test:js (tanpa npm install). */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const baca = (f) => readFileSync(new URL('../../public/' + f, import.meta.url), 'utf8');
const window = {};
const konteks = vm.createContext({ window, get LK() { return window.LK; } });
vm.runInContext(baca('data/contoh.js'), konteks);
vm.runInContext(baca('js/pseudocode.js'), konteks);
const LK = Object.assign(window.LK, { data: window.LOGIKAKU_DATA });
const P = LK.pseudo;

const jalan = (kode, masukan) => P.jalankan(P.susun(kode), masukan);
const keluar = (kode, masukan) => {
  const h = jalan(kode, masukan);
  assert.equal(h.galat, null, h.galat && h.galat.pesan);
  return [...h.keluaran];
};
const galat = (kode, masukan) => {
  const g = jalan(kode, masukan).galat;
  assert.ok(g, 'seharusnya galat: ' + kode);
  return g;
};

/* ---------- Contoh dari materi ---------- */
const contohMateri = (judul, n) => LK.data.materi[n].find((x) => x.judul === judul).kode;

test('semua contoh kode materi Modul 8 sampai 10 bisa dijalankan', () => {
  assert.deepEqual(keluar(contohMateri('Apa itu pseudocode?', 8), { nama: 'Sari' }), ['Halo, Sari']);
  assert.deepEqual(keluar(contohMateri('Variabel dan penugasan', 8)), ['5']);
  const telusur = contohMateri('Menelusuri nilai variabel', 8).split('\n').map((b) => b.replace(/^\d+\s+/, '').split(/\s{3,}/)[0]).join('\n');
  assert.deepEqual(keluar(telusur), ['10']);
  const lulus = contohMateri('JIKA dan SELAIN ITU', 9);
  assert.deepEqual(keluar('BACA nilai\n' + lulus, { nilai: '70' }), ['Lulus']);
  assert.deepEqual(keluar('BACA nilai\n' + lulus, { nilai: '69,5' }), ['Belum lulus']);
  const predikat = 'BACA nilai\n' + contohMateri('Percabangan bertingkat', 9) + '\nTULIS predikat';
  for (const [n, p] of [['90', 'A'], ['85', 'B'], ['70', 'C'], ['65', 'D']]) assert.deepEqual(keluar(predikat, { nilai: n }), [p]);
  assert.deepEqual(keluar(contohMateri('Perulangan UNTUK', 10)), ['1', '2', '3']);
  assert.deepEqual(keluar(contohMateri('Perulangan SELAMA', 10)), ['1', '2', '3']);
  assert.deepEqual(keluar(contohMateri('Akumulator dalam perulangan', 10).replace(/\s{3,}keluaran: 10/, '')), ['10']);
});

test('jawaban kuis tentang menelusuri kode cocok dengan simulator', () => {
  assert.deepEqual(keluar('a ← 2\nb ← 5\na ← a + b\nb ← a − 1\nTULIS b'), ['6']);
  const h = jalan('x ← 10\nSELAMA x > 0 LAKUKAN\nx ← x − 3\nSELESAI SELAMA');
  assert.equal(h.rekam.filter((r) => r.b === 1 && r.syarat).length, 4);
});

test('semua program contoh simulator jalan tanpa galat', () => {
  assert.ok(LK.data.simulator.length >= 6);
  for (const s of LK.data.simulator) {
    if (!s.kode) continue;
    const h = jalan(s.kode, s.masukan);
    assert.equal(h.galat, null, s.id);
    assert.ok(h.keluaran.length, s.id);
    assert.equal(P.rapikan(s.kode), s.kode, s.id);
  }
});

/* ---------- Nilai dan hitungan ---------- */
test('hitungan, urutan operator, dan angka desimal', () => {
  const T = (e) => keluar('TULIS ' + e)[0];
  assert.equal(T('2 + 3 × 4'), '14');
  assert.equal(T('(2 + 3) × 4'), '20');
  assert.equal(T('7 mod 2'), '1');
  assert.equal(T('−7 mod 3'), '2');
  assert.equal(T('7 ÷ 2'), '3,5');
  assert.equal(T('0,1 + 0.2'), '0,3');
  assert.equal(T('10 − 4 − 3'), '3');
  assert.equal(T('2 − 5'), '−3');
  assert.equal(T('"n: " + 3 + 4'), 'n: 34');
  assert.equal(T('0,1 + 0,2 = 0,3'), 'T');
  assert.equal(T('1 > 2 OR NOT 3 = 4 AND 2 ≤ 2'), 'T');
  assert.equal(T('"a" = "a"'), 'T');
});

test('AND dan OR berhenti begitu hasilnya pasti', () => {
  assert.deepEqual(keluar('x ← 0\nTULIS x ≠ 0 AND 10 ÷ x > 1'), ['F']);
});

test('ketikan keyboard dirapikan tanpa menyentuh isi teks', () => {
  assert.equal(P.rapikan('jika a <= 3 and b <> 2 maka\n  tulis "a <= b * jika"\nx <- 6 / 2 * 3'), 'JIKA a ≤ 3 AND b ≠ 2 MAKA\n  TULIS "a <= b * jika"\nx ← 6 ÷ 2 × 3');
  assert.deepEqual(keluar('total <- 2 * 3\ntulis total'), ['6']);
});

/* ---------- Rekaman langkah ---------- */
const GENAP = 'BACA n\ngenap ← 0\nUNTUK i ← 1 SAMPAI n\n  JIKA i mod 2 = 0 MAKA\n    genap ← genap + 1\n    TULIS i\n  SELESAI JIKA\nSELESAI UNTUK\nTULIS "Genap: " + genap';
test('rekaman sama dengan rancangan: 18 langkah, langkah 13 mengubah genap 1 jadi 2', () => {
  const h = jalan(GENAP, { n: '5' });
  assert.equal(h.rekam.length, 18);
  const r = h.rekam[12];
  assert.deepEqual([r.b, r.ubah, r.lama, r.v.genap, r.v.i], [4, 'genap', 1, 2, 4]);
  assert.equal(r.ket, '`1 + 1` hasilnya `2`, lalu disimpan ke `genap`.');
  assert.deepEqual([...h.keluaran], ['2', '4', 'Genap: 2']);
  assert.equal(h.rekam[17].v.i, 6);
});

test('setiap perpindahan langkah memakai ruas kabel yang tersambung', () => {
  const acak = [
    [GENAP, { n: '5' }],
    ['BACA x\nJIKA x > 5 MAKA\nTULIS 1\nSELAIN JIKA x > 3 MAKA\nJIKA x = 4 MAKA\nSELESAI JIKA\nSELAIN JIKA x > 2 MAKA\nSELAIN ITU\nUNTUK i ← 1 SAMPAI 2\nSELESAI UNTUK\nSELESAI JIKA\nTULIS x'],
  ];
  const kasus = [acak[0], ...['9', '5', '4', '3', '1'].map((x) => [acak[1][0], { x }])];
  for (const [kode, m] of kasus) {
    const p = P.susun(kode), h = P.jalankan(p, m);
    assert.equal(h.galat, null);
    let di = h.rekam[0].b;
    for (const r of h.rekam.slice(1)) {
      assert.ok(r.jalur.length, 'tidak ada kabel ke baris ' + (r.b + 1));
      for (const id of r.jalur) {
        const u = p.ruas[id];
        assert.ok(u, id);
        if (u.a === di) di = u.z; else { assert.ok(u.j === 'balik' && u.z === di, `${id} tidak tersambung dari baris ${di + 1}`); di = u.a; }
      }
      assert.equal(di, r.b);
    }
  }
});

test('UNTUK yang nilai awalnya sudah lewat tidak berputar', () => {
  assert.deepEqual(keluar('UNTUK i ← 5 SAMPAI 1\nTULIS i\nSELESAI UNTUK\nTULIS "habis"'), ['habis']);
});

/* ---------- Batas ---------- */
test('perulangan tanpa akhir berhenti di langkah 1.000 dan menyebut penyebabnya', () => {
  const h = jalan('n ← 1\nSELAMA n ≤ 3 LAKUKAN\nTULIS n\nSELESAI SELAMA');
  assert.equal(h.rekam.length, 1000);
  assert.equal(h.keluaran.length, 499);
  assert.ok(h.galat.sekring);
  assert.equal(h.galat.baris, 1);
  assert.match(h.galat.pesan, /tidak ada baris di dalamnya yang mengubah `n`/);
});

test('sekring tidak menuduh "tidak ada yang mengubah" kalau variabelnya memang diubah', () => {
  const g = galat('n ← 1\nSELAMA n > 0 LAKUKAN\nJIKA n > 5 MAKA\nn ← n + 1\nSELAIN ITU\nn ← n + 2\nSELESAI JIKA\nSELESAI SELAMA');
  assert.ok(g.sekring);
  assert.doesNotMatch(g.pesan, /tidak ada baris/);
  assert.match(galat('SELAMA 1 = 1 LAKUKAN\nx ← 1\nSELESAI SELAMA').pesan, /tidak memakai variabel/);
  assert.match(galat('UNTUK i ← 1 SAMPAI 5000\nTULIS i\nSELESAI UNTUK').pesan, /UNTUK di baris 1 .*Kecilkan/);
  /* Perulangan luar yang macet disebut, bukan perulangan dalam yang sehat. */
  assert.equal(galat('a ← 1\nSELAMA a = 1 LAKUKAN\nb ← 0\nSELAMA b < 3 LAKUKAN\nb ← b + 1\nSELESAI SELAMA\nSELESAI SELAMA').baris, 1);
});

test('program 1.000 langkah pas masih selesai', () => {
  /* 1 isi + 499 putaran x 2 langkah + 1 pengecekan terakhir = 1.000 */
  const h = jalan('n ← 1\nSELAMA n < 500 LAKUKAN\nn ← n + 1\nSELESAI SELAMA');
  assert.equal(h.galat, null);
  assert.equal(h.rekam.length, 1000);
  assert.ok(jalan('n ← 1\nSELAMA n < 500 LAKUKAN\nn ← n + 1\nSELESAI SELAMA\nTULIS n').galat.sekring);
});

test('teks dan angka tidak bisa membengkak', () => {
  assert.match(galat('t ← "abcdefghij"\nSELAMA 1 = 1 LAKUKAN\nt ← t + t\nSELESAI SELAMA').pesan, /terlalu panjang/);
  assert.match(galat('t ← 10\nSELAMA 1 = 1 LAKUKAN\nt ← t × t\nSELESAI SELAMA').pesan, /terlalu besar/);
  assert.match(galat(Array(61).fill('TULIS 1').join('\n')).pesan, /60 baris/);
});

test('kode siswa tidak bisa menyentuh halaman', () => {
  for (const nama of ['constructor', '__proto__', 'window', 'toString']) {
    assert.match(galat('TULIS ' + nama).pesan, /belum punya nilai/);
    assert.deepEqual(keluar(nama + ' ← 5\nTULIS ' + nama + ' + 1'), ['6']);
  }
  assert.doesNotMatch(baca('js/pseudocode.js').replace(/\/\*[\s\S]*?\*\//g, ''), /\beval\b|new Function/);
});

/* ---------- Pesan galat ---------- */
const PESAN = [
  ['a ← 1\ntotal = 5', 2, /pakai ←/, 'total ← 5'],
  ['a ← 1\nTULIS total', 2, /`total` belum punya nilai/],
  ['total ← 1\nTULIS Total', 2, /huruf besar dan kecil/],
  ['JIKA 1 = 1\nTULIS 1\nSELESAI JIKA', 1, /Tambahkan MAKA/, 'JIKA 1 = 1 MAKA'],
  ['SELAMA 1 = 1\nSELESAI SELAMA', 1, /Tambahkan LAKUKAN/, 'SELAMA 1 = 1 LAKUKAN'],
  ['JIKA 1 = 1 MAKA TULIS "x"\nSELESAI JIKA', 1, /baris baru/],
  ['UNTUK i ← 1 SAMPAI 3\nTULIS i', 1, /belum ditutup/],
  ['UNTUK i ← 1 SAMPAI 3\nJIKA i = 1 MAKA\nTULIS i\nSELESAI UNTUK', 4, /seharusnya SELESAI JIKA/, 'SELESAI JIKA'],
  ['TULIS 1\nSELESAI JIKA', 2, /tidak punya pasangan/],
  ['SELAIN ITU', 1, /di dalam JIKA/],
  ['JIKA 1 = 1 MAKA\nSELAIN ITU\nSELAIN JIKA 1 = 2 MAKA\nSELESAI JIKA', 3, /bagian terakhir/],
  ['TULSI "halo"', 1, /Maksudnya TULIS\?/, 'TULIS "halo"'],
  ['TULIS "halo', 1, /belum ditutup/],
  ['nama ← "Sari"\nTULIS nama × 2', 2, /`nama` berisi teks, jadi tidak bisa dikali/],
  ['j ← 0\nTULIS 6 ÷ j', 2, /membagi dengan 0. Cek isi `j`/],
  ['BACA n', 1, /kotak Masukan `n`/],
  ['BACA', 1, /nama variabelnya/],
  ['BACA jika', 1, /kata kunci/],
  ['TULIS', 1, /apa yang mau ditampilkan/],
  ['TULIS 1 +', 1, /belum lengkap/],
  ['TULIS (1 + 2', 1, /belum ditutup/],
  ['TULIS 1 2', 1, /tidak bisa langsung ditulis/],
  ['TULIS 1 < 2 < 3', 1, /AND/],
  ['UNTUK i = 1 SAMPAI 3\nSELESAI UNTUK', 1, /tulis ←/, 'UNTUK i ← 1 SAMPAI 3'],
  ['UNTUK i ← 1\nSELESAI UNTUK', 1, /Tambahkan SAMPAI/],
  ['n ← 5\nJIKA n MAKA\nSELESAI JIKA', 2, /bernilai T atau F/],
  ['total', 1, /belum melakukan apa-apa/],
  ['TULIS 5 % 2', 1, /tidak dikenal/],
  ['', 1, /masih kosong/],
];
for (const [kode, baris, pola, perbaikan] of PESAN) {
  test('pesan galat: ' + JSON.stringify(kode), () => {
    const g = galat(kode);
    assert.equal(g.baris + 1, baris);
    assert.match(g.pesan, pola);
    if (perbaikan) {
      assert.equal(g.perbaikan.teks, perbaikan);
      /* Tombol perbaikan harus benar-benar menghilangkan galat itu. */
      const b = kode.split('\n'); b[g.baris] = g.perbaikan.teks;
      const sesudah = P.susun(b.join('\n')).galat[0];
      assert.ok(!sesudah || sesudah.pesan !== g.pesan);
    }
  });
}

test('kode sembarang tidak pernah membuat penerjemah macet', () => {
  const kata = [...P.KATA, 'x', 'n', '←', '=', '1', '"a"', '(', ')', '+', '≤', '\n', '\n', '  ', '"', '%'];
  let benih = 7;
  const acak = (m) => (benih = (benih * 48271) % 2147483647) % m;
  for (let i = 0; i < 4000; i++) {
    const kode = Array.from({ length: 1 + acak(25) }, () => kata[acak(kata.length)]).join(' ');
    const h = jalan(kode, { x: '2', n: '3' });
    assert.ok(h.rekam.length <= 1000);
    P.rapikan(kode);
  }
});
