<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>LogikaKu</title>
  <meta name="description" content="Media belajar logika dan algoritma untuk siswa SMK kelas X TKJ dan RPL.">
  {{-- Tiga baris bertanda "mode-server" dibuang saat membuat versi demo statis (lihat .github/workflows/pages.yml). --}}
  <meta name="lk-api" content="/api"><!-- mode-server -->
  <meta name="csrf-token" content="{{ csrf_token() }}"><!-- mode-server -->
  @if (App\Http\Controllers\GoogleController::aktif())<meta name="lk-google" content="1">@endif <!-- mode-server -->
  <meta name="theme-color" content="#F3F6F4" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#111113" media="(prefers-color-scheme: dark)">
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="apple-touch-icon.png">
  <link rel="manifest" href="site.webmanifest">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="LogikaKu">
  <meta property="og:locale" content="id_ID">
  <meta property="og:title" content="LogikaKu: belajar logika dan algoritma">
  <meta property="og:description" content="Media belajar logika dan algoritma untuk siswa SMK kelas X TKJ dan RPL. 10 modul, latihan interaktif, kuis, dan lencana.">
  <meta property="og:url" content="{{ url('/') }}/">
  <meta property="og:image" content="{{ url('/') }}/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="LogikaKu: Nyalakan logikamu, satu modul satu LED.">
  <meta name="twitter:card" content="summary_large_image">
  <script>
    /* Terapkan mode warna sebelum halaman digambar supaya tidak berkedip. */
    (function () {
      try {
        var p = JSON.parse(localStorage.getItem("logikaku-pengaturan") || "{}"), r = document.documentElement;
        if (p.tema === "terang") r.setAttribute("data-theme", "light");
        if (p.tema === "gelap") r.setAttribute("data-theme", "dark");
        if (p.teks === "besar") r.setAttribute("data-teks", "besar");
        if (p.gerak === "kurang") r.setAttribute("data-gerak", "kurang");
      } catch (e) {}
    })();
  </script>
  <script>
    /* Kunjungan pertama setelah situs diperbarui masih memakai JS lama dari cache. Begitu service worker baru
     * mengambil alih, muat ulang. Ditulis di sini karena hanya HTML yang selalu diambil dari jaringan.
     * Kalau siswa sudah mulai memakai halaman, tunggu sampai pindah ke layar tanpa isian yang bisa hilang. */
    (function () {
      var sw = navigator.serviceWorker;
      if (!sw || !sw.controller) return;
      var dipakai = false, menunggu = false;
      ["pointerdown", "keydown"].forEach(function (e) { addEventListener(e, function () { dipakai = true; }, true); });
      sw.addEventListener("controllerchange", function () { if (dipakai) menunggu = true; else location.reload(); });
      addEventListener("hashchange", function () {
        if (menunggu && /^#\/(landing|masuk|daftar|beranda)$/.test(location.hash)) location.reload();
      });
    })();
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Atkinson+Hyperlegible:wght@400;700&family=JetBrains+Mono:wght@400;700&display=swap">
  <link rel="stylesheet" href="css/tokens.css">
  <link rel="stylesheet" href="css/dasar.css">
  <link rel="stylesheet" href="css/komponen.css">
  <link rel="stylesheet" href="css/layar.css">
  <link rel="stylesheet" href="css/simulator.css">
  <link rel="stylesheet" href="css/peta.css">
  <link rel="stylesheet" href="css/peraga.css">
  <link rel="stylesheet" href="css/gerak.css">
</head>
<body>
  <a class="lewati" href="#utama" onclick="event.preventDefault();var m=document.getElementById('utama');if(m){m.focus();}">Lewati ke konten utama</a>
  <div id="akar">
    <main style="min-height:100vh;display:grid;place-items:center;padding:32px 20px;text-align:center;background:var(--color-bg);color:var(--color-text)">
      <div style="max-width:560px;background:var(--color-surface);border:1px solid var(--color-border);border-radius:24px;padding:40px 28px;display:flex;flex-direction:column;align-items:center;gap:16px">
        <span style="display:inline-flex;align-items:center;gap:10px;font:800 22px var(--font-display)">
          <svg width="36" height="36" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#14213D"/><path d="M22 14v30h13" fill="none" stroke="#FFC233" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="45" cy="44" r="12" fill="#FFC233" opacity=".25"/><circle cx="45" cy="44" r="7" fill="#FFC233"/></svg>
          LogikaKu
        </span>
        <h1 style="font:800 clamp(28px,5vw,40px)/1.12 var(--font-display);margin:0">Nyalakan logikamu. Satu modul, satu LED.</h1>
        <p style="color:var(--color-text-muted);margin:0">Media belajar logika dan algoritma untuk siswa SMK kelas X TKJ dan RPL.</p>
      </div>
    </main>
  </div>
  <div id="pengumuman" class="sr-only" aria-live="polite" role="status"></div>
  <noscript><p style="padding:16px">LogikaKu butuh JavaScript. Nyalakan JavaScript di browser lalu muat ulang halaman ini.</p></noscript>

  <script src="data/contoh.js"></script>
  <script src="js/ikon.js"></script>
  <script src="js/lencana.js"></script>
  <script src="js/status.js"></script>
  <script src="js/komponen.js"></script>
  <script src="js/pindah.js"></script>
  <script src="js/app.js"></script>
  <script src="js/layar/peta.js"></script>
  <script src="js/layar/beranda.js"></script>
  <script src="js/layar/auth.js"></script>
  <script src="js/peraga.js"></script>
  <script src="js/layar/peraga.js"></script>
  <script src="js/layar/materi.js"></script>
  <script src="js/layar/latihan.js"></script>
  <script src="js/pseudocode.js"></script>
  <script src="js/layar/simulator.js"></script>
  <script src="js/layar/kuis.js"></script>
  <script src="js/layar/lainnya.js"></script>
  <script src="js/layar/guru.js"></script>
</body>
</html>
