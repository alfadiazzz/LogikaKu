import { execFileSync } from 'node:child_process';
import { test, expect } from '@playwright/test';

/* Kunci kuis tidak dikirim ke browser, jadi tes membacanya langsung dari config server. */
const KUNCI = JSON.parse(execFileSync('php', ['-r', 'echo json_encode((require "config/kuis.php")["kunci"]);'], { encoding: 'utf8' }));

/* Sama dengan GURU_KODE_UNDANGAN saat menyalakan server uji (lihat CONTRIBUTING.md). */
const KODE_GURU = 'kode-uji-lokal';

const LEBAR = [1440, 390];
const TEMA = ['terang', 'gelap'];

async function setelTema(page, tema) {
  await page.addInitScript((t) => {
    localStorage.setItem('logikaku-pengaturan', JSON.stringify({ tema: t, teks: 'normal', gerak: 'kurang' }));
    sessionStorage.setItem('lk-intro', '1');
  }, tema);
}

async function cekBebasGulirSamping(page, label) {
  const hasil = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    lebar: window.innerWidth,
  }));
  expect(hasil.scroll, `Gulir samping terdeteksi di ${label}`).toBeLessThanOrEqual(hasil.lebar + 1);
}

test.describe('Tampilan publik (1440 & 390 px, terang & gelap)', () => {
  for (const lebar of LEBAR) {
    for (const tema of TEMA) {
      test(`Layar publik bebas galat & gulir samping (${lebar}px, ${tema})`, async ({ page }) => {
        const galat = [];
        page.on('pageerror', (e) => galat.push(String(e)));
        page.on('console', (m) => {
          /* GET /api/saya memang mengembalikan 401 untuk tamu sebelum masuk. */
          if (m.type() === 'error' && !m.text().includes('401 (Unauthorized)')) galat.push(m.text());
        });

        await setelTema(page, tema);
        await page.setViewportSize({ width: lebar, height: 900 });

        for (const rute of ['#/landing', '#/masuk', '#/daftar', '#/lupa-sandi', '#/cek-email']) {
          await page.goto('/' + rute, { waitUntil: 'networkidle' });
          await page.waitForSelector('#akar h1');
          await cekBebasGulirSamping(page, `${rute} (${lebar}px, ${tema})`);
        }

        expect(galat, 'Galat konsol/JS ditemukan').toEqual([]);
      });
    }
  }
});

test('Tombol mata kata sandi dan ganti tema bekerja di halaman Masuk', async ({ page }) => {
  await setelTema(page, 'gelap');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/masuk', { waitUntil: 'networkidle' });

  const inputSandi = page.locator('#sandi');
  const tombolMata = page.locator('[data-mata="sandi"]');

  await inputSandi.fill('Rahasia123');
  await expect(inputSandi).toHaveAttribute('type', 'password');

  await tombolMata.click();
  await expect(inputSandi).toHaveAttribute('type', 'text');
  await expect(tombolMata).toHaveAttribute('aria-pressed', 'true');

  await tombolMata.click();
  await expect(inputSandi).toHaveAttribute('type', 'password');
  await expect(tombolMata).toHaveAttribute('aria-pressed', 'false');

  const temaSebelum = await page.locator('html').getAttribute('data-theme');
  await page.locator('[data-aksi="ganti-tema"]').first().click();
  const temaSesudah = await page.locator('html').getAttribute('data-theme');
  expect(temaSesudah).not.toBe(temaSebelum);
});

test('Alur siswa lengkap: daftar, cek layar berakun, dan kerjakan kuis Modul 1', async ({ page }) => {
  const galat = [];
  page.on('pageerror', (e) => galat.push(String(e)));
  page.on('console', (m) => {
    /* GET /api/saya memang mengembalikan 401 sebelum siswa mendaftar. */
    if (m.type() === 'error' && !m.text().includes('401 (Unauthorized)')) galat.push(m.text());
  });

  await setelTema(page, 'terang');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/daftar', { waitUntil: 'networkidle' });

  const emailUnik = `uji.${Date.now()}@siswa.logikaku.test`;
  await page.fill('#nama', 'Siswa Uji');
  await page.fill('#email', emailUnik);
  await page.fill('#sandi', 'sandi1234');
  await page.locator('button[type="submit"]').click();

  await expect(page).toHaveURL(/#\/beranda/);
  await page.waitForSelector('#akar h1');

  for (const lebar of LEBAR) {
    await page.setViewportSize({ width: lebar, height: 900 });
    for (const rute of ['#/beranda', '#/modul/1/materi', '#/modul/1/latihan', '#/rekap', '#/profil', '#/pengaturan']) {
      await page.goto('/' + rute, { waitUntil: 'networkidle' });
      await page.waitForSelector('#akar h1');
      await cekBebasGulirSamping(page, `${rute} (${lebar}px)`);
    }
  }

  /* Kerjakan 10 soal Kuis Modul 1 (yang diacak) dengan jawaban benar, lalu pastikan server menyimpan 10/10. */
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/modul/1/kuis', { waitUntil: 'networkidle' });
  await expect(page.locator('#soal-teks')).toBeVisible();
  for (let i = 0; i < 10; i++) {
    const teksBenar = await page.evaluate((kunci) => {
      const soalTeks = document.getElementById('soal-teks').textContent.trim();
      const q = window.LOGIKAKU_DATA.kuis[1].find((x) => x.soal === soalTeks);
      return q ? q.opsi[kunci[q.id]] : null;
    }, KUNCI[1]);
    expect(teksBenar, `Soal tidak ditemukan di data modul 1 pada nomor ${i + 1}`).toBeTruthy();
    const indeksTampil = await page.evaluate((target) => {
      const tombol = Array.from(document.querySelectorAll('[data-opsi]'));
      return tombol.findIndex((b) => b.querySelector('.opsi-label').textContent.replace(/^[A-D]\.\s*/, '').trim() === target);
    }, teksBenar);
    expect(indeksTampil).toBeGreaterThanOrEqual(0);
    await page.locator(`[data-opsi="${indeksTampil}"]`).click();
    await page.locator('[data-aksi="cek"]').click();
    await page.locator('[data-aksi="lanjut"]').click();
  }

  await expect(page).toHaveURL(/#\/modul\/1\/hasil/);
  await expect(page.locator('#akar h2').first()).toContainText('10 dari 10 soal benar');
  const dataSaya = await page.evaluate(async () => {
    const r = await fetch('/api/saya', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
    return r.json();
  });
  expect(dataSaya.progres['1'].terbaik).toBe(10);
  expect(dataSaya.progres['1'].langkah).toBe(3);

  /* Baru lulus 1 modul: sertifikat tetap terkunci. Setelah 9 modul lain lulus, sertifikat tampil dan bisa diunduh. */
  await page.goto('/#/sertifikat', { waitUntil: 'networkidle' });
  await expect(page.locator('#akar h1')).toContainText('Sertifikat terbuka setelah 10 LED menyala');
  await page.evaluate(async (kunci) => {
    for (let n = 2; n <= 10; n++) {
      const { soal } = await window.LK.mulaiKuis(n);
      const r = await window.LK.kirimKuis(n, Object.fromEntries(soal.map((id) => [id, kunci[n][id]])));
      if (!r.ok) throw new Error(`Kuis modul ${n} ditolak: ${r.pesan}`);
    }
  }, KUNCI);
  for (const lebar of LEBAR) {
    await page.setViewportSize({ width: lebar, height: 900 });
    await page.goto('/#/rekap');
    await page.goto('/#/sertifikat', { waitUntil: 'networkidle' });
    await expect(page.locator('.sertifikat-kertas')).toBeVisible();
    await cekBebasGulirSamping(page, `#/sertifikat (${lebar}px)`);
  }
  const [unduhan] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('[data-aksi="unduh-png"]').click(),
  ]);
  expect(unduhan.suggestedFilename()).toMatch(/^Sertifikat-LogikaKu-.*\.png$/);

  /* Pastikan Service Worker PWA aktif & siap untuk mode offline. */
  const swStatus = await page.evaluate(async () => {
    const res = await fetch('/sw.js');
    const reg = await navigator.serviceWorker.ready;
    return { status: res.status, active: !!reg.active };
  });
  expect(swStatus.status).toBe(200);
  expect(swStatus.active).toBe(true);

  /* Cek Dasbor Guru (mode tinjauan ?demo=kelas) di 1440px & 390px bebas gulir samping. */
  for (const lebar of LEBAR) {
    await page.setViewportSize({ width: lebar, height: 900 });
    await page.goto('/#/guru?demo=kelas', { waitUntil: 'networkidle' });
    await expect(page.locator('.g-tabel')).toBeVisible();
    await cekBebasGulirSamping(page, `#/guru?demo=kelas (${lebar}px)`);
  }
  expect(galat, 'Galat konsol/JS ditemukan').toEqual([]);
});

/* Daftar siswa baru lewat layar Daftar, lalu berhenti di Beranda. */
async function daftarSiswa(page) {
  await setelTema(page, 'terang');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/daftar', { waitUntil: 'networkidle' });
  await page.fill('#nama', 'Siswa Uji');
  await page.fill('#email', `uji.${Date.now()}.${Math.floor(Math.random() * 1e6)}@siswa.logikaku.test`);
  await page.fill('#sandi', 'sandi1234');
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/beranda/);
}

/* Jawab semua soal: `jumlahBenar` soal pertama yang tampil benar, sisanya salah. Berhenti sebelum "Lihat hasil". */
async function jawabKuis(page, modul, jumlahBenar) {
  const total = 10, dikerjakan = [];
  await expect(page.locator('#soal-teks')).toBeVisible();
  for (let i = 0; i < total; i++) {
    dikerjakan.push(await page.evaluate((n) => window.LOGIKAKU_DATA.kuis[n].find((x) => x.soal === document.getElementById('soal-teks').textContent.trim()).id, modul));
    const indeks = await page.evaluate(([n, benar, kunci]) => {
      const teks = document.getElementById('soal-teks').textContent.trim();
      const q = window.LOGIKAKU_DATA.kuis[n].find((x) => x.soal === teks);
      const label = [...document.querySelectorAll('[data-opsi] .opsi-label')].map((b) => b.textContent.replace(/^[A-D]\.\s*/, '').trim());
      return label.findIndex((t) => (t === q.opsi[kunci[q.id]]) === benar);
    }, [modul, i < jumlahBenar, KUNCI[modul]]);
    await page.locator(`[data-opsi="${indeks}"]`).click();
    await page.locator('[data-aksi="cek"]').click();
    await expect(page.locator('.umpan-judul')).toHaveText(i < jumlahBenar ? 'Mantap, benar!' : 'Belum tepat');
    if (i < total - 1) await page.locator('[data-aksi="lanjut"]').click();
  }
  return dikerjakan;
}

