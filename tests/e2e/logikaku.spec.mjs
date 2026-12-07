import { test, expect } from '@playwright/test';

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

        for (const rute of ['#/landing', '#/masuk', '#/daftar', '#/lupa-sandi', '#/layar']) {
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
  for (let i = 0; i < 10; i++) {
    const teksBenar = await page.evaluate(() => {
      const soalTeks = document.getElementById('soal-teks').textContent.trim();
      const q = window.LOGIKAKU_DATA.kuis[1].find((x) => x.soal === soalTeks);
      return q ? q.opsi[q.benar] : null;
    });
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

  /* Cek layar Sertifikat (mode tinjauan ?demo=lulus) di 1440px & 390px + unduh PNG. */
  for (const lebar of LEBAR) {
    await page.setViewportSize({ width: lebar, height: 900 });
    await page.goto('/#/sertifikat?demo=lulus', { waitUntil: 'networkidle' });
    await expect(page.locator('.sertifikat-kertas')).toBeVisible();
    await cekBebasGulirSamping(page, `#/sertifikat?demo=lulus (${lebar}px)`);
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

test('Alur Guru: daftar guru, buat kelas, dan tampilkan kode gabung', async ({ page }) => {
  await setelTema(page, 'terang');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/daftar', { waitUntil: 'networkidle' });

  await page.locator('[data-segmen="peran"] button[data-nilai="guru"]').click();
  await page.fill('#nama', 'Bu Sari');
  await page.fill('#email', `guru.${Date.now()}@siswa.logikaku.test`);
  await page.fill('#sandi', 'sandiguru123');
  await page.locator('button[type="submit"]').click();

  await expect(page).toHaveURL(/#\/guru/);
  await page.locator('[data-aksi="buat-kelas"]').click();
  await page.fill('#nama-kelas', 'X TKJ 1');
  await page.locator('.modal button[type="submit"]').click();

  await expect(page.locator('#judul-kelas')).toContainText('X TKJ 1');
  await expect(page.locator('.g-kode')).toContainText('Kode: LK-');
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
