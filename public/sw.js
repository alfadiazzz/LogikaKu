/*
 * Service Worker LogikaKu (PWA & dukungan offline).
 * - Aset statis (CSS, JS, data materi/latihan/kuis, ikon) di-cache agar materi tetap
 *   terbuka saat Wi-Fi sekolah/lab terputus.
 * - Permintaan /api/* dan metode selain GET tidak pernah di-cache demi keamanan sesi.
 * - Navigasi halaman (/) memakai network-first agar token CSRF & pembaruan selalu segar,
 *   lalu jatuh ke cache saat offline.
 */
var NAMA_CACHE = "logikaku-v19";
var ASET_INTI = [
  "./",
  "css/tokens.css",
  "css/dasar.css",
  "css/komponen.css",
  "css/layar.css",
  "css/simulator.css",
  "css/peta.css",
  "css/peraga.css",
  "css/gerak.css",
  "data/contoh.js",
  "js/ikon.js",
  "js/lencana.js",
  "js/status.js",
  "js/komponen.js",
  "js/pindah.js",
  "js/app.js",
  "js/layar/peta.js",
  "js/layar/beranda.js",
  "js/layar/auth.js",
  "js/peraga.js",
  "js/layar/peraga.js",
  "js/layar/materi.js",
  "js/layar/latihan.js",
  "js/pseudocode.js",
  "js/layar/simulator.js",
  "js/layar/kuis.js",
  "js/layar/lainnya.js",
  "js/layar/guru.js",
  "favicon.svg",
  "ikon-192.png",
  "ikon-512.png",
  "apple-touch-icon.png",
  "site.webmanifest"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(NAMA_CACHE).then(function (cache) {
      return cache.addAll(ASET_INTI);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (daftar) {
      return Promise.all(
        daftar.filter(function (k) { return k !== NAMA_CACHE; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  /* Jangan pernah cache endpoint API, perpindahan ke Google, atau health check. */
  if (url.pathname.indexOf("/api/") === 0 || url.pathname.indexOf("/auth/") === 0 || url.pathname === "/up") return;

  /* Navigasi halaman: utamakan jaringan agar CSRF token segar, fallback ke cache saat offline. */
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var salin = res.clone();
          caches.open(NAMA_CACHE).then(function (c) { c.put("./", salin); });
        }
        return res;
      }).catch(function () {
        return caches.match("./");
      })
    );
    return;
  }

  /* Aset statis: stale-while-revalidate agar cepat dibuka dan otomatis diperbarui di latar. */
  event.respondWith(
    caches.match(req).then(function (tersimpan) {
      var ambil = fetch(req).then(function (res) {
        if (res && res.ok) {
          var salin = res.clone();
          caches.open(NAMA_CACHE).then(function (c) { c.put(req, salin); });
        }
        return res;
      }).catch(function () {
        return tersimpan;
      });
      return tersimpan || ambil;
    })
  );
});