test('Hasil kuis memakai nilai server, 6 benar belum membuka Modul 2', async ({ page }) => {
  await daftarSiswa(page);
  await page.goto('/#/modul/1/kuis');
  const pertama = await jawabKuis(page, 1, 6);
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page).toHaveURL(/#\/modul\/1\/hasil/);
  await expect(page.locator('#akar h1')).toContainText('Belum lulus');
  await expect(page.locator('#akar h2').first()).toContainText('6 dari 10 soal benar');
  await page.goto('/#/modul/2/kuis');
  await expect(page.locator('#akar h1')).toHaveText('Modul 2 masih terkunci');
  await expect(page.locator('#soal-teks')).toHaveCount(0);

  /* Percobaan ulang memakai 10 soal lain dari bank 20 soal, dan dinilai terhadap soal itu. */
  await page.goto('/#/modul/1/kuis');
  const kedua = await jawabKuis(page, 1, 7);
  expect(new Set(pertama).size).toBe(10);
  expect(new Set(kedua).size).toBe(10);
  expect([...kedua].sort()).not.toEqual([...pertama].sort());
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('#akar h1')).toContainText('Lulus! Modul 2 terbuka.');
  await expect(page.locator('#akar h2').first()).toContainText('7 dari 10 soal benar');
});

test('Kuis yang gagal dimulai memberi tahu siswa dan bisa dicoba lagi', async ({ page }) => {
  await daftarSiswa(page);
  await page.route('**/kuis/mulai', (r) => r.abort());
  await page.goto('/#/modul/1/kuis');
  await expect(page.locator('#kuis')).toContainText('Soal belum bisa dimuat');
  await expect(page.locator('[data-aksi="mulai"]')).toBeFocused();
  await page.unroute('**/kuis/mulai');
  await page.locator('[data-aksi="mulai"]').click();
  await expect(page.locator('#kuis')).toContainText('Soal 1 dari 10');
  await expect(page.locator('#soal-teks')).toBeFocused();
});

test('Kuis yang dibuka lagi di tab lain tidak bisa dikirim dari tab lama', async ({ page }) => {
  await daftarSiswa(page);
  await page.goto('/#/modul/1/kuis');
  const lama = await jawabKuis(page, 1, 10);
  /* Mulai ulang sampai pilihannya berbeda, supaya tes tidak bergantung pada keberuntungan. */
  await page.evaluate(async (lama) => {
    for (;;) {
      const { soal } = await window.LK.mulaiKuis(1);
      if (soal.some((id) => !lama.includes(id))) return;
    }
  }, lama);
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('#kuis')).toContainText('Percobaan ini sudah tidak berlaku');
  expect(await page.evaluate(() => window.LK.lulus(1))).toBe(false);
});

test('Kuis yang gagal terkirim tidak mengaku lulus dan bisa dikirim lagi', async ({ page }) => {
  await daftarSiswa(page);
  await page.goto('/#/modul/1/kuis');
  await jawabKuis(page, 1, 10);

  await page.route('**/api/progres/1/kuis', (r) => r.abort());
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('#kuis')).toContainText('Jawabanmu belum terkirim');
  await expect(page).toHaveURL(/#\/modul\/1\/kuis/);
  expect(await page.evaluate(() => window.LK.lulus(1))).toBe(false);

  await page.unroute('**/api/progres/1/kuis');
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page).toHaveURL(/#\/modul\/1\/hasil/);
  await expect(page.locator('#akar h1')).toContainText('Lulus! Modul 2 terbuka.');
});

test('Kunci kuis baru sampai setelah soalnya dijawab, dan cek yang gagal bisa diulang', async ({ page }) => {
  await daftarSiswa(page);
  await page.goto('/#/modul/1/kuis');
  const berisiKunci = () => page.evaluate(() => Object.values(window.LOGIKAKU_DATA.kuis).flat().filter((q) => 'benar' in q || 'alasan' in q).length);
  expect(await berisiKunci()).toBe(0);
  const berkas = await page.evaluate(async () => (await fetch('/data/contoh.js', { cache: 'reload' })).text());
  expect(berkas.slice(berkas.indexOf('kuis: {'))).not.toMatch(/\b(benar|alasan):/);

  await page.locator('[data-opsi="0"]').click();
  await expect(page.locator('.umpan')).toHaveCount(0);
  const [jawab] = await Promise.all([page.waitForResponse('**/kuis/periksa'), page.locator('[data-aksi="cek"]').click()]);
  const isi = await jawab.json();
  expect(Object.keys(isi).sort()).toEqual(['alasan', 'benar', 'kunci']);
  await expect(page.locator('.umpan')).toContainText(isi.alasan);
  expect(await berisiKunci()).toBe(0);

  /* Soal yang gagal diperiksa tidak dinilai dan bisa dicek lagi. */
  await page.locator('[data-aksi="lanjut"]').click();
  await page.locator('[data-opsi="1"]').click();
  await page.route('**/kuis/periksa', (r) => r.abort());
  await page.locator('[data-aksi="cek"]').click();
  await expect(page.locator('#kuis')).toContainText('Jawabanmu belum diperiksa');
  await expect(page.locator('.opsi.benar, .opsi.salah, .opsi.ditunjukkan')).toHaveCount(0);
  await expect(page.locator('[data-aksi="cek"]')).toBeFocused();

  await page.unroute('**/kuis/periksa');
  await page.locator('[data-aksi="cek"]').click();
  await expect(page.locator('#kuis')).toContainText(/Mantap, benar!|Belum tepat/);
  await expect(page.locator('[data-aksi="lanjut"]')).toBeFocused();
});

test('Nilai palsu dari konsol browser tidak meluluskan modul', async ({ page }) => {
  await daftarSiswa(page);
  const status = await page.evaluate(async (kunci) => {
    const skor = await window.LK.api.kirim('POST', '/progres/1/kuis', { benar: 10, total: 10, lulus: true });
    const jawaban = Object.fromEntries(Object.entries(kunci).slice(0, 10));
    const lompat = await window.LK.api.kirim('POST', '/progres/5/kuis', { jawaban });
    return [skor.status, lompat.status];
  }, KUNCI[5]);
  expect(status).toEqual([422, 403]);
  const saya = await page.evaluate(async () => (await window.LK.api.kirim('GET', '/saya')).data);
  expect(Object.keys(saya.progres)).toEqual([]);
});

/* Progres modul menurut server, bukan menurut tampilan. */
async function progresServer(page) {
  return page.evaluate(async () => (await window.LK.api.kirim('GET', '/saya')).data.progres);
}

