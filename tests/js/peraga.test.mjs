/* Tes isi peraga materi: nilai rangkaian, De Morgan, dan jalur flowchart. Jalankan: npm run test:js */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const baca = (f) => readFileSync(new URL('../../public/' + f, import.meta.url), 'utf8');
const window = {};
const konteks = vm.createContext({ window, get LK() { return window.LK; } });
vm.runInContext(baca('data/contoh.js'), konteks);
vm.runInContext(baca('js/peraga.js'), konteks);
const A = window.LK.isiPeraga, materi = window.LOGIKAKU_DATA.materi;
const kolom = (nama, i = 0) => A.baris(A.RANGKAIAN[nama]).map((b) => A.huruf(A.hitung(A.RANGKAIAN[nama].papan[i], b).nilai.lampu)).join('');

test('lampu AND, OR, dan NOT sama dengan tabel di teks materinya', () => {
  for (const [nama, bagian] of [['and', 0], ['or', 1], ['not', 2]]) {
    const tabel = materi[2][bagian].kode.split('\n').slice(1).map((b) => b.trim().slice(-1)).join('');
    assert.equal(kolom(nama), tabel, nama);
    assert.equal(materi[2][bagian].peraga, nama);
  }
});

test('De Morgan: kedua rangkaian selalu sama dan hasilnya benar', () => {
  assert.equal(kolom('de-morgan-and', 0), 'FTTT');
  assert.equal(kolom('de-morgan-and', 1), 'FTTT');
  assert.equal(kolom('de-morgan-or', 0), 'FFFT');
  assert.equal(kolom('de-morgan-or', 1), 'FFFT');
});

test('kalimat penjelasan menyebut keadaan lampu yang benar di setiap baris', () => {
  for (const [nama, r] of Object.entries(A.RANGKAIAN)) {
    for (const b of A.baris(r)) assert.equal(/lampu menyala/i.test(r.ket(b)), A.hitung(r.papan[0], b).nilai.lampu, nama + JSON.stringify(b));
  }
});

test('flowchart: Input, Output, dan Tampilkan memakai jajar genjang', () => {
  for (const d of Object.values(A.ALUR)) {
    for (const s of d.simpul) assert.equal(s.bentuk === 'io', /^(Input|Output|Tampilkan)/.test([].concat(s.label)[0]), String(s.label));
  }
});

test('flowchart: jalur mengikuti panah, dari Mulai sampai Selesai', () => {
  const jalan = (d, v) => {
    const l = d.jalan(v);
    assert.equal(l[0].s, 'mulai'); assert.equal(l.at(-1).s, 'selesai');
    for (let i = 1; i < l.length; i++) assert.ok(d.jalur.some((j) => j.dari === l[i - 1].s && j.ke === l[i].s), `${l[i - 1].s} ke ${l[i].s}`);
    return l.map((x) => x.keluar).filter(Boolean).join();
  };
  assert.equal(jalan(A.ALUR.luas, { panjang: 5, lebar: 3 }), '15');
  for (const [n, hasil] of [[65, 'Belum lulus'], [69, 'Belum lulus'], [70, 'Lulus'], [100, 'Lulus'], [0, 'Belum lulus']]) assert.equal(jalan(A.ALUR.lulus, { nilai: n }), hasil, String(n));
});

test('flowchart Modul 7 di materi tidak membocorkan jawaban latihannya', () => {
  const latihan = window.LOGIKAKU_DATA.latihan.flowchart.blok.find((b) => b.bentuk === 'keputusan').label;
  for (const d of Object.values(A.ALUR)) assert.ok(!d.simpul.some((s) => s.label === latihan));
});

test('masukan flowchart hanya menerima bilangan bulat', () => {
  for (const t of ['', ' ', 'abc', '2,5', '1e3', '1234567']) assert.equal(A.bulat(t, -999999), null, t);
  assert.equal(A.bulat(' 12 ', 1), 12); assert.equal(A.bulat('−3', -999999), -3); assert.equal(A.bulat('0', 1), null);
  assert.equal(A.bulat('100', 0, 100), 100); assert.equal(A.bulat('101', 0, 100), null);
});