test('Progres saat offline dikirim setelah online lagi', async ({ page, context }) => {
  await daftarSiswa(page);
  await context.setOffline(true);
  await expect(page.locator('.banner')).toContainText('progresmu dikirim saat online lagi');
  await page.evaluate(() => { location.hash = '#/modul/1/materi?bagian=3'; });
  await page.getByRole('button', { name: 'Mulai Latihan' }).click();
  await expect(page).toHaveURL(/#\/modul\/1\/latihan/);

  await context.setOffline(false);
  await expect.poll(async () => (await progresServer(page))['1']?.langkah).toBe(1);
  await page.reload({ waitUntil: 'networkidle' });
  expect(await page.evaluate(() => window.LK.langkahModul(1))).toBe(1);
});

test('Progres yang belum terkirim bertahan setelah halaman dimuat ulang', async ({ page }) => {
  await daftarSiswa(page);
  await page.route('**/api/progres/1/langkah', (r) => r.abort());
  await page.evaluate(() => window.LK.setLangkah(1, 2));
  await page.reload({ waitUntil: 'networkidle' });
  expect(await page.evaluate(() => window.LK.langkahModul(1))).toBe(2);
  expect(await progresServer(page)).toEqual({});

  await page.unroute('**/api/progres/1/langkah');
  await page.reload({ waitUntil: 'networkidle' });
  await expect.poll(async () => (await progresServer(page))['1']?.langkah).toBe(2);
});

test('Progres tertunda tidak terkirim ke akun siswa lain di perangkat yang sama', async ({ page }) => {
  await daftarSiswa(page);
  await page.route('**/api/progres/1/langkah', (r) => r.abort());
  await page.evaluate(() => window.LK.setLangkah(1, 1));
  await page.evaluate(() => window.LK.api.kirim('POST', '/keluar'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.unroute('**/api/progres/1/langkah');

  await daftarSiswa(page);
  await page.reload({ waitUntil: 'networkidle' });
  expect(await page.evaluate(() => window.LK.langkahModul(1))).toBe(0);
  expect(await progresServer(page)).toEqual({});
});

test('?demo tidak memberi sertifikat atau kelulusan palsu ke siswa', async ({ page }) => {
  await daftarSiswa(page);
  await page.goto('/#/sertifikat?demo=lulus');
  await expect(page.locator('#akar h1')).toContainText('Sertifikat terbuka setelah 10 LED menyala');
  await expect(page.locator('[data-aksi="unduh-png"]')).toHaveCount(0);

  await page.goto('/#/modul/1/hasil?demo=lulus');
  await expect(page).toHaveURL(/#\/modul\/1\/kuis/);
  await page.goto('/#/modul/4/hasil?demo=lulus');
  await expect(page).toHaveURL(/#\/modul\/4\/kuis/);
  await expect(page.locator('#akar')).not.toContainText('Lulus!');

  /* Kuis dengan ?demo berjalan seperti kuis biasa: mulai dari soal 1, tanpa jawaban yang sudah terisi. */
  await page.goto('/#/modul/1/kuis?demo=benar');
  await expect(page.locator('#kuis')).toContainText('Soal 1 dari 10');
  await expect(page.locator('[data-opsi][aria-checked="true"]')).toHaveCount(0);

  await page.goto('/#/layar');
  await expect(page.locator('#akar h1')).toHaveText('Halaman tidak ditemukan');
  await expect(page.locator('a[href*="demo=lulus"]')).toHaveCount(0);
});

test('Mode demo tanpa server: tinjauan tetap jalan, sertifikatnya bertanda contoh', async ({ page }) => {
  /* Sama dengan pages.yml: baris "mode-server" dibuang dari halaman, dan kunci kuis ditempel ke contoh.js. */
  const kunciDemo = execFileSync('php', ['tools/kunci_demo.php'], { encoding: 'utf8' });
  await page.route('**/data/contoh.js', async (r) => {
    const asli = await r.fetch();
    await r.fulfill({ response: asli, body: (await asli.text()) + kunciDemo });
  });
  await page.route('**/', async (r) => {
    const asli = await r.fetch();
    await r.fulfill({ response: asli, body: (await asli.text()).split('\n').filter((b) => !b.includes('mode-server')).join('\n') });
  });
  await setelTema(page, 'terang');
  await page.goto('/#/sertifikat?demo=lulus');
  expect(await page.evaluate(() => window.LK.server)).toBe(false);
  await page.evaluate(() => { window.LK.daftarBaru('Budi', 'budi@siswa.logikaku.test'); window.LK.muatUlang(); });
  await expect(page.locator('.sk-nama')).toHaveText('Dimas');
  await expect(page.locator('.sk-meta')).toContainText('CONTOH');

  await page.goto('/#/modul/4/hasil?demo=lulus');
  await expect(page.locator('#akar h1')).toContainText('Lulus! Modul 5 terbuka.');
  await expect(page.locator('#akar h2').first()).toContainText('8 dari 10 soal benar');
  await page.goto('/#/modul/1/kuis?demo=benar');
  await expect(page.locator('#kuis')).toContainText('Mantap, benar!');

  /* Kuis biasa di mode demo: 10 soal acak dari bank, diperiksa di browser dengan kunci yang ditempel. */
  await page.goto('/#/modul/4/kuis');
  const pertama = await jawabKuis(page, 4, 7);
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('#akar h1')).toContainText('Lulus! Modul 5 terbuka.');
  await page.goto('/#/modul/4/kuis');
  const kedua = await jawabKuis(page, 4, 3);
  expect([...kedua].sort()).not.toEqual([...pertama].sort());
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('#akar h2').first()).toContainText('3 dari 10 soal benar');
});

test('Materi dan latihan memakai simbol yang benar', async ({ page }) => {
  await daftarSiswa(page);

  /* Menampilkan hasil adalah output, jadi bloknya jajar genjang (Modul 7: Simbol flowchart). */
  await page.goto('/#/modul/7/latihan?paksa=1');
  for (const id of ['genap', 'ganjil']) await expect(page.locator(`[data-blok="${id}"] .fc`)).toHaveClass(/fc-io/);
  await page.goto('/#/modul/9/latihan?paksa=1');
  await expect(page.locator('#diagram-cabang .cabang-kolom .fc-io')).toHaveCount(2);

  /* Gambar di bagian OR harus gerbang OR, bukan AND. */
  await page.goto('/#/modul/2/materi?bagian=2&paksa=1');
  await expect(page.locator('.gerbang-mini:visible')).toHaveText('OR');
});

test('Alur Guru: daftar guru, buat kelas, dan tampilkan kode gabung', async ({ page }) => {
  await setelTema(page, 'terang');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/daftar', { waitUntil: 'networkidle' });

  await page.locator('[data-segmen="peran"] button[data-nilai="guru"]').click();
  await page.fill('#nama', 'Bu Sari');
  await page.fill('#email', `guru.${Date.now()}@siswa.logikaku.test`);
  await page.fill('#sandi', 'sandiguru123');

  /* Tanpa kode undangan yang benar, akun guru tidak dibuat. */
  await page.fill('#kode-guru', 'kode-salah');
  await page.locator('button[type="submit"]').click();
  await expect(page.locator('.ringkasan-galat')).toContainText('Kode undangan guru belum cocok');
  await page.fill('#kode-guru', KODE_GURU);
  await page.locator('button[type="submit"]').click();

  await expect(page).toHaveURL(/#\/guru/);
  await page.locator('[data-aksi="buat-kelas"]').click();
  await page.fill('#nama-kelas', 'X TKJ 1');
  await page.locator('.modal button[type="submit"]').click();

  await expect(page.locator('#judul-kelas')).toContainText('X TKJ 1');
  await expect(page.locator('.g-kode')).toContainText('Kode: LK-');
});

test('Alur kelas: siswa menyetujui data yang terlihat, guru mengelola kelas, siswa keluar', async ({ browser }) => {
  test.setTimeout(90000);
  const cap = Date.now();
  const daftar = async (lebar, peran, nama) => {
    const page = await (await browser.newContext({ viewport: { width: lebar, height: 844 } })).newPage();
    await setelTema(page, 'terang');
    await page.goto('/#/daftar', { waitUntil: 'networkidle' });
    await page.locator(`[data-segmen="peran"] button[data-nilai="${peran}"]`).click();
    if (peran === 'guru') await page.fill('#kode-guru', KODE_GURU);
    await page.fill('#nama', nama);
    await page.fill('#email', `${nama.replace(/\W/g, '').toLowerCase()}.${cap}@siswa.logikaku.test`);
    await page.fill('#sandi', 'sandiuji12345');
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(peran === 'guru' ? /#\/guru/ : /#\/beranda/);
    return page;
  };
  const buatKelas = async (page, nama) => {
    await page.locator('[data-aksi="buat-kelas"]').click();
    await page.fill('#nama-kelas', nama);
    await page.locator('.modal button[type="submit"]').click();
    await expect(page.locator('#judul-kelas')).toHaveText(nama);
  };

  /* Guru di HP: nama kelas panjang tidak melebarkan halaman. */
  const guru = await daftar(390, 'guru', 'Bu Sari');
  await buatKelas(guru, 'XRekayasaPerangkatLunakTanpaSpasiSamaSekaliGanjil2026');
  await buatKelas(guru, 'X Rekayasa Perangkat Lunak 1 Ganjil 2026/2027');
  await expect(guru.locator('#pilih-kelas')).toBeVisible();
  await cekBebasGulirSamping(guru, 'Dasbor Guru dengan nama kelas panjang (390px)');
  const kode = (await guru.locator('.g-kode').textContent()).replace('Kode: ', '');

  const siswa = await daftar(1440, 'siswa', 'Alya');
  const isiKode = async (k) => {
    await siswa.goto('/#/profil');
    await siswa.fill('#kode-kelas', k);
    await siswa.locator('#form-gabung-kelas button[type="submit"]').click();
  };

  /* Batal di jendela persetujuan berarti tidak bergabung. */
  await isiKode(kode);
  await expect(siswa.locator('.modal')).toContainText('Bu Sari');
  await expect(siswa.locator('.modal')).toContainText('alamat emailmu');
  await siswa.locator('.modal [data-aksi="batal"]').click();
  await expect(siswa.locator('.modal')).toHaveCount(0);
  await expect(siswa.locator('.g-kelas-siswa')).toHaveCount(0);

  await isiKode(kode);
  await siswa.locator('.modal [data-aksi="lanjut"]').click();
  await expect(siswa.locator('.g-kelas-siswa')).toContainText('Guru: Bu Sari');

  await isiKode(kode);
  await expect(siswa.locator('.ringkasan-galat')).toContainText('Kamu sudah bergabung');

  /* Guru melihat siswa yang belum mulai, lalu mengganti nama dan kode. */
  await guru.reload({ waitUntil: 'networkidle' });
  await expect(guru.locator('.g-tabel tbody')).toContainText('Belum mulai');
  await expect(guru.locator('.g-ringkasan')).toContainText('0/1');
  await guru.locator('[data-aksi="kelola"]').click();
  await guru.fill('#nama-kelas', 'X RPL 1');
  await guru.locator('.modal button[type="submit"]').click();
  await expect(guru.locator('#judul-kelas')).toHaveText('X RPL 1');
  await guru.locator('[data-aksi="kelola"]').click();
  await guru.locator('.modal [data-aksi="ganti-kode"]').click();
  await guru.locator('.modal [data-aksi="lanjut"]').click();
  await expect(guru.locator('.g-kabar')).toContainText('Kode kelas diganti');
  const kodeBaru = (await guru.locator('.g-kode').textContent()).replace('Kode: ', '');
  expect(kodeBaru).not.toBe(kode);

  /* Siswa keluar, kode lama ditolak, kode baru diterima. */
  await siswa.reload({ waitUntil: 'networkidle' });
  await siswa.locator('[data-aksi="keluar-kelas"]').click();
  await siswa.locator('.modal [data-aksi="lanjut"]').click();
  await expect(siswa.locator('.g-kelas-siswa')).toHaveCount(0);
  await isiKode(kode);
  await expect(siswa.locator('.ringkasan-galat')).toContainText('Kode kelas tidak ditemukan');
  await isiKode(kodeBaru);
  await siswa.locator('.modal [data-aksi="lanjut"]').click();
  await expect(siswa.locator('.g-kelas-siswa')).toHaveCount(1);

  await guru.reload({ waitUntil: 'networkidle' });
  await guru.locator('[data-aksi="keluarkan"]').click();
  await guru.locator('.modal [data-aksi="lanjut"]').click();
  await expect(guru.locator('.g-kabar')).toContainText('Alya dikeluarkan');
  await expect(guru.locator('.g-tabel tbody')).toContainText('Belum ada siswa');
  await siswa.reload({ waitUntil: 'networkidle' });
  await expect(siswa.locator('.g-kelas-siswa')).toHaveCount(0);
});

test('Tautan Modul, Cara Belajar, dan Tentang di navbar Landing menggulir ke bagiannya', async ({ page }) => {
  await setelTema(page, 'terang');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/landing', { waitUntil: 'networkidle' });

  for (const target of ['modul', 'cara', 'tentang']) {
    await page.locator(`.landing-tautan [data-gulir="${target}"]`).click();
    const y = await page.evaluate(() => window.scrollY);
    expect(y, `Halaman harus menggulir saat klik ${target}`).toBeGreaterThan(200);
  }
});

/* ---------- Aksesibilitas ---------- */
test('Setiap tombol punya cincin fokus saat dijelajahi dengan Tab', async ({ page }) => {
  await daftarSiswa(page);
  for (const rute of ['#/beranda', '#/modul/1/latihan', '#/modul/1/kuis', '#/profil']) {
    await page.goto('/' + rute, { waitUntil: 'networkidle' });
    await page.waitForSelector(rute.endsWith('/kuis') ? '#soal-teks' : '#akar h1');
    const tanpaCincin = [];
    let jumlah = 0;
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(20);
      const r = await page.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body || e.dataset.sudah) return null;
        e.dataset.sudah = '1';
        const s = getComputedStyle(e);
        /* Kontrol segmen memakai bayangan ke dalam karena wadahnya memotong outline. */
        const ada = (s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2 && s.outlineColor !== 'rgba(0, 0, 0, 0)') || s.boxShadow.includes('inset');
        return { ada, nama: `${e.tagName}.${e.className} ${e.textContent.trim().slice(0, 30)}` };
      });
      if (!r) break;
      jumlah++;
      if (!r.ada) tanpaCincin.push(r.nama);
    }
    expect(jumlah, `Tidak ada elemen yang bisa difokus di ${rute}`).toBeGreaterThan(0);
    expect(tanpaCincin, `Tanpa cincin fokus di ${rute}`).toEqual([]);
  }
});

test('Kuis bisa dijawab dengan panah dan hasilnya diumumkan ke pembaca layar', async ({ page }) => {
  await daftarSiswa(page);
  await page.goto('/#/modul/1/kuis', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-opsi][tabindex="0"]')).toHaveCount(1);
  await page.locator('[data-opsi="0"]').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-opsi="1"]')).toBeFocused();
  await expect(page.locator('[data-opsi="1"]')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('[data-opsi="3"]')).toBeFocused();
  await page.locator('[data-aksi="cek"]').click();
  await expect(page.locator('#pengumuman')).toContainText(/Mantap, benar!|Belum tepat/);
});

test('Tampilan HP: judul modul utuh, kolom jawaban terlihat, dan slot flowchart tidak tertutup laci', async ({ page }) => {
  await setelTema(page, 'terang');
  await daftarSiswa(page);
  await page.setViewportSize({ width: 390, height: 700 });

  for (let n = 1; n <= 10; n++) {
    await page.goto(`/#/modul/${n}/latihan?paksa`, { waitUntil: 'networkidle' });
    await expect(page.locator('.topbar-judul')).toContainText(`Modul ${n}:`);
    const terpotong = await page.locator('.topbar-judul').evaluate((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1);
    expect(terpotong, `Judul Modul ${n} terpotong di top bar`).toBe(false);
  }

  await page.goto('/#/modul/3/latihan?paksa', { waitUntil: 'networkidle' });
  const tabel = await page.locator('.tabel-wadah').evaluate((e) => [e.scrollWidth, e.clientWidth]);
  expect(tabel[0], 'Tabel janji harus muat tanpa digulir ke samping').toBeLessThanOrEqual(tabel[1]);

  await page.goto('/#/modul/7/latihan?paksa', { waitUntil: 'networkidle' });
  await page.locator('[data-slotfc="s1"]').focus();
  for (const id of ['s2', 's3', 'ya', 'tidak', 's6']) {
    await page.keyboard.press('ArrowDown');
    await expect(page.locator(`[data-slotfc="${id}"]`)).toBeFocused();
    const tertutup = await page.evaluate(() => {
      const r = document.activeElement.getBoundingClientRect();
      return r.bottom > document.querySelector('.palet').getBoundingClientRect().top || r.top < document.querySelector('.topbar').getBoundingClientRect().bottom;
    });
    expect(tertutup, `Slot ${id} tertutup saat mendapat fokus`).toBe(false);
  }
});

/* ---------- Temuan ringan uji situs 24 Desember 2026 ---------- */
/* Buka tampilan yang sama dalam mode demo (siswa contoh Dimas), seperti yang terbit di GitHub Pages.
 * Dipakai untuk layar yang tidak butuh akun, karena server membatasi 10 pendaftaran per menit. */
async function modeDemo(page) {
  await setelTema(page, 'terang');
  await page.route((u) => u.pathname === '/', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).split('\n').filter((b) => !b.includes('mode-server')).join('\n') });
  });
}

test('Latihan Modul 5: pasangan yang cocok selalu sebaris', async ({ page }) => {
  await modeDemo(page);
  for (const lebar of [1440, 390, 360]) {
    await page.setViewportSize({ width: lebar, height: 900 });
    await page.goto('/#/landing');
    await page.goto('/#/modul/5/latihan?paksa', { waitUntil: 'networkidle' });
    /* Dikerjakan dari bawah supaya urutan menjawab ikut diuji. */
    for (const i of [3, 1, 0, 2]) {
      await page.locator(`[data-kiri="${i}"]`).click();
      await page.locator(`[data-kanan="${i}"]`).click();
      const beda = await page.evaluate(() => [...document.querySelectorAll('[data-kiri]:disabled')].map((k) => {
        const p = document.querySelector(`[data-kanan="${k.dataset.kiri}"]`);
        return Math.abs(k.getBoundingClientRect().top - p.getBoundingClientRect().top);
      }));
      expect(Math.max(...beda), `Pasangan tidak sebaris di ${lebar}px`).toBeLessThanOrEqual(1);
    }
    await expect(page.locator('#latihan')).toContainText('Semua pasangan cocok!');
    await page.locator('[data-aksi="ulang"]').click();
    const acak = await page.locator('[data-kanan]').evaluateAll((b) => b.map((x) => x.dataset.kanan).join(''));
    expect(acak, 'Mengulang latihan harus mengacak lagi').not.toBe('0123');
  }
});

test('Daftar layar prototype tidak tampil di mode server', async ({ page }) => {
  await setelTema(page, 'terang');
  await page.goto('/#/landing', { waitUntil: 'networkidle' });
  await expect(page.locator('a[href="#/layar"]')).toHaveCount(0);
  for (const rute of ['#/layar', '#/layar/baru', '#/layar/naik']) {
    await page.goto('/' + rute, { waitUntil: 'networkidle' });
    await expect(page.locator('#akar h1')).toHaveText('Halaman tidak ditemukan');
  }
});

test('Daftar layar prototype tetap ada di mode demo', async ({ page }) => {
  await modeDemo(page);
  await page.goto('/#/landing', { waitUntil: 'networkidle' });
  await page.locator('a[href="#/layar"]').click();
  await expect(page.locator('#akar h1')).toHaveText('Daftar layar prototype');
});

test.describe('Tanpa service worker', () => {
  /* Permintaan yang lewat service worker tidak tertangkap page.route, sehingga tes ini kadang gagal. */
  test.use({ serviceWorkers: 'block' });

  test('Cek email: tanpa alamat tidak mengaku mengirim, dan kirim ulang menunggu jawaban server', async ({ page }) => {
    await setelTema(page, 'terang');
    await page.clock.install();
    await page.goto('/#/cek-email', { waitUntil: 'networkidle' });
    await expect(page.locator('#kirim-ulang')).toHaveCount(0);
    await expect(page.locator('#utama')).not.toContainText('sudah mengirim');
    await page.getByRole('link', { name: 'Minta tautan baru' }).click();

    let status = 200;
    let jumlah = 0;
    await page.route('**/api/lupa-sandi', (r) => { jumlah++; return r.fulfill({ status, json: status === 200 ? { ok: true } : {} }); });
    await page.fill('#email', 'dimas@contoh.id');
    await page.locator('button[type="submit"]').click();
    await page.clock.runFor(1000);
    await expect(page).toHaveURL(/#\/cek-email/);
    expect(jumlah).toBe(1);

    /* Server menahan email kedua selama 60 detik (config/auth.php), jadi tombol tidak boleh aktif lebih cepat. */
    const tombol = page.locator('#kirim-ulang');
    await page.clock.runFor(50000);
    await expect(tombol).toBeDisabled();
    await page.clock.runFor(12000);
    await expect(tombol).toBeEnabled();

    status = 500;
    await tombol.click();
    await expect(page.locator('#status-ulang')).toContainText('Belum terkirim');
    await expect(tombol).toBeEnabled();
    status = 200;
    await tombol.click();
    await expect(page.locator('#status-ulang')).toContainText('tautan baru sudah dikirim');
    await expect(tombol).toBeDisabled();
    expect(jumlah).toBe(3);
  });
});

test('Nomor modul yang tidak ada menampilkan halaman 404', async ({ page }) => {
  await modeDemo(page);
  for (const rute of ['11/materi', '0/materi', '11/latihan', '11/kuis', '11/hasil']) {
    await page.goto('/#/beranda');
    await page.goto(`/#/modul/${rute}`);
    await expect(page.locator('#akar h1'), rute).toHaveText('Halaman tidak ditemukan');
  }
});

test('Rekap: modul yang sudah lulus tidak ikut ditandai perlu diulang', async ({ page }) => {
  await daftarSiswa(page);
  const kirim = (n, benar) => page.evaluate(async ([m, benar, kunci]) => {
    const { soal } = await window.LK.mulaiKuis(m);
    return window.LK.kirimKuis(m, Object.fromEntries(soal.map((id, i) => [id, i < benar ? kunci[id] : (kunci[id] + 1) % 4])));
  }, [n, benar, KUNCI[n]]);
  await kirim(1, 10);
  await kirim(1, 2);
  await kirim(2, 5);
  await page.goto('/#/rekap');
  const periksa = async () => {
    await expect(page.locator('.baris-skor').nth(0)).toContainText('Lulus');
    await expect(page.locator('.baris-skor').nth(0)).toContainText('Terakhir 2/10, terbaik 10/10');
    await expect(page.locator('.baris-skor').nth(1)).toContainText('Perlu diulang');
    await expect(page.locator('.r-ulang')).toHaveCount(1);
    await expect(page.locator('.r-ulang')).toContainText('Modul 2');
  };
  await periksa();
  await page.reload();
  await periksa();
});

test('Ubah profil punya judul utama yang mendapat fokus', async ({ page }) => {
  await modeDemo(page);
  /* Fokus pindah ke judul saat berpindah layar, bukan saat situs pertama dibuka. */
  await page.goto('/#/profil', { waitUntil: 'networkidle' });
  await page.locator('[data-aksi="ubah"]').click();
  await expect(page.locator('#akar h1')).toHaveText('Ubah profil');
  await expect(page.locator('#akar h1')).toBeFocused();
});

/* ---------- Latihan ulang soal yang salah ---------- */
/* Jawab satu soal yang sedang tampil, benar atau salah, lalu tekan Cek Jawaban. Mengembalikan teks soalnya. */
async function jawabSoalTampil(page, modul, benar) {
  await expect(page.locator('#soal-teks')).toBeVisible();
  const [soal, indeks] = await page.evaluate(([n, mauBenar, kunci]) => {
    const teks = document.getElementById('soal-teks').textContent.trim();
    const q = window.LOGIKAKU_DATA.kuis[n].find((x) => x.soal === teks);
    const label = [...document.querySelectorAll('[data-opsi] .opsi-label')].map((b) => b.textContent.replace(/^[A-D]\.\s*/, '').trim());
    return [teks, label.findIndex((t) => (t === q.opsi[kunci[q.id]]) === mauBenar)];
  }, [modul, benar, KUNCI[modul]]);
  await page.locator(`[data-opsi="${indeks}"]`).click();
  await page.locator('[data-aksi="cek"]').click();
  await expect(page.locator('.umpan-judul')).toHaveText(benar ? 'Mantap, benar!' : 'Belum tepat');
  return soal;
}

test('Soal yang salah: pembahasan di hasil, latihan ulang tanpa mengubah nilai', async ({ page }) => {
  await daftarSiswa(page);
  await page.goto('/#/modul/1/kuis');
  await jawabKuis(page, 1, 7);
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('#akar h1')).toContainText('Lulus!');

  /* Tiap soal salah punya pembahasan dan tautan ke bagian materi dengan judul yang sama. */
  const kartu = page.locator('.daftar-salah > li');
  await expect(kartu).toHaveCount(3);
  const alasan = JSON.parse(execFileSync('php', ['-r', 'echo json_encode((require "config/kuis.php")["alasan"][1]);'], { encoding: 'utf8' }));
  const salah = [];
  for (const k of await kartu.all()) {
    const teks = await k.locator('[data-soal]').innerText();
    const no = await page.evaluate((t) => window.LOGIKAKU_DATA.kuis[1].findIndex((q) => t.endsWith(q.soal)), teks);
    expect(no, teks).toBeGreaterThanOrEqual(0);
    salah.push(await page.evaluate((i) => window.LOGIKAKU_DATA.kuis[1][i].soal, no));
    await expect(k).toContainText(alasan[await page.evaluate((i) => window.LOGIKAKU_DATA.kuis[1][i].id, no)]);
    const [topik, bagian] = await page.evaluate((i) => {
      const t = window.LOGIKAKU_DATA.kuis[1][i].topik;
      return [t, window.LOGIKAKU_DATA.materi[1].findIndex((b) => b.judul === t) + 1];
    }, no);
    const tautan = k.getByRole('link', { name: `Baca lagi: ${topik}` });
    await expect(tautan).toHaveAttribute('href', bagian > 1 ? `#/modul/1/materi?bagian=${bagian}` : '#/modul/1/materi');
  }

  const sebelum = await progresServer(page);
  const terkirim = [];
  page.on('request', (r) => { if (r.method() === 'POST') terkirim.push(new URL(r.url()).pathname); });
  await page.getByRole('link', { name: 'Latih soal yang salah' }).click();
  await expect(page).toHaveURL(/#\/modul\/1\/ulang/);
  await expect(page.locator('#kuis')).toContainText('Soal 1 dari 3');
  /* Kunci dari kuis tadi tidak ikut terbawa ke data soal. */
  expect(await page.evaluate(() => window.LOGIKAKU_DATA.kuis[1].filter((q) => 'benar' in q || 'alasan' in q).length)).toBe(0);

  const tampil = [];
  for (let i = 0; i < 3; i++) {
    tampil.push(await jawabSoalTampil(page, 1, i < 2));
    await page.locator('[data-aksi="lanjut"]').click();
  }
  expect(tampil.slice().sort()).toEqual(salah.slice().sort());
  await expect(page.locator('#akar h1')).toHaveText('2 dari 3 soal sudah benar');
  await expect(page.locator('#akar h1')).toBeFocused();
  expect(new Set(terkirim)).toEqual(new Set(['/api/progres/1/kuis/periksa']));
  expect(await progresServer(page)).toEqual(sebelum);

  /* Sisa satu soal bertahan setelah halaman dimuat ulang dan bisa dibuka dari Rekap. */
  await page.goto('/#/rekap');
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('.r-latih')).toHaveCount(1);
  await expect(page.locator('.r-latih')).toContainText('1 soal');
  await page.locator('.r-latih').getByRole('link').click();
  await expect(page.locator('#kuis')).toContainText('Soal 1 dari 1');
  expect(await jawabSoalTampil(page, 1, true)).toBe(tampil[2]);
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('#akar h1')).toHaveText('Semua soal sudah benar');

  await page.goto('/#/rekap');
  await expect(page.locator('.r-latih')).toHaveCount(0);
  await page.goto('/#/modul/1/ulang');
  await expect(page.locator('#akar h1')).toHaveText('Tidak ada soal yang perlu dilatih');
  expect(await progresServer(page)).toEqual(sebelum);
});

test('Latihan ulang tidak membuka modul, dan soal salah tidak terbawa ke akun lain', async ({ page }) => {
  await daftarSiswa(page);
  await page.goto('/#/modul/1/kuis');
  await jawabKuis(page, 1, 6);
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('.daftar-salah > li')).toHaveCount(4);
  await page.getByRole('link', { name: 'Latih soal yang salah' }).click();
  for (let i = 0; i < 4; i++) {
    await jawabSoalTampil(page, 1, true);
    await page.locator('[data-aksi="lanjut"]').click();
  }
  await expect(page.locator('#akar h1')).toHaveText('Semua soal sudah benar');
  const p = (await progresServer(page))['1'];
  expect([p.langkah, p.terakhir, p.terbaik]).toEqual([2, 6, 6]);
  await page.goto('/#/modul/2/materi');
  await expect(page.locator('#akar h1')).toHaveText('Modul 2 masih terkunci');
  await page.goto('/#/modul/2/ulang');
  await expect(page.locator('#akar h1')).toHaveText('Modul 2 masih terkunci');

  /* Komputer lab dipakai bergantian: catatan soal salah milik akunnya masing-masing, tanpa email yang terbaca. */
  const email = await page.evaluate(() => window.LK.sesi.email);
  await page.goto('/#/modul/1/kuis');
  await jawabKuis(page, 1, 9);
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('.daftar-salah > li')).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.getItem('logikaku-soal-salah'))).not.toContain(email);
  /* Keluar lewat Profil tidak memuat ulang halaman, jadi hasil di memori juga harus ikut terpisah. */
  await page.goto('/#/profil?keluar');
  await page.locator('.modal [data-aksi="keluar"]').click();
  await expect(page).toHaveURL(/#\/landing/);
  await daftarSiswa(page);
  await page.goto('/#/modul/1/ulang');
  await expect(page.locator('#akar h1')).toHaveText('Tidak ada soal yang perlu dilatih');
  await expect(page.getByRole('link', { name: 'Kembali ke hasil kuis' })).toHaveCount(0);
  await page.goto('/#/modul/1/hasil');
  await expect(page).toHaveURL(/#\/modul\/1\/kuis/);
});

test('Latihan ulang di HP dengan keyboard saja, dan soal yang gagal diperiksa bisa dicek lagi', async ({ page }) => {
  await daftarSiswa(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/modul/1/kuis');
  await jawabKuis(page, 1, 8);
  await page.locator('[data-aksi="lanjut"]').click();
  await cekBebasGulirSamping(page, 'hasil kuis (390px)');

  const mulai = page.getByRole('link', { name: 'Latih soal yang salah' });
  for (let i = 0; i < 40 && !(await mulai.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(mulai).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#akar h1')).toBeFocused();
  await cekBebasGulirSamping(page, 'latihan ulang (390px)');

  await page.route('**/kuis/periksa', (r) => r.abort());
  await page.keyboard.press('b');
  await expect(page.locator('[data-opsi="1"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#kuis')).toContainText('Jawabanmu belum diperiksa');
  await expect(page.locator('[data-aksi="cek"]')).toBeFocused();
  await page.unroute('**/kuis/periksa');
  for (let i = 0; i < 2; i++) {
    if (i) { await page.keyboard.press('b'); await page.keyboard.press('Tab'); }
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-aksi="lanjut"]')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('#akar h1')).toHaveText(/dari 2 soal sudah benar|Semua soal sudah benar/);
  await expect(page.locator('#akar h1')).toBeFocused();
  await cekBebasGulirSamping(page, 'ringkasan latihan ulang (390px)');
});

test('Mode demo: latihan ulang jalan tanpa server dan tidak mengubah nilai', async ({ page }) => {
  const kunciDemo = execFileSync('php', ['tools/kunci_demo.php'], { encoding: 'utf8' });
  await page.route('**/data/contoh.js', async (r) => {
    const asli = await r.fetch();
    await r.fulfill({ response: asli, body: (await asli.text()) + kunciDemo });
  });
  await modeDemo(page);
  await page.goto('/#/modul/4/hasil?demo=belum');
  await expect(page.locator('.daftar-salah > li')).toHaveCount(4);
  const sebelum = await page.evaluate(() => JSON.stringify(window.LK.sesi.progres));
  const api = [];
  page.on('request', (r) => { if (r.url().includes('/api/')) api.push(r.url()); });
  await page.getByRole('link', { name: 'Latih soal yang salah' }).click();
  for (let i = 0; i < 4; i++) {
    await jawabSoalTampil(page, 4, true);
    await page.locator('[data-aksi="lanjut"]').click();
  }
  await expect(page.locator('#akar h1')).toHaveText('Semua soal sudah benar');
  expect(await page.evaluate(() => JSON.stringify(window.LK.sesi.progres))).toBe(sebelum);
  expect(api).toEqual([]);
});

test('Soal salah dari percobaan sebelumnya tetap ikut dilatih walau percobaan baru memakai soal lain', async ({ page }) => {
  const kunciDemo = execFileSync('php', ['tools/kunci_demo.php'], { encoding: 'utf8' });
  await page.route('**/data/contoh.js', async (r) => {
    const asli = await r.fetch();
    await r.fulfill({ response: asli, body: (await asli.text()) + kunciDemo });
  });
  await modeDemo(page);
  await page.goto('/#/modul/4/kuis');
  const pertama = await jawabKuis(page, 4, 4);
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('.daftar-salah > li')).toHaveCount(6);

  /* Percobaan kedua semua benar: yang tersisa hanya soal salah lama yang tidak muncul lagi. */
  const harus = new Set(pertama.slice(4));
  await page.goto('/#/modul/4/kuis');
  const kedua = await jawabKuis(page, 4, 10);
  await page.locator('[data-aksi="lanjut"]').click();
  await expect(page.locator('#akar h1')).toContainText('Lulus!');
  for (const id of kedua) harus.delete(id);
  expect((await page.evaluate(() => window.LK.soalSalah(4))).sort()).toEqual([...harus].sort());
  await expect(page.locator('#akar')).toContainText('Sempurna, semua soal benar!');
  const tombol = page.getByRole('link', { name: 'Latih soal yang salah' });
  await expect(tombol).toHaveCount(harus.size ? 1 : 0);
  if (harus.size) {
    await expect(page.locator('#akar')).toContainText(`${harus.size} soal yang salah di percobaan sebelumnya`);
    await tombol.click();
    await expect(page.locator('#kuis')).toContainText(`Soal 1 dari ${harus.size}`);
  }
});

test('Simulator pseudocode: langkah, mundur, dan jalankan mengikuti programnya', async ({ page }) => {
  await modeDemo(page);
  await page.goto('/#/modul/10/simulator?paksa=1');
  await expect(page.locator('#sim-hitung')).toHaveText('Belum dijalankan');

  for (let i = 0; i < 13; i++) await page.click('[data-sim="maju"]');
  await expect(page.locator('#sim-hitung')).toHaveText('Langkah 13 dari 18');
  await expect(page.locator('#sim-kode li.aktif .sim-no')).toHaveText('5');
  await expect(page.locator('#sim-var .ubah')).toContainText('genap');

  /* Fokus tetap di tombol, lalu panah kiri dan kanan memindahkan langkah. */
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#sim-hitung')).toHaveText('Langkah 12 dari 18');

  /* Tes berjalan dengan gerak dikurangi, jadi Jalankan langsung ke langkah terakhir. */
  await page.click('[data-sim="main"]');
  await expect(page.locator('#sim-keluar')).toHaveText('2\n4\nGenap: 2');
  await page.click('[data-sim="ulang"]');
  await expect(page.locator('#sim-hitung')).toHaveText('Belum dijalankan');

  await page.fill('[data-masukan="n"]', '6');
  await page.click('[data-sim="main"]');
  await expect(page.locator('#sim-keluar')).toHaveText('2\n4\n6\nGenap: 3');
});

test('Simulator pseudocode: kode diketik sendiri, simbol diganti, dan tersimpan', async ({ page }) => {
  await modeDemo(page);
  await page.goto('/#/modul/10/simulator?paksa=1&program=kosong');
  const teks = page.locator('#sim-teks');
  await teks.fill('');
  await teks.pressSequentially('x <- 2\nSELAMA x <= 8 LAKUKAN\nx <- x * 2\nTULIS "<= " + x');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Shift+Home');
  await page.keyboard.type('SELESAI SELAMA');
  await expect(teks).toHaveValue('x ← 2\nSELAMA x ≤ 8 LAKUKAN\n    x ← x × 2\n    TULIS "<= " + x\nSELESAI SELAMA');
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('#sim-keluar')).toHaveText('<= 4\n<= 8\n<= 16');

  /* Pindah layar lalu kembali: kode dibaca lagi dari penyimpanan browser. */
  await page.goto('/#/modul/10/latihan?paksa=1');
  await expect(teks).toHaveCount(0);
  await page.goto('/#/modul/10/simulator?paksa=1&program=kosong');
  await expect(teks).toHaveValue(/x ← x × 2/);

  /* Program lain tidak tertimpa, dan yang diubah bisa dikembalikan. */
  await page.selectOption('#sim-program', 'genap');
  await expect(page.locator('#sim-pulih')).toBeHidden();
  const awal = await teks.inputValue();
  await teks.fill('TULIS 1');
  await page.click('[data-sim="pulih"]');
  await expect(teks).toHaveValue(awal);
});

test('Simulator pseudocode: kesalahan menunjuk barisnya dan perulangan tanpa henti diputus', async ({ page }) => {
  await modeDemo(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/modul/10/simulator?paksa=1');
  const teks = page.locator('#sim-teks');
  await teks.fill((await teks.inputValue()).replace('genap ← genap + 1', 'genap = genap + 1'));
  await page.click('[data-sim="maju"]');
  await expect(page.locator('#sim-kode li.galat .sim-no')).toHaveText('5');
  await page.click('[data-sim="perbaiki"]');
  await expect(page.locator('.sim-galat')).toHaveCount(0);
  await page.click('[data-sim="main"]');
  await expect(page.locator('#sim-keluar')).toHaveText('2\n4\nGenap: 2');

  await teks.fill('n ← 1\nSELAMA n ≤ 3 LAKUKAN\n  TULIS n\nSELESAI SELAMA');
  await page.click('[data-sim="main"]');
  await expect(page.locator('.sim-galat')).toContainText('Sekring putus di langkah 1.000');

  /* Isi kode tidak pernah dibaca sebagai HTML. */
  await teks.fill('TULIS "<img src=x onerror=window.bocor=1>"');
  await page.click('[data-sim="main"]');
  await expect(page.locator('#sim-keluar')).toHaveText('<img src=x onerror=window.bocor=1>');
  expect(await page.evaluate(() => window.bocor)).toBeUndefined();
  await cekBebasGulirSamping(page, 'simulator 390px');
});

test('Simulator pseudocode: hanya Modul 8 sampai 10, dan huruf di kotak ketik sejajar dengan barisnya', async ({ page }) => {
  await modeDemo(page);
  await page.goto('/#/modul/7/simulator?paksa=1');
  await expect(page.locator('#sim-teks')).toHaveCount(0);
  await page.goto('/#/modul/8/latihan?paksa=1');
  await expect(page.locator('a[href="#/modul/8/simulator"]')).toBeVisible();

  for (const lebar of LEBAR) {
    await page.setViewportSize({ width: lebar, height: 900 });
    await page.goto('/#/modul/9/simulator?paksa=1');
    const beda = await page.evaluate(() => {
      const t = document.querySelector('#sim-teks'), b = document.querySelector('.sim-baris'), o = document.querySelector('.sim-isi ol');
      const g = (e) => getComputedStyle(e);
      return {
        kiri: t.getBoundingClientRect().left - b.getBoundingClientRect().left,
        tinggi: t.scrollHeight - o.offsetHeight,
        luber: t.scrollWidth - t.clientWidth,
        huruf: g(t).fontFamily === g(b).fontFamily && g(t).fontSize === g(b).fontSize && g(t).letterSpacing === g(b).letterSpacing,
      };
    });
    expect(Math.abs(beda.kiri)).toBeLessThan(1);
    expect(Math.abs(beda.tinggi)).toBeLessThan(2);
    expect(beda.luber).toBeLessThanOrEqual(0);
    expect(beda.huruf).toBe(true);
  }
});

test('Peraga materi: saklar, putar semua nilai, dan De Morgan yang lampunya selalu sama', async ({ page }) => {
  await modeDemo(page);
  const sebelum = async () => page.evaluate(() => JSON.stringify([window.LK.langkahModul(2), window.LK.langkahModul(5), window.LK.langkahModul(7)]));
  await page.goto('/#/modul/2/materi?paksa=1');
  const awal = await sebelum();
  await expect(page.locator('.teks-materi')).toContainText('p ∧ q bernilai T hanya kalau');
  await expect(page.locator('[data-hasil]')).toHaveText('F');
  /* Keyboard: spasi menggeser saklar dan fokusnya tetap di situ. */
  await page.focus('#prg-q');
  await page.keyboard.press('Space');
  await expect(page.locator('#prg-q')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#prg-q')).toBeFocused();
  await expect(page.locator('[data-hasil]')).toHaveText('T');
  await expect(page.locator('.prg-ket')).toContainText('Lampu menyala (T)');

  /* Gerak dikurangi: semua baris langsung terisi tanpa berputar. */
  await page.goto('/#/modul/5/materi?bagian=2&paksa=1');
  for (const [hukum, kolom] of [['and', 'FTTT'], ['or', 'FFFT']]) {
    await page.click(`[data-segmen="hukum"] [data-nilai="${hukum}"]`);
    await page.click('[data-prg="main"]');
    await expect(page.locator('.prg-tabel caption')).toHaveText('Baris yang sudah dicoba: 4 dari 4');
    const sel = await page.locator('.prg-tabel [data-sel]').allInnerTexts();
    expect(sel.filter((_, i) => i % 2 === 0).join('')).toBe(kolom);
    expect(sel.filter((_, i) => i % 2 === 1).join('')).toBe(kolom);
    await expect(page.locator('.prg-ket')).toContainText('≡');
  }
  expect(await sebelum()).toBe(awal);
});

test('Peraga materi: flowchart mengikuti masukannya, dan masukan yang salah ditunjuk', async ({ page }) => {
  await modeDemo(page);
  await page.goto('/#/modul/7/materi?bagian=3&paksa=1');
  for (let i = 0; i < 4; i++) await page.click('[data-prg="maju"]');
  await expect(page.locator('.prg-simbol.aktif')).toHaveAttribute('data-id', 'belum');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.prg-simbol.aktif')).toHaveAttribute('data-id', 'cek');
  await expect(page.locator('.prg-ket')).toContainText('65 ≥ 70? Jawabannya Tidak');

  await page.fill('#prg-nilai', '70');
  await expect(page.locator('.prg-simbol.aktif')).toHaveCount(0);
  await page.click('[data-prg="main"]');
  await expect(page.locator('.prg-layar output')).toHaveText('Lulus');
  await expect(page.locator('.prg-simbol.lewat[data-id="belum"]')).toHaveCount(0);

  await page.fill('#prg-nilai', '101');
  await page.click('[data-prg="main"]');
  await expect(page.locator('#prg-nilai')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#prg-nilai')).toBeFocused();
  await expect(page.locator('.prg-ket')).toContainText('dari 0 sampai 100');
});

test('Peraga materi: Jeda menghentikan putaran di tengah jalan, tanpa gulir samping di 390px', async ({ page }) => {
  await modeDemo(page);
  await page.addInitScript(() => localStorage.setItem('logikaku-pengaturan', JSON.stringify({ tema: 'terang', teks: 'normal', gerak: 'normal' })));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto('/#/modul/7/materi?bagian=2&paksa=1');
  const bola = page.locator('.prg-bola'), main = page.locator('[data-prg="main"]');
  await main.click();
  await expect(main).toHaveText('Jeda');
  await expect(bola).toHaveAttribute('visibility', 'visible');
  await main.click();
  await expect(main).toHaveText('Putar');
  const diam = await bola.getAttribute('transform');
  await page.waitForTimeout(400);
  expect(await bola.getAttribute('transform')).toBe(diam);
  await main.click();
  await expect(page.locator('.prg-layar output')).toHaveText('15', { timeout: 12000 });
  await cekBebasGulirSamping(page, 'peraga flowchart 390px');

  await page.goto('/#/modul/2/materi?bagian=3&paksa=1');
  await main.click();
  await expect(page.locator('.prg-tabel tr.aktif')).toContainText('T');
  await main.click();
  await expect(main).toHaveText('Putar semua nilai');
  await page.waitForTimeout(3500);
  await expect(page.locator('.prg-tabel caption')).toHaveText('Baris yang sudah dicoba: 1 dari 2');
  await main.click();
  await expect(page.locator('.prg-tabel caption')).toHaveText('Baris yang sudah dicoba: 2 dari 2');
  await page.goto('/#/modul/5/materi?bagian=2&paksa=1');
  await cekBebasGulirSamping(page, 'peraga De Morgan 390px');
});

/* ---------- Pindah layar ---------- */
test.describe('Transisi antarlayar', () => {
  test.use({ reducedMotion: 'no-preference', serviceWorkers: 'block' });

  const pseudo = () => document.getAnimations().filter((a) => (a.effect.pseudoElement || '').startsWith('::view-transition')).length;
  const tenang = (page) => expect.poll(() => page.evaluate(() => document.documentElement.getAttribute('data-pindah'))).toBeNull();

  async function masukDemo(page, gerak) {
    await modeDemo(page);
    await page.addInitScript((g) => localStorage.setItem('logikaku-pengaturan', JSON.stringify({ tema: 'terang', teks: 'normal', gerak: g })), gerak);
    /* Catat arah setiap perpindahan. */
    await page.addInitScript(() => {
      window.arah = [];
      const asli = document.startViewTransition;
      document.startViewTransition = function (f) { const v = asli.call(document, f); v.ready.then(() => window.arah.push(document.documentElement.getAttribute('data-pindah')), () => {}); return v; };
    });
    await page.goto('/#/masuk', { waitUntil: 'networkidle' });
    await page.evaluate(() => { window.LK.masukSebagaiDimas(); window.LK.buka('#/beranda'); });
    await expect(page.locator('.beranda h1')).toBeVisible();
  }

  for (const lebar of LEBAR) {
    test(`Beranda sampai hasil kuis, maju dan mundur (${lebar}px)`, async ({ page }) => {
      const galat = [];
      page.on('pageerror', (e) => galat.push(String(e)));
      await page.setViewportSize({ width: lebar, height: 900 });
      await masukDemo(page, 'normal');

      const arah = [];
      const pindah = async (harapan, aksi) => {
        await aksi();
        arah.push(harapan);
        await expect.poll(() => page.evaluate(() => window.arah)).toEqual(arah);
        await tenang(page);
        await expect(page.locator('h1')).toBeFocused();
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
      };
      const ke = (hash) => () => page.evaluate((h) => { location.hash = h; }, hash);
      const lanjut = () => page.locator('.peta-rinci a.tombol').click();

      await pindah('buka', lanjut);
      await pindah('maju', ke('#/modul/4/kuis'));
      await pindah('maju', ke('#/modul/4/hasil?demo=lulus'));
      await pindah('mundur', () => page.goBack());
      await pindah('mundur', () => page.goBack());
      /* Modul 4 sudah lulus, jadi kartunya ada di bawah layar: tidak ada yang bisa disambung, cukup bergeser. */
      await pindah('mundur', () => page.goBack());
      await expect(page).toHaveURL(/#\/beranda$/);
      /* Kartu Modul 5 terlihat di Beranda: kepala modul mengecil kembali menjadi kartu itu. */
      await pindah('buka', lanjut);
      await pindah('tutup', () => page.goBack());
      expect(galat).toEqual([]);
    });
  }

  test('Ketukan saat animasi sampai ke tombolnya, dan pindah beruntun berakhir di layar terakhir', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await masukDemo(page, 'normal');
    const rekap = await page.locator('.sidebar a[href="#/rekap"]').boundingBox();
    await page.evaluate(() => { location.hash = '#/modul/2/materi'; });
    await page.waitForFunction(pseudo);
    await page.mouse.click(rekap.x + 40, rekap.y + 20);
    await expect(page).toHaveURL(/#\/rekap/);
    await tenang(page);

    await page.evaluate(async () => {
      for (const h of ['#/beranda', '#/modul/2/materi', '#/modul/2/latihan', '#/profil', '#/modul/3/kuis', '#/modul/4/materi']) {
        location.hash = h;
        await new Promise((r) => setTimeout(r, 25));
      }
    });
    await expect(page.locator('h1')).toHaveText('Apa itu Tabel Kebenaran?');
    await tenang(page);
    expect(await page.evaluate(pseudo)).toBe(0);
    expect(await page.locator('[style*="view-transition-name"]').count()).toBe(0);
  });

  test('Peraga materi tetap jalan setelah layar berganti di tengah putaran', async ({ page }) => {
    const galat = [];
    page.on('pageerror', (e) => galat.push(String(e)));
    await masukDemo(page, 'normal');
    const main = page.locator('[data-prg="main"]'), lanjut = page.locator('.nav-bawah .utama');
    await page.goto('/#/modul/2/materi');
    await tenang(page);
    await main.click();
    await expect(main).toHaveText('Jeda');

    /* Pindah ke OR saat AND masih berputar: peraga baru mulai diam, lalu bisa diputar sendiri. */
    await lanjut.click();
    await expect(page.locator('#prg-judul')).toHaveText('Coba sendiri: gerbang OR');
    await tenang(page);
    await expect(main).toHaveText('Putar semua nilai');
    await page.locator('#prg-p').click();
    await expect(page.locator('[data-hasil]')).toHaveText('F');
    /* Lebih lama dari satu giliran, supaya putaran AND yang lama ketahuan kalau masih hidup. */
    await page.waitForTimeout(3500);
    await expect(page.locator('.prg-tabel caption')).toHaveText('Baris yang sudah dicoba: 2 dari 4');

    /* Flowchart: titik sedang berjalan saat pindah bagian. */
    await page.goto('/#/modul/7/materi?bagian=2&paksa=1');
    await tenang(page);
    await main.click();
    await expect(page.locator('.prg-bola')).toHaveAttribute('visibility', 'visible');
    await page.evaluate(() => { location.hash = '#/modul/7/materi?bagian=3&paksa=1'; });
    await expect(page.locator('#prg-nilai')).toBeVisible();
    /* Ketukan di tengah transisi tetap sampai ke tombol peraga. */
    await main.click();
    await expect(main).toHaveText('Jeda');
    await expect(page.locator('.prg-layar output')).toHaveText('Belum lulus', { timeout: 14000 });
    expect(galat).toEqual([]);
  });

  test('Kurangi animasi: layar langsung berganti tanpa transisi', async ({ page }) => {
    await masukDemo(page, 'kurang');
    await page.evaluate(() => { location.hash = '#/modul/1/materi'; });
    await expect(page.locator('h1')).toHaveText('Apa itu Proposisi?');
    await expect(page.locator('h1')).toBeFocused();
    expect(await page.evaluate(() => window.arah)).toEqual([]);
  });
});

/* Demo dengan animasi menyala: kebalikan dari setelTema yang selalu memilih "Kurangi animasi". */
async function demoBergerak(page, tema = 'terang') {
  await modeDemo(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript((t) => localStorage.setItem('logikaku-pengaturan', JSON.stringify({ tema: t, teks: 'normal', gerak: 'normal' })), tema);
}

test.describe('Perayaan lulus dan lencana', () => {
  test.use({ serviceWorkers: 'block' });

  test('Lulus: nilai menghitung naik, bisa dilewati, dan tombol langsung bisa dipakai', async ({ page }) => {
    await demoBergerak(page);
    await page.setViewportSize({ width: 390, height: 844 });
    /* Judul hanya difokus saat pindah layar, bukan saat halaman pertama dibuka. */
    await page.goto('/#/beranda', { waitUntil: 'networkidle' });
    await page.goto('/#/modul/4/hasil?demo=lulus');
    const kartu = page.locator('.hasil'), tampil = page.locator('[data-nilai-tampil]');
    await expect(kartu).toHaveClass(/rayakan/);
    /* Pembaca layar mendapat nilai akhir sejak awal, bukan angka yang sedang menghitung. */
    await expect(page.locator('.nilai-besar .sr-only')).toHaveText('Nilai 80');
    await expect(page.locator('.deret-hasil')).toHaveAttribute('aria-label', /8 dari 10 LED menyala/);
    await expect(page.locator('[data-aksi="lencana"]')).toBeEnabled();
    const lewati = page.getByRole('button', { name: 'Lewati animasi' });
    await expect(lewati).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Tab');
    await expect(lewati).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(lewati).toHaveCount(0);
    await expect(kartu).not.toHaveClass(/rayakan/);
    await expect(tampil).toHaveText('80');
    await expect(page.locator('#akar h1')).toBeFocused();

    /* Kembali ke hasil yang sama tidak mengulang perayaan. */
    await page.goto('/#/rekap');
    await page.goto('/#/modul/4/hasil');
    await expect(kartu).toBeVisible();
    await expect(kartu).not.toHaveClass(/rayakan/);
  });

  test('Tanpa dilewati, perayaan berhenti sendiri di nilai akhir', async ({ page }) => {
    await demoBergerak(page);
    await page.goto('/#/modul/4/hasil?demo=lulus');
    await expect(page.locator('.hasil')).toHaveClass(/rayakan/);
    await expect(page.locator('.hasil')).not.toHaveClass(/rayakan/);
    await expect(page.locator('[data-nilai-tampil]')).toHaveText('80');
    await expect(page.locator('.lewati-gerak')).toHaveCount(0);
  });

  test('Lencana 3D: tombol lanjut difokus sejak awal, dan lencana miring mengikuti kursor', async ({ page }) => {
    await demoBergerak(page, 'gelap');
    await page.goto('/#/modul/4/hasil?demo=lulus');
    await page.locator('[data-aksi="lencana"]').click();
    const modal = page.getByRole('dialog', { name: 'Lencana baru: Ahli Tabel!' });
    await expect(modal).toHaveClass(/buka-lencana/);
    await expect(modal.locator('[data-aksi="lanjut-modul"]')).toBeFocused();
    await modal.getByRole('button', { name: 'Lewati animasi' }).click();
    await expect(modal).not.toHaveClass(/buka-lencana/);
    await expect(modal.locator('[data-aksi="lanjut-modul"]')).toBeFocused();
    const kotak = await modal.locator('.l3').boundingBox();
    await page.mouse.move(kotak.x + kotak.width, kotak.y + kotak.height / 2);
    const mx = () => modal.locator('.l3').evaluate((l) => Number(l.style.getPropertyValue('--mx')));
    expect(await mx()).toBeGreaterThan(0.3);
    await page.mouse.move(kotak.x, kotak.y + kotak.height / 2);
    expect(await mx()).toBeLessThan(-0.3);
    await modal.locator('[data-aksi="lanjut-modul"]').click();
    await expect(page).toHaveURL(/#\/beranda/);
  });

  test('Belum lulus ditampilkan tenang', async ({ page }) => {
    await demoBergerak(page);
    await page.goto('/#/modul/4/hasil?demo=belum');
    await expect(page.locator('#akar h1')).toContainText('Belum lulus');
    await expect(page.locator('.rayakan, .lewati-gerak, [data-aksi="lencana"]')).toHaveCount(0);
    const animasi = await page.locator('.deret-hasil .led').evaluateAll((l) => l.map((x) => getComputedStyle(x).animationName));
    expect(new Set(animasi)).toEqual(new Set(['none']));
  });

  test('Kurangi animasi: hasil dan lencana langsung jadi', async ({ page }) => {
    await modeDemo(page);
    await page.goto('/#/modul/4/hasil?demo=lulus');
    await expect(page.locator('[data-nilai-tampil]')).toHaveText('80');
    await expect(page.locator('.rayakan, .lewati-gerak')).toHaveCount(0);
    await page.locator('[data-aksi="lencana"]').click();
    await expect(page.locator('.modal-lencana .l3')).toBeVisible();
    await expect(page.locator('.buka-lencana, .serpih-lencana, .lewati-gerak')).toHaveCount(0);
    const kotak = await page.locator('.l3').boundingBox();
    await page.mouse.move(kotak.x + 5, kotak.y + 5);
    expect(await page.locator('.l3').evaluate((l) => l.style.getPropertyValue('--mx'))).toBe('');
  });

  test('Rekap: tiap lencana punya gambar sendiri dan yang belum didapat tampil sebagai siluet', async ({ page }) => {
    await modeDemo(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/modul/4/hasil?demo=lulus');
    await page.goto('/#/rekap');
    const semua = page.locator('.deret-lencana .lencana');
    await expect(semua).toHaveCount(10);
    const lulus = await page.evaluate(() => window.LOGIKAKU_DATA.modul.filter((m) => window.LK.lulus(m.no)).length);
    await expect(page.locator('.lencana .siluet')).toHaveCount(10 - lulus);
    await expect(page.locator('.lencana:has(.siluet)').first()).toContainText('belum didapat');
    const gambar = await page.evaluate(() => [true, false].map((d) => new Set(window.LOGIKAKU_DATA.modul.map((m) => window.LK.gambarLencana(m.no, d))).size));
    expect(gambar).toEqual([10, 10]);
    await cekBebasGulirSamping(page, '#/rekap');
  });
});

test('Peta belajar: panah, ringkasan modul terkunci, dan kembali ke modul yang dipelajari', async ({ page }) => {
  await modeDemo(page);
  await page.goto('/#/landing');
  await page.evaluate(() => { window.LK.masukSebagaiDimas(); window.location.hash = '#/beranda'; });
  const peta = page.getByRole('tablist', { name: 'Peta belajar' });
  const rinci = page.getByRole('tabpanel');
  await expect(peta.getByRole('tab')).toHaveCount(10);
  await expect(peta.getByRole('tab', { selected: true })).toHaveAccessibleName('Modul 4: Tabel Kebenaran, sedang dipelajari, 1 dari 3 langkah');
  await expect(rinci.getByRole('link')).toHaveAttribute('href', '#/modul/4/latihan');

  await peta.getByRole('tab', { selected: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#peta-5')).toBeFocused();
  await expect(rinci).toContainText('setelah kamu lulus Modul 4');
  await expect(rinci.getByRole('link')).toHaveCount(0);
  await page.keyboard.press('End');
  await expect(page.locator('#peta-10')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#peta-1')).toBeFocused();
  await expect(rinci.getByRole('link', { name: 'Ulangi materi' })).toHaveAttribute('href', '#/modul/1/materi');

  await page.locator('#peta-8').click();
  await rinci.getByRole('button', { name: 'Lihat Modul 4' }).click();
  await expect(page.locator('#peta-4')).toBeFocused();
  await rinci.getByRole('link', { name: 'Lanjutkan ke latihan' }).click();
  await expect(page).toHaveURL(/#\/modul\/4\/latihan/);

  /* Semua lulus: tidak ada modul berjalan, sertifikat ditawarkan. */
  await page.evaluate(() => { for (let n = 4; n <= 10; n++) window.LK.setLangkah(n, 3); window.location.hash = '#/beranda'; });
  await expect(peta.getByRole('tab', { selected: true })).toHaveAccessibleName('Modul 10: Perulangan, selesai');
  await expect(rinci.getByRole('link', { name: 'Lihat sertifikat' })).toBeVisible();
});

test('Peta belajar: nama perangkat tidak terpotong dan tiap perangkat bisa disentuh', async ({ page }) => {
  await modeDemo(page);
  await page.goto('/#/landing');
  await page.evaluate(() => { window.LK.masukSebagaiDimas(); for (let n = 4; n <= 10; n++) window.LK.setLangkah(n, 3); window.location.hash = '#/beranda'; });
  await page.waitForSelector('.peta');
  for (const teks of ['normal', 'besar']) {
    await page.evaluate((t) => window.LK.ubahPref('teks', t), teks);
    for (const lebar of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width: lebar, height: 900 });
      /* Tata letak menyusul satu dua bingkai setelah ukuran layar melompat, jadi yang diuji keadaan akhirnya. */
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(lebar + 1);
      await cekBebasGulirSamping(page, `peta ${lebar}px teks ${teks}`);
      const masalah = () => page.evaluate(() => {
        const papan = document.querySelector('.peta-papan').getBoundingClientRect(), hasil = [];
        const kotak = Array.from(document.querySelectorAll('.simpul')).map((s) => {
          const r = s.getBoundingClientRect(), n = s.querySelector('.nama').getBoundingClientRect();
          if (r.width < 44 || r.height < 44) hasil.push(`${s.id} terlalu kecil`);
          if (n.left < papan.left || n.right > papan.right || n.bottom > papan.bottom) hasil.push(`${s.id} terpotong`);
          return n;
        });
        kotak.forEach((a, i) => kotak.slice(i + 1).forEach((b, j) => {
          if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) hasil.push(`nama ${i + 1} dan ${i + j + 2} bertumpuk`);
        }));
        return hasil;
      });
      await expect.poll(masalah, { message: `${lebar}px, teks ${teks}` }).toEqual([]);
    }
  }
});

test.describe('Peta belajar dengan gerak', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 390, height: 844 } });

  test('arus merambat ke modul yang baru terbuka, dan mati saat Kurangi animasi', async ({ page }) => {
    await modeDemo(page);
    await page.goto('/#/landing');
    await page.evaluate(() => { window.LK.ubahPref('gerak', 'normal'); window.LK.masukSebagaiDimas(); window.LK.setLangkah(4, 3); window.location.hash = '#/beranda?naik=5'; });
    await expect(page.locator('#peta-5')).toHaveClass(/menunggu/);
    await expect(page.locator('.percik.besar')).toHaveCount(1);
    await expect(page.locator('#peta-5')).toHaveClass(/tersambar/);
    await expect(page.locator('#peta-5')).not.toHaveClass(/menunggu/);
    await expect(page.locator('.percik.ekor-0').first()).toBeAttached();
    /* Di HP halaman menggulir supaya kedua modul terlihat. */
    await expect(page.locator('#peta-4')).toBeInViewport();
    await expect(page.locator('#peta-5')).toBeInViewport();

    await page.evaluate(() => { window.LK.ubahPref('gerak', 'kurang'); window.LK.setLangkah(5, 3); window.LK.buka('#/beranda?naik=6'); });
    await expect(page.locator('#peta-6')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.percik')).toHaveCount(0);
    expect(await page.evaluate(() => document.querySelector('.peta').getAnimations({ subtree: true }).filter((a) => a.effect.getTiming().iterations === Infinity).length)).toBe(0);
  });
});

test.describe('Versi baru setelah situs diperbarui', () => {
  const gantiVersi = (page) => page.evaluate(() => { navigator.serviceWorker.dispatchEvent(new Event('controllerchange')); });

  async function bukaDenganSw(page) {
    await setelTema(page, 'terang');
    await page.goto('/#/masuk');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForSelector('#akar h1');
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await page.evaluate(() => { window.belumDimuatUlang = true; });
  }
  const dimuatUlang = (page) => expect.poll(() => page.evaluate(() => !window.belumDimuatUlang).catch(() => false)).toBe(true);

  test('Halaman yang belum disentuh langsung dimuat ulang', async ({ page }) => {
    await bukaDenganSw(page);
    await gantiVersi(page);
    await dimuatUlang(page);
  });

  test('Isian yang sedang diketik tidak hilang, muat ulang menunggu pindah layar', async ({ page }) => {
    await bukaDenganSw(page);
    await page.click('#email');
    await page.keyboard.type('dimas@contoh.id');
    await gantiVersi(page);
    await page.waitForTimeout(500);
    await expect(page.locator('#email')).toHaveValue('dimas@contoh.id');
    expect(await page.evaluate(() => window.belumDimuatUlang)).toBe(true);
    await page.click('a[href="#/daftar"]');
    await dimuatUlang(page);
    await expect(page.locator('#akar h1')).toHaveText('Daftar');
  });
});
