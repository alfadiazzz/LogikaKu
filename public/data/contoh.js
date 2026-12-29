/*
 * Data contoh LogikaKu tahap 1.
 * Siswa contoh "Dimas": lulus Modul 1-3, sedang di Modul 4, Modul 5-10 terkunci.
 * Jawaban latihan ditulis di sini. Kunci dan penjelasan kuis TIDAK: adanya di config/kuis.php.
 *
 * File ini berupa .js (bukan .json) supaya website tetap jalan saat index.html
 * dibuka langsung dari folder (file://), tanpa server.
 * Di tahap 2 isi ini akan diambil dari server.
 */
window.LOGIKAKU_DATA = {
  siswa: { nama: "Dimas", email: "dimas@gmail.com" },

  bab: [
    { id: 1, judul: "Bab 1: Logika", modul: [1, 2, 3, 4, 5] },
    { id: 2, judul: "Bab 2: Algoritma", modul: [6, 7, 8, 9, 10] }
  ],

  modul: [
    { no: 1, bab: 1, judul: "Proposisi", pendek: "Proposisi", desk: "Kalimat yang bernilai benar atau salah.", latihan: "proposisi", namaLatihan: "Pilah kalimat proposisi", lencana: "Si Penalar" },
    { no: 2, bab: 1, judul: "Operator Logika", pendek: "Operator", desk: "AND, OR, dan NOT.", latihan: "gerbang", namaLatihan: "Lab gerbang logika", lencana: "Penjaga Gerbang" },
    { no: 3, bab: 1, judul: "Implikasi dan Biimplikasi", pendek: "Implikasi", desk: "Kalau p maka q, serta p jika dan hanya jika q.", latihan: "implikasi", namaLatihan: "Kapan janji dilanggar?", lencana: "Penepat Janji" },
    { no: 4, bab: 1, judul: "Tabel Kebenaran", pendek: "Tabel", desk: "Semua kemungkinan nilai T dan F.", latihan: "tabel", namaLatihan: "Isi tabel kebenaran", lencana: "Ahli Tabel" },
    { no: 5, bab: 1, judul: "Ekuivalensi dan De Morgan", pendek: "Ekuivalen", desk: "Dua ekspresi yang nilainya selalu sama.", latihan: "ekuivalensi", namaLatihan: "Cocokkan pasangan setara", lencana: "Pencari Kembaran" },
    { no: 6, bab: 2, judul: "Berpikir Komputasional", pendek: "Komputasi", desk: "Memecah masalah besar jadi langkah kecil.", latihan: "komputasi", namaLatihan: "Urutkan langkah kerja", lencana: "Pemecah Masalah" },
    { no: 7, bab: 2, judul: "Flowchart", pendek: "Flowchart", desk: "Gambar alur langkah penyelesaian.", latihan: "flowchart", namaLatihan: "Susun flowchart", lencana: "Arsitek Alur" },
    { no: 8, bab: 2, judul: "Pseudocode dan Variabel", pendek: "Pseudo-code", desk: "Menulis algoritma dan menyimpan nilai.", latihan: "pseudocode", namaLatihan: "Jalankan pseudocode", lencana: "Penulis Algoritma" },
    { no: 9, bab: 2, judul: "Percabangan", pendek: "Cabang", desk: "Memilih jalur dengan JIKA dan SELAIN ITU.", latihan: "percabangan", namaLatihan: "Ikuti jalur JIKA", lencana: "Penentu Jalur" },
    { no: 10, bab: 2, judul: "Perulangan", pendek: "Ulang", desk: "Mengulang langkah dengan UNTUK dan SELAMA.", latihan: "perulangan", namaLatihan: "Hitung putaran LED", lencana: "Pengatur Putaran" }
  ],

  /* langkah: 0 belum mulai, 1 materi selesai, 2 latihan selesai, 3 kuis lulus. Skor dalam soal benar dari 10. */
  progres: {
    1: { langkah: 3, terakhir: 9, terbaik: 9, total: 10 },
    2: { langkah: 3, terakhir: 7, terbaik: 8, total: 10 },
    3: { langkah: 3, terakhir: 8, terbaik: 9, total: 10 },
    4: { langkah: 1 }
  },

  perluDiulang: [
    { topik: "Operator OR", modul: 2, benar: 2, total: 5 },
    { topik: "Negasi (NOT)", modul: 2, benar: 3, total: 5 }
  ],

  /* ---------- Materi ----------
   * Tiap modul punya 3 bagian. Judul bagian dipakai juga sebagai "topik" soal kuis,
   * supaya tautan "Baca lagi" bisa langsung membuka bagian yang tepat.
   * peraga (opsional) = nama peraga bergerak di js/peraga.js, tampil setelah teks. */
  materi: {
    1: [
      {
        judul: "Apa itu Proposisi?",
        ilustrasi: "lampu",
        isi: [
          "Proposisi adalah kalimat yang bisa dinilai benar (T) atau salah (F), tetapi tidak keduanya sekaligus.",
          "Nilainya boleh salah. Yang penting, kalimat itu bisa dinilai."
        ],
        contoh: "\"Jakarta adalah ibu kota Indonesia\" bernilai T. \"2 + 3 = 7\" bernilai F. Keduanya tetap proposisi.",
        ingat: "Proposisi yang nilainya salah tetap proposisi."
      },
      {
        judul: "Kalimat yang bukan proposisi",
        ilustrasi: "lampu",
        isi: [
          "Kalimat tanya, perintah, dan harapan tidak bisa dinilai benar atau salah, jadi bukan proposisi.",
          "Kalimat terbuka seperti x + 1 = 5 juga bukan proposisi, karena nilainya bergantung pada x."
        ],
        kode: "Jakarta ibu kota Indonesia.   → T\n2 + 3 = 7                     → F\nTutup pintunya!               → bukan\nx + 1 = 5                     → bukan",
        ingat: "Tanyakan: bisakah kalimat ini dijawab \"benar\" atau \"salah\"? Kalau bisa, itu proposisi."
      },
      {
        judul: "Variabel proposisi",
        ilustrasi: "lampu",
        isi: [
          "Supaya ringkas, proposisi diberi nama huruf kecil seperti p dan q.",
          "Misalnya p: \"Hari ini hujan\". Nilai p bisa T atau F, seperti lampu yang menyala atau mati."
        ],
        contoh: "p: \"Hari ini hujan\" dan q: \"Jalan basah\". Nanti p dan q bisa digabung dengan operator logika."
      }
    ],
    2: [
      {
        judul: "Operator AND",
        ilustrasi: "gerbang",
        peraga: "and",
        isi: [
          "Operator logika membentuk proposisi baru dari proposisi yang sudah ada. Yang pertama adalah AND: menggabungkan dua proposisi, ditulis ∧ dan dibaca \"dan\".",
          "p ∧ q bernilai T hanya kalau p dan q sama-sama T. Bayangkan lampu dengan dua saklar yang dipasang berurutan: lampu baru menyala kalau saklar A dan saklar B dua-duanya dinyalakan."
        ],
        kode: "p   q   p ∧ q\nT   T     T\nT   F     F\nF   T     F\nF   F     F",
        ingat: "AND hanya T kalau kedua sisi T. Satu saja F, hasilnya F."
      },
      {
        judul: "Operator OR",
        ilustrasi: "gerbang-or",
        peraga: "or",
        isi: [
          "OR ditulis ∨ dan dibaca \"atau\". p ∨ q bernilai T kalau minimal satu sisi T.",
          "Bayangkan dua saklar yang dipasang berdampingan: lampu menyala kalau salah satu atau kedua saklar dinyalakan. OR di logika bersifat inklusif, jadi kalau keduanya T hasilnya tetap T."
        ],
        kode: "p   q   p ∨ q\nT   T     T\nT   F     T\nF   T     T\nF   F     F",
        contoh: "\"Kamu bisa masuk lab dengan kartu pelajar atau surat izin.\" Membawa keduanya tetap boleh masuk.",
        ingat: "OR hanya F kalau kedua sisi F."
      },
      {
        judul: "Negasi (NOT)",
        ilustrasi: "lampu",
        peraga: "not",
        isi: [
          "NOT ditulis ¬ dan dibaca \"tidak\" atau \"bukan\". NOT hanya butuh satu proposisi dan membalik nilainya: T jadi F, F jadi T.",
          "Kalau NOT dipakai dua kali, nilainya kembali seperti semula: ¬¬p sama dengan p."
        ],
        kode: "p   ¬p\nT   F\nF   T",
        contoh: "p: \"Server menyala\" (T). Maka ¬p: \"Server tidak menyala\" bernilai F.",
        ingat: "NOT seperti saklar pembalik: yang menyala jadi mati, yang mati jadi menyala."
      }
    ],
    3: [
      {
        judul: "Implikasi",
        ilustrasi: "lampu",
        isi: [
          "Implikasi p → q dibaca \"kalau p maka q\". p disebut syarat dan q disebut hasil. Implikasi seperti sebuah janji.",
          "Janji hanya dilanggar kalau syaratnya terjadi (p = T) tetapi hasilnya tidak (q = F). Di tiga keadaan lain, p → q bernilai T."
        ],
        kode: "p   q   p → q\nT   T     T\nT   F     F\nF   T     T\nF   F     T",
        contoh: "\"Kalau kamu lulus kuis, kamu dapat lencana.\" Janji dilanggar hanya kalau kamu lulus tapi tidak dapat lencana. Kalau kamu belum lulus, janji itu tidak dilanggar apa pun yang terjadi.",
        ingat: "p → q hanya F di baris p = T dan q = F."
      },
      {
        judul: "Biimplikasi",
        ilustrasi: "lampu",
        isi: [
          "Biimplikasi p ↔ q dibaca \"p jika dan hanya jika q\".",
          "p ↔ q bernilai T kalau p dan q nilainya sama (sama-sama T atau sama-sama F). Kalau nilainya berbeda, hasilnya F."
        ],
        kode: "p   q   p ↔ q\nT   T     T\nT   F     F\nF   T     F\nF   F     T",
        contoh: "\"LED menyala jika dan hanya jika saklar ON.\" Saklar ON dan LED menyala, atau saklar OFF dan LED mati: keduanya sesuai (T).",
        ingat: "p ↔ q bernilai T kalau p dan q kembar."
      },
      {
        judul: "Kontraposisi",
        ilustrasi: "lampu",
        isi: [
          "Dari implikasi p → q bisa dibuat tiga bentuk lain: konvers q → p, invers ¬p → ¬q, dan kontraposisi ¬q → ¬p.",
          "Hanya kontraposisi yang nilainya selalu sama dengan p → q. Konvers dan invers belum tentu sama."
        ],
        kode: "Implikasi      p → q\nKonvers        q → p\nInvers        ¬p → ¬q\nKontraposisi  ¬q → ¬p",
        contoh: "\"Kalau hujan, jalan basah\" sama nilainya dengan \"Kalau jalan tidak basah, tidak hujan.\"",
        ingat: "Kontraposisi: tukar posisi p dan q, lalu beri NOT pada keduanya. Hasilnya selalu sama dengan p → q."
      }
    ],
    4: [
      {
        judul: "Apa itu Tabel Kebenaran?",
        ilustrasi: "lampu",
        isi: [
          "Tabel kebenaran adalah tabel yang menunjukkan semua kemungkinan nilai dari sebuah pernyataan logika.",
          "Setiap variabel (p, q) bisa bernilai T (benar) atau F (salah). Dengan 2 variabel ada 2 × 2 = 4 kemungkinan, jadi tabelnya punya 4 baris."
        ],
        contoh: "Untuk p ∧ q (AND), hasilnya T hanya jika p = T dan q = T. Tiga baris lainnya bernilai F.",
        kode: "p   q   p ∧ q\nT   T     T\nT   F     F\nF   T     F\nF   F     F",
        ingat: "Urutkan baris mulai dari TT, TF, FT, lalu FF supaya tidak ada yang terlewat."
      },
      {
        judul: "Kenapa perlu tabel?",
        ilustrasi: "lampu",
        isi: [
          "Ekspresi logika seperti p ∧ q nilainya bergantung pada p dan q.",
          "Supaya tidak ada kemungkinan yang terlewat, kita menuliskan semuanya dalam satu tabel."
        ],
        contoh: "Kalau p = \"Hujan\" dan q = \"Bawa payung\", ada empat kejadian yang mungkin: hujan dan bawa payung; hujan tapi tidak bawa payung; tidak hujan tapi bawa payung; tidak hujan dan tidak bawa payung."
      },
      {
        judul: "Menghitung jumlah baris",
        ilustrasi: "lampu",
        isi: [
          "Setiap variabel punya 2 kemungkinan nilai. Dengan 2 variabel ada 2 × 2 = 4 baris. Dengan 3 variabel ada 2 × 2 × 2 = 8 baris.",
          "Kolom bantu seperti ¬p atau p ∨ q diisi dulu, baru kolom hasil."
        ],
        ingat: "Jumlah baris = 2 pangkat banyaknya variabel."
      }
    ],
    5: [
      {
        judul: "Ekuivalensi",
        ilustrasi: "lampu",
        isi: [
          "Dua ekspresi disebut ekuivalen (ditulis ≡) kalau nilainya selalu sama di setiap baris tabel kebenaran.",
          "Cara paling pasti untuk memeriksanya: buat tabel kebenaran, lalu bandingkan kolom kedua ekspresi baris demi baris."
        ],
        kode: "p   q   p → q   ¬p ∨ q\nT   T     T        T\nT   F     F        F\nF   T     T        T\nF   F     T        T",
        contoh: "Kolom p → q dan ¬p ∨ q sama di keempat baris, jadi p → q ≡ ¬p ∨ q.",
        ingat: "Satu baris saja berbeda, berarti tidak ekuivalen."
      },
      {
        judul: "Hukum De Morgan",
        ilustrasi: "lampu",
        peraga: "de-morgan",
        isi: [
          "Hukum De Morgan menjelaskan cara memasukkan NOT ke dalam kurung.",
          "Negasi AND menjadi OR dari negasi, dan negasi OR menjadi AND dari negasi."
        ],
        kode: "¬(p ∧ q) ≡ ¬p ∨ ¬q\n¬(p ∨ q) ≡ ¬p ∧ ¬q",
        contoh: "\"Tidak benar bahwa server menyala dan internet tersambung\" sama dengan \"Server tidak menyala atau internet tidak tersambung.\"",
        ingat: "Saat NOT masuk ke dalam kurung, AND berganti OR dan OR berganti AND."
      },
      {
        judul: "Hukum logika lainnya",
        ilustrasi: "lampu",
        isi: [
          "Ada beberapa pasangan ekuivalen lain yang sering dipakai untuk menyederhanakan ekspresi.",
          "Negasi ganda membatalkan dirinya sendiri. Urutan p dan q pada AND dan OR boleh ditukar (komutatif). Implikasi bisa ditulis ulang dengan OR."
        ],
        kode: "¬¬p     ≡ p\np ∧ q   ≡ q ∧ p\np ∨ q   ≡ q ∨ p\np → q   ≡ ¬p ∨ q",
        ingat: "Ekspresi yang ekuivalen boleh saling menggantikan tanpa mengubah hasilnya."
      }
    ],
    6: [
      {
        judul: "Dekomposisi",
        ilustrasi: "kode",
        isi: [
          "Berpikir komputasional adalah cara memecahkan masalah seperti programmer. Langkah pertamanya dekomposisi.",
          "Dekomposisi berarti memecah masalah besar menjadi bagian kecil yang lebih mudah dikerjakan satu per satu."
        ],
        contoh: "Memasang konektor LAN dipecah jadi: kupas kabel, urutkan warna, potong rata, masukkan ke konektor, lalu jepit.",
        ingat: "Masalah yang terasa sulit biasanya jadi mudah setelah dipecah."
      },
      {
        judul: "Pengenalan pola",
        ilustrasi: "kode",
        isi: [
          "Pengenalan pola berarti mencari kesamaan antara masalah yang sedang dikerjakan dengan masalah yang pernah diselesaikan.",
          "Kalau polanya sama, cara penyelesaian yang lama bisa dipakai lagi sehingga pekerjaan lebih cepat."
        ],
        contoh: "Membuat kabel straight dan kabel cross langkahnya sama. Bedanya hanya urutan warna di salah satu ujung.",
        ingat: "Tanyakan: pernahkah aku menyelesaikan masalah yang mirip?"
      },
      {
        judul: "Abstraksi dan algoritma",
        ilustrasi: "kode",
        isi: [
          "Abstraksi berarti mengabaikan detail yang tidak penting dan fokus pada yang dibutuhkan untuk menyelesaikan masalah.",
          "Setelah itu, solusinya ditulis sebagai algoritma: langkah-langkah yang urut, jelas, dan ada akhirnya."
        ],
        kode: "1. Nyalakan komputer\n2. Buka browser\n3. Ketik alamat website\n4. Tekan Enter",
        contoh: "Untuk menghitung rata-rata nilai kelas, yang penting adalah nilai setiap siswa dan jumlah siswa. Warna seragam tidak penting.",
        ingat: "Langkah yang baik itu urut, jelas, dan ada akhirnya."
      }
    ],
    7: [
      {
        judul: "Simbol flowchart",
        ilustrasi: "kode",
        isi: [
          "Flowchart menggambar alur langkah dengan bentuk standar, sehingga siapa pun bisa membacanya dengan cara yang sama.",
          "Kapsul untuk Mulai dan Selesai, jajar genjang untuk input atau output, persegi panjang untuk proses, belah ketupat untuk keputusan, dan panah untuk arah alur."
        ],
        kode: "( Kapsul )           Mulai / Selesai\n/ Jajar genjang /    Input / Output\n[ Persegi panjang ]  Proses\n< Belah ketupat >    Keputusan\n        ↓            Arah alur",
        ingat: "Setiap flowchart dimulai dari Mulai dan berakhir di Selesai."
      },
      {
        judul: "Alur berurutan",
        ilustrasi: "kode",
        peraga: "luas",
        isi: [
          "Flowchart dibaca dengan mengikuti arah panah, biasanya dari atas ke bawah.",
          "Pada alur berurutan, setiap langkah dijalankan tepat satu kali, satu setelah yang lain."
        ],
        kode: "( Mulai )\n    ↓\n/ Input panjang, lebar /\n    ↓\n[ luas ← panjang × lebar ]\n    ↓\n/ Output luas /\n    ↓\n( Selesai )",
        contoh: "Dengan panjang 5 dan lebar 3, flowchart di atas menampilkan luas 15.",
        ingat: "Ikuti panahnya, jangan lompat langkah."
      },
      {
        judul: "Keputusan di flowchart",
        ilustrasi: "kode",
        peraga: "lulus",
        isi: [
          "Simbol keputusan (belah ketupat) berisi pertanyaan yang jawabannya Ya atau Tidak.",
          "Dari keputusan ada dua jalan keluar. Hanya satu yang diambil, lalu kedua jalan biasanya bergabung lagi sebelum Selesai."
        ],
        kode: "< nilai ≥ 70? >\n   Ya ↓      ↘ Tidak\n/ \"Lulus\" /   / \"Belum lulus\" /",
        contoh: "Untuk nilai = 65, pertanyaan nilai ≥ 70 dijawab Tidak, jadi flowchart menampilkan \"Belum lulus\". Pertanyaannya juga boleh memakai hitungan, misalnya n mod 2 = 0. mod berarti sisa pembagian: 7 mod 2 = 1, karena 7 dibagi 2 bersisa 1.",
        ingat: "Keputusan selalu punya dua jalan: Ya dan Tidak."
      }
    ],
    8: [
      {
        judul: "Apa itu pseudocode?",
        ilustrasi: "kode",
        isi: [
          "Pseudocode menulis algoritma dengan bahasa sehari-hari yang rapi, mirip kode program tetapi tidak terikat bahasa pemrograman tertentu.",
          "Satu baris berisi satu langkah dan dibaca dari atas ke bawah. BACA dipakai untuk menerima input, TULIS untuk menampilkan output."
        ],
        kode: "BACA nama\nTULIS \"Halo, \" + nama",
        contoh: "Kalau pengguna mengetik Dimas, keluarannya: Halo, Dimas",
        ingat: "Pseudocode yang baik bisa dipahami tanpa harus tahu bahasa pemrograman."
      },
      {
        judul: "Variabel dan penugasan",
        ilustrasi: "kode",
        isi: [
          "Variabel adalah kotak penyimpan nilai yang diberi nama, misalnya total atau nama.",
          "Tanda ← berarti \"isi dengan\". Nilai di sebelah kanan dihitung dulu, lalu disimpan ke variabel di sebelah kiri."
        ],
        kode: "total ← 0\ntotal ← total + 5\nTULIS total",
        ingat: "total ← total + 5 artinya: ambil nilai total yang lama, tambah 5, lalu simpan lagi ke total."
      },
      {
        judul: "Menelusuri nilai variabel",
        ilustrasi: "kode",
        isi: [
          "Untuk mengetahui hasil pseudocode, catat nilai setiap variabel setelah setiap baris. Catatan ini disebut tabel penelusuran (trace table).",
          "Variabel hanya menyimpan nilai terakhir. Nilai lama hilang begitu variabel diisi nilai baru."
        ],
        kode: "1  a ← 3          a = 3\n2  b ← a + 2      a = 3,  b = 5\n3  a ← b × 2      a = 10, b = 5\n4  TULIS a        keluaran: 10",
        ingat: "Telusuri baris demi baris, jangan menebak dari baris terakhir saja."
      }
    ],
    9: [
      {
        judul: "JIKA dan SELAIN ITU",
        ilustrasi: "kode",
        isi: [
          "Percabangan memilih satu dari dua jalur berdasarkan syarat.",
          "Kalau syaratnya T, baris setelah JIKA dijalankan. Kalau F, baris setelah SELAIN ITU yang dijalankan."
        ],
        kode: "JIKA nilai ≥ 70 MAKA\n    TULIS \"Lulus\"\nSELAIN ITU\n    TULIS \"Belum lulus\"\nSELESAI JIKA",
        ingat: "Hanya satu jalur yang dijalankan, tidak pernah keduanya."
      },
      {
        judul: "Syarat dan operator perbandingan",
        ilustrasi: "kode",
        isi: [
          "Syarat percabangan bernilai T atau F. Tulisan nilai ≥ 70 sendiri masih kalimat terbuka, tetapi saat program berjalan variabelnya sudah berisi angka, jadi syaratnya menjadi proposisi.",
          "Biasanya syarat memakai operator perbandingan. Syarat juga bisa digabung dengan AND, OR, dan NOT dari Bab 1."
        ],
        kode: "=   sama dengan\n≠   tidak sama dengan\n<   lebih kecil\n>   lebih besar\n≤   lebih kecil atau sama\n≥   lebih besar atau sama",
        contoh: "Kalau suhu = 30, syarat suhu > 30 bernilai F, tetapi suhu ≥ 30 bernilai T. Syarat gabungan seperti nilai ≥ 70 AND hadir ≥ 80 hanya T kalau keduanya T.",
        ingat: "Perhatikan bedanya > dan ≥ saat nilainya tepat di batas."
      },
      {
        judul: "Percabangan bertingkat",
        ilustrasi: "kode",
        isi: [
          "Kalau pilihannya lebih dari dua, pakai SELAIN JIKA untuk menambah syarat.",
          "Syarat diperiksa dari atas ke bawah. Begitu ada syarat yang T, jalurnya dijalankan dan sisanya dilewati."
        ],
        kode: "JIKA nilai ≥ 90 MAKA\n    predikat ← \"A\"\nSELAIN JIKA nilai ≥ 80 MAKA\n    predikat ← \"B\"\nSELAIN JIKA nilai ≥ 70 MAKA\n    predikat ← \"C\"\nSELAIN ITU\n    predikat ← \"D\"\nSELESAI JIKA",
        contoh: "Untuk nilai 85, syarat pertama F, syarat kedua T, jadi predikat berisi B dan syarat lainnya tidak diperiksa lagi.",
        ingat: "Urutan syarat penting: yang paling ketat ditulis paling atas."
      }
    ],
    10: [
      {
        judul: "Perulangan UNTUK",
        ilustrasi: "kode",
        isi: [
          "Perulangan mengulang langkah yang sama tanpa menulisnya berkali-kali.",
          "UNTUK dipakai kalau jumlah putaran sudah diketahui. Variabel penghitung seperti i otomatis bertambah 1 di setiap putaran."
        ],
        kode: "UNTUK i ← 1 SAMPAI 3\n    TULIS i\nSELESAI UNTUK",
        contoh: "Keluarannya 1, 2, lalu 3. Jumlah putaran = nilai akhir − nilai awal + 1.",
        ingat: "UNTUK i ← 1 SAMPAI 3 berarti 3 putaran: i = 1, 2, lalu 3."
      },
      {
        judul: "Perulangan SELAMA",
        ilustrasi: "kode",
        isi: [
          "SELAMA mengulang langkah selama syaratnya T. Syarat diperiksa sebelum setiap putaran.",
          "Di dalam perulangan harus ada langkah yang mengubah syarat. Kalau tidak, syaratnya T terus dan perulangan tidak pernah berhenti."
        ],
        kode: "n ← 1\nSELAMA n ≤ 3 LAKUKAN\n    TULIS n\n    n ← n + 1\nSELESAI SELAMA",
        contoh: "Setelah n menjadi 4, syarat n ≤ 3 bernilai F dan perulangan berhenti.",
        ingat: "Pakai SELAMA kalau jumlah putaran belum pasti."
      },
      {
        judul: "Akumulator dalam perulangan",
        ilustrasi: "kode",
        isi: [
          "Akumulator adalah variabel yang mengumpulkan hasil dari setiap putaran, misalnya untuk menjumlahkan.",
          "Nilai awal akumulator diisi sebelum perulangan, lalu ditambah di dalam perulangan."
        ],
        kode: "total ← 0\nUNTUK i ← 1 SAMPAI 4\n    total ← total + i\nSELESAI UNTUK\nTULIS total        keluaran: 10",
        contoh: "total berubah 0 → 1 → 3 → 6 → 10.",
        ingat: "Isi nilai awal akumulator di luar perulangan, bukan di dalamnya."
      }
    ]
  },

  /* ---------- Latihan ---------- */
  /* Program contoh simulator pseudocode. modul = modul paling awal yang boleh menampilkannya, bawaan = yang
   * dibuka pertama di modul itu. masukan = isi awal kotak Masukan untuk setiap BACA. */
  simulator: [
    { id: "sapa", modul: 8, nama: "Sapa nama", masukan: { nama: "Sari" }, kode: "BACA nama\nTULIS \"Halo, \" + nama" },
    { id: "telusur", modul: 8, bawaan: true, nama: "Telusuri a dan b", masukan: {}, kode: "a ← 3\nb ← a + 2\na ← b × 2\nTULIS a" },
    { id: "luas", modul: 8, nama: "Luas persegi panjang", masukan: { panjang: "6", lebar: "4" }, kode: "BACA panjang\nBACA lebar\nluas ← panjang × lebar\nTULIS \"Luas: \" + luas" },
    { id: "lulus", modul: 9, nama: "Lulus atau belum", masukan: { nilai: "65" }, kode: "BACA nilai\nJIKA nilai ≥ 70 MAKA\n    TULIS \"Lulus\"\nSELAIN ITU\n    TULIS \"Belum lulus\"\nSELESAI JIKA" },
    { id: "predikat", modul: 9, bawaan: true, nama: "Predikat nilai", masukan: { nilai: "85" }, kode: "BACA nilai\nJIKA nilai ≥ 90 MAKA\n    predikat ← \"A\"\nSELAIN JIKA nilai ≥ 80 MAKA\n    predikat ← \"B\"\nSELAIN JIKA nilai ≥ 70 MAKA\n    predikat ← \"C\"\nSELAIN ITU\n    predikat ← \"D\"\nSELESAI JIKA\nTULIS predikat" },
    { id: "genap", modul: 10, bawaan: true, nama: "Hitung angka genap", masukan: { n: "5" }, kode: "BACA n\ngenap ← 0\nUNTUK i ← 1 SAMPAI n\n    JIKA i mod 2 = 0 MAKA\n        genap ← genap + 1\n        TULIS i\n    SELESAI JIKA\nSELESAI UNTUK\nTULIS \"Genap: \" + genap" },
    { id: "jumlah", modul: 10, nama: "Jumlah 1 sampai n", masukan: { n: "4" }, kode: "BACA n\ntotal ← 0\nUNTUK i ← 1 SAMPAI n\n    total ← total + i\nSELESAI UNTUK\nTULIS total" },
    { id: "selama", modul: 10, nama: "Tulis 1 sampai 3", masukan: {}, kode: "n ← 1\nSELAMA n ≤ 3 LAKUKAN\n    TULIS n\n    n ← n + 1\nSELESAI SELAMA" },
    { id: "kosong", modul: 8, nama: "Tulis sendiri", masukan: {}, kode: "" }
  ],

  latihan: {
    proposisi: [
      { teks: "Jakarta adalah ibu kota Indonesia.", jawaban: "ya", alasan: "Bisa dinilai, dan nilainya benar." },
      { teks: "Tolong tutup pintunya!", jawaban: "bukan", alasan: "Kalimat perintah tidak bisa dinilai benar atau salah." },
      { teks: "2 + 3 = 7", jawaban: "ya", alasan: "Bisa dinilai. Nilainya salah, tapi tetap proposisi." },
      { teks: "x + 1 = 5", jawaban: "bukan", alasan: "Kalimat terbuka: nilainya bergantung pada x." },
      { teks: "Semoga besok cerah.", jawaban: "bukan", alasan: "Kalimat harapan tidak bisa dinilai." },
      { teks: "Semua bilangan genap habis dibagi 2.", jawaban: "ya", alasan: "Bisa dinilai, dan nilainya benar." }
    ],
    tabel: [
      { ekspresi: "(p ∨ q) ∧ ¬p", kolom: ["¬p", "p ∨ q", "hasil"], fungsi: ["notp", "or", "orAndNotp"] },
      { ekspresi: "¬(p ∧ q)", kolom: ["p ∧ q", "hasil"], fungsi: ["and", "nand"] },
      { ekspresi: "(p ∧ q) ∨ ¬q", kolom: ["p ∧ q", "¬q", "hasil"], fungsi: ["and", "notq", "andOrNotq"] }
    ],
    implikasi: [
      { p: true, q: true, kejadian: "Hujan, jalan basah" },
      { p: true, q: false, kejadian: "Hujan, tapi jalan kering" },
      { p: false, q: true, kejadian: "Tidak hujan, jalan basah karena disiram" },
      { p: false, q: false, kejadian: "Tidak hujan, jalan kering" }
    ],
    ekuivalensi: [
      { kiri: "¬(p ∧ q)", kanan: "¬p ∨ ¬q" },
      { kiri: "¬(p ∨ q)", kanan: "¬p ∧ ¬q" },
      { kiri: "p → q", kanan: "¬p ∨ q" },
      { kiri: "¬¬p", kanan: "p" }
    ],
    komputasi: [
      "Kupas kulit luar kabel sekitar 2 cm",
      "Urutkan 8 kabel kecil sesuai standar T568B",
      "Ratakan ujung kabel lalu potong rapi",
      "Masukkan kabel ke konektor RJ45 sampai mentok",
      "Jepit konektor dengan tang crimping"
    ],
    flowchart: {
      blok: [
        { id: "mulai", bentuk: "terminal", label: "Mulai" },
        { id: "input", bentuk: "io", label: "Input n" },
        { id: "cek", bentuk: "keputusan", label: "n mod 2 = 0?" },
        { id: "genap", bentuk: "io", label: "Tampilkan \"Genap\"" },
        { id: "ganjil", bentuk: "io", label: "Tampilkan \"Ganjil\"" },
        { id: "selesai", bentuk: "terminal", label: "Selesai" }
      ],
      slot: [
        { id: "s1", nama: "langkah 1", benar: "mulai" },
        { id: "s2", nama: "langkah 2", benar: "input" },
        { id: "s3", nama: "langkah 3", benar: "cek" },
        { id: "ya", nama: "cabang Ya", benar: "genap" },
        { id: "tidak", nama: "cabang Tidak", benar: "ganjil" },
        { id: "s6", nama: "langkah terakhir", benar: "selesai" }
      ]
    },
    gerbang: [
      { gerbang: "AND", teks: "Atur saklar A dan B supaya LED menyala." },
      { gerbang: "OR", teks: "Pakai gerbang OR. Nyalakan LED dengan hanya satu saklar yang T.", satuSaja: true },
      { gerbang: "NOT", teks: "Pakai gerbang NOT. Buat LED menyala." }
    ],
    perulangan: { sampai: 4, opsi: ["3 LED", "4 LED", "5 LED", "Tidak ada"], benar: 1 }
  },

  /* ---------- Kuis ----------
   * Tiap modul punya bank 20 soal pilihan ganda (opsi 0-3). Satu percobaan memakai 10 soal acak dari situ.
   * Urutan soal dan opsi diacak, jadi teks soal tidak boleh merujuk soal lain atau huruf opsi.
   * `id` tidak boleh berubah atau dipakai ulang, karena menghubungkan soal dengan kunci dan penjelasannya
   * di config/kuis.php. Server mengirim kunci setelah siswa menjawab. Versi demo menambahkannya saat
   * dibangun (tools/kunci_demo.php).
   */
  kuis: {
    1: [
      { id: "1-01", soal: "Mana yang merupakan proposisi?", opsi: ["Ayo belajar!", "5 adalah bilangan genap.", "Apakah kamu lapar?", "Semoga lulus."], topik: "Apa itu Proposisi?" },
      { id: "1-02", soal: "Kalimat \"x + 2 = 10\" termasuk…", opsi: ["Proposisi bernilai T", "Proposisi bernilai F", "Kalimat terbuka, bukan proposisi", "Kalimat perintah"], topik: "Kalimat yang bukan proposisi" },
      { id: "1-03", soal: "Proposisi \"2 + 3 = 7\" bernilai…", opsi: ["T (benar)", "F (salah)", "Bukan proposisi", "T dan F"], topik: "Apa itu Proposisi?" },
      { id: "1-04", soal: "Kalimat \"Tolong matikan komputer itu.\" termasuk…", opsi: ["Proposisi bernilai T", "Proposisi bernilai F", "Bukan proposisi, karena kalimat perintah", "Kalimat terbuka"], topik: "Kalimat yang bukan proposisi" },
      { id: "1-05", soal: "Mana yang BUKAN proposisi?", opsi: ["Kabel UTP memiliki 8 inti kabel.", "Router adalah perangkat jaringan.", "1 byte sama dengan 8 bit.", "Berapa harga switch itu?"], topik: "Kalimat yang bukan proposisi" },
      { id: "1-06", soal: "p: \"Kabel LAN memakai konektor RJ45.\" Maka p adalah…", opsi: ["Variabel proposisi bernilai T", "Variabel proposisi bernilai F", "Kalimat terbuka", "Operator logika"], topik: "Variabel proposisi" },
      { id: "1-07", soal: "Sebuah proposisi tidak boleh bernilai…", opsi: ["T saja", "F saja", "Salah", "T dan F sekaligus"], topik: "Apa itu Proposisi?" },
      { id: "1-08", soal: "Kalimat \"y > 3\" bisa menjadi proposisi kalau…", opsi: ["Ditambah tanda seru", "Nilai y sudah ditentukan, misalnya y = 5", "Diubah menjadi pertanyaan", "Tidak pernah bisa"], topik: "Kalimat yang bukan proposisi" },
      { id: "1-09", soal: "Huruf yang biasa dipakai sebagai variabel proposisi adalah…", opsi: ["T dan F", "p dan q", "∧ dan ∨", "1 dan 0"], topik: "Variabel proposisi" },
      { id: "1-10", soal: "\"Semoga jaringan sekolah cepat hari ini.\" termasuk…", opsi: ["Proposisi bernilai T", "Proposisi bernilai F", "Kalimat terbuka", "Bukan proposisi, karena kalimat harapan"], topik: "Kalimat yang bukan proposisi" },
      { id: "1-11", soal: "Mana proposisi yang bernilai T?", opsi: ["10 adalah bilangan ganjil.", "3 × 4 = 12", "7 lebih kecil dari 2.", "Satu minggu ada 8 hari."], topik: "Apa itu Proposisi?" },
      { id: "1-12", soal: "Mana proposisi yang bernilai F?", opsi: ["Satu jam sama dengan 60 menit.", "9 adalah bilangan ganjil.", "6 + 1 = 8", "Keyboard adalah perangkat input."], topik: "Apa itu Proposisi?" },
      { id: "1-13", soal: "Kenapa \"4 × 2 = 9\" tetap disebut proposisi?", opsi: ["Karena memuat angka", "Karena semua kalimat adalah proposisi", "Karena nilainya benar", "Karena bisa dinilai, walau nilainya salah"], topik: "Apa itu Proposisi?" },
      { id: "1-14", soal: "Kalimat \"Apakah servernya sudah menyala?\" termasuk…", opsi: ["Bukan proposisi, karena kalimat tanya", "Proposisi bernilai T", "Proposisi bernilai F", "Kalimat terbuka"], topik: "Kalimat yang bukan proposisi" },
      { id: "1-15", soal: "Mana yang termasuk kalimat terbuka?", opsi: ["8 > 5", "x − 3 = 4", "Matikan lampunya!", "2 adalah bilangan genap."], topik: "Kalimat yang bukan proposisi" },
      { id: "1-16", soal: "Dalam kalimat \"x + 4 = 9\", x diganti 5. Kalimat itu menjadi…", opsi: ["Kalimat perintah", "Proposisi bernilai F", "Proposisi bernilai T", "Tetap kalimat terbuka"], topik: "Kalimat yang bukan proposisi" },
      { id: "1-17", soal: "Dalam kalimat \"n < 10\", n diganti 12. Kalimat itu menjadi…", opsi: ["Proposisi bernilai F", "Proposisi bernilai T", "Tetap kalimat terbuka", "Kalimat harapan"], topik: "Kalimat yang bukan proposisi" },
      { id: "1-18", soal: "Apa gunanya variabel proposisi seperti p dan q?", opsi: ["Mengubah nilai kalimat menjadi T", "Mengganti tanda baca", "Menghitung jumlah kata", "Menamai proposisi supaya penulisannya ringkas"], topik: "Variabel proposisi" },
      { id: "1-19", soal: "q: \"Satu tahun ada 10 bulan.\" Nilai q adalah…", opsi: ["T", "F", "Tidak bisa ditentukan", "T dan F"], topik: "Variabel proposisi" },
      { id: "1-20", soal: "Pertanyaan yang tepat untuk memeriksa apakah sebuah kalimat adalah proposisi adalah…", opsi: ["Apakah kalimatnya panjang?", "Apakah kalimatnya memuat angka?", "Bisakah kalimat ini dinilai benar atau salah?", "Apakah kalimatnya sopan?"], topik: "Kalimat yang bukan proposisi" }
    ],
    2: [
      { id: "2-01", soal: "p = T dan q = F. Berapa nilai p ∨ q?", opsi: ["T", "F", "Tidak bisa ditentukan", "T dan F"], topik: "Operator OR" },
      { id: "2-02", soal: "Berapa nilai ¬F?", opsi: ["F", "T", "¬T", "Tidak ada"], topik: "Negasi (NOT)" },
      { id: "2-03", soal: "Kapan p ∧ q bernilai T?", opsi: ["Kalau salah satu T", "Kalau keduanya F", "Kalau keduanya T", "Selalu"], topik: "Operator AND" },
      { id: "2-04", soal: "p = T dan q = T. Berapa nilai p ∨ q?", opsi: ["F", "Tidak bisa ditentukan", "Bukan proposisi", "T"], topik: "Operator OR" },
      { id: "2-05", soal: "Kapan p ∨ q bernilai F?", opsi: ["Kalau p = T", "Kalau q = T", "Kalau p dan q sama-sama F", "Kalau p dan q sama-sama T"], topik: "Operator OR" },
      { id: "2-06", soal: "p: \"Kabel terpasang\" bernilai T. Berapa nilai ¬p?", opsi: ["F", "T", "¬F", "Tidak bisa ditentukan"], topik: "Negasi (NOT)" },
      { id: "2-07", soal: "Berapa nilai ¬¬T?", opsi: ["F", "¬T", "T", "Tidak ada"], topik: "Negasi (NOT)" },
      { id: "2-08", soal: "Lampu hanya menyala kalau saklar A dan saklar B sama-sama dinyalakan. Operator yang cocok adalah…", opsi: ["AND", "OR", "NOT", "Implikasi"], topik: "Operator AND" },
      { id: "2-09", soal: "p = F dan q = T. Berapa nilai p ∧ ¬q?", opsi: ["T", "F", "Tidak bisa ditentukan", "¬F"], topik: "Operator AND" },
      { id: "2-10", soal: "p = F dan q = F. Berapa nilai ¬p ∨ q?", opsi: ["F", "Tidak bisa ditentukan", "Bukan proposisi", "T"], topik: "Operator OR" },
      { id: "2-11", soal: "p = F dan q = T. Berapa nilai p ∧ q?", opsi: ["T", "F", "Tidak bisa ditentukan", "T dan F"], topik: "Operator AND" },
      { id: "2-12", soal: "Dari empat baris tabel p ∧ q, berapa baris yang bernilai T?", opsi: ["1", "2", "3", "4"], topik: "Operator AND" },
      { id: "2-13", soal: "Simbol ∨ dibaca…", opsi: ["\"dan\"", "\"tidak\"", "\"atau\"", "\"maka\""], topik: "Operator OR" },
      { id: "2-14", soal: "Simbol ¬ dibaca…", opsi: ["\"dan\"", "\"atau\"", "\"jika dan hanya jika\"", "\"tidak\" atau \"bukan\""], topik: "Negasi (NOT)" },
      { id: "2-15", soal: "Siswa boleh masuk lab kalau membawa kartu pelajar atau surat izin. Siapa yang TIDAK boleh masuk?", opsi: ["Siswa yang hanya membawa kartu pelajar", "Siswa yang hanya membawa surat izin", "Siswa yang membawa keduanya", "Siswa yang tidak membawa kartu pelajar maupun surat izin"], topik: "Operator OR" },
      { id: "2-16", soal: "p: \"Monitor menyala.\" Kalimat untuk ¬p adalah…", opsi: ["Monitor tidak menyala.", "Monitor menyala terang.", "Monitor dan CPU menyala.", "Apakah monitor menyala?"], topik: "Negasi (NOT)" },
      { id: "2-17", soal: "p = T dan q = F. Berapa nilai p ∧ ¬q?", opsi: ["F", "T", "¬T", "Tidak bisa ditentukan"], topik: "Operator AND" },
      { id: "2-18", soal: "p = T dan q = T. Berapa nilai ¬(p ∧ q)?", opsi: ["T", "Tidak bisa ditentukan", "F", "T dan F"], topik: "Negasi (NOT)" },
      { id: "2-19", soal: "p = T, tetapi nilai q belum diketahui. Berapa nilai p ∨ q?", opsi: ["F", "T", "Selalu sama dengan q", "Tidak bisa ditentukan"], topik: "Operator OR" },
      { id: "2-20", soal: "p = F, tetapi nilai q belum diketahui. Berapa nilai p ∧ q?", opsi: ["T", "Selalu sama dengan q", "Tidak bisa ditentukan", "F"], topik: "Operator AND" }
    ],
    3: [
      { id: "3-01", soal: "Kapan p → q bernilai F?", opsi: ["p = T, q = T", "p = T, q = F", "p = F, q = T", "p = F, q = F"], topik: "Implikasi" },
      { id: "3-02", soal: "p = F dan q = T. Nilai p ↔ q adalah…", opsi: ["T", "F", "Tidak bisa ditentukan", "Sama dengan p → q"], topik: "Biimplikasi" },
      { id: "3-03", soal: "p = F dan q = F. Nilai p → q adalah…", opsi: ["T", "F", "Tidak bisa ditentukan", "Bukan proposisi"], topik: "Implikasi" },
      { id: "3-04", soal: "p = T dan q = T. Nilai p → q adalah…", opsi: ["F", "Tidak bisa ditentukan", "T", "Bukan proposisi"], topik: "Implikasi" },
      { id: "3-05", soal: "\"Kalau kamu lulus kuis, kamu dapat lencana.\" Kapan janji ini dilanggar?", opsi: ["Tidak lulus, tidak dapat lencana", "Tidak lulus, tapi dapat lencana", "Lulus dan dapat lencana", "Lulus, tapi tidak dapat lencana"], topik: "Implikasi" },
      { id: "3-06", soal: "p ↔ q bernilai T kalau…", opsi: ["p dan q nilainya sama", "p bernilai T", "q bernilai F", "p dan q nilainya berbeda"], topik: "Biimplikasi" },
      { id: "3-07", soal: "p = T dan q = F. Nilai p ↔ q adalah…", opsi: ["T", "F", "Sama dengan p", "Tidak bisa ditentukan"], topik: "Biimplikasi" },
      { id: "3-08", soal: "Kontraposisi dari p → q adalah…", opsi: ["q → p", "¬p → ¬q", "¬q → ¬p", "p ↔ q"], topik: "Kontraposisi" },
      { id: "3-09", soal: "Kontraposisi dari \"Kalau hujan, jalan basah\" adalah…", opsi: ["Kalau jalan basah, hujan", "Kalau tidak hujan, jalan tidak basah", "Kalau hujan, jalan tidak basah", "Kalau jalan tidak basah, tidak hujan"], topik: "Kontraposisi" },
      { id: "3-10", soal: "Ekspresi yang nilainya selalu sama dengan p → q adalah…", opsi: ["q → p", "¬q → ¬p", "¬p → ¬q", "p ∧ q"], topik: "Kontraposisi" },
      { id: "3-11", soal: "Dalam p → q, bagian p disebut…", opsi: ["Hasil", "Syarat", "Kontraposisi", "Negasi"], topik: "Implikasi" },
      { id: "3-12", soal: "p = F dan q = T. Nilai p → q adalah…", opsi: ["T", "F", "Tidak bisa ditentukan", "Bukan proposisi"], topik: "Implikasi" },
      { id: "3-13", soal: "p = F dan q = F. Nilai p ↔ q adalah…", opsi: ["F", "Tidak bisa ditentukan", "Sama dengan p", "T"], topik: "Biimplikasi" },
      { id: "3-14", soal: "p ↔ q dibaca…", opsi: ["\"kalau p maka q\"", "\"p atau q\"", "\"p jika dan hanya jika q\"", "\"tidak p dan tidak q\""], topik: "Biimplikasi" },
      { id: "3-15", soal: "Konvers dari p → q adalah…", opsi: ["q → p", "¬p → ¬q", "¬q → ¬p", "p ∧ q"], topik: "Kontraposisi" },
      { id: "3-16", soal: "Invers dari p → q adalah…", opsi: ["q → p", "¬p → ¬q", "¬q → ¬p", "q ↔ p"], topik: "Kontraposisi" },
      { id: "3-17", soal: "Kontraposisi dari \"Kalau baterai habis, laptop mati\" adalah…", opsi: ["Kalau laptop mati, baterai habis", "Kalau baterai tidak habis, laptop tidak mati", "Kalau laptop tidak mati, baterai tidak habis", "Kalau baterai habis, laptop tidak mati"], topik: "Kontraposisi" },
      { id: "3-18", soal: "\"LED menyala jika dan hanya jika saklar ON.\" Keadaan mana yang membuat pernyataan ini bernilai F?", opsi: ["Saklar ON dan LED menyala", "Saklar OFF dan LED mati", "Saklar ON, tetapi LED mati", "Tidak ada keadaan yang membuatnya F"], topik: "Biimplikasi" },
      { id: "3-19", soal: "Dari empat baris tabel p → q, berapa baris yang bernilai T?", opsi: ["1", "2", "3", "4"], topik: "Implikasi" },
      { id: "3-20", soal: "\"Kalau hujan, olahraga libur.\" Hari ini tidak hujan, tetapi olahraga tetap libur. Nilai pernyataan itu…", opsi: ["T, karena syaratnya tidak terjadi", "F, karena olahraga libur", "F, karena tidak hujan", "Tidak bisa ditentukan"], topik: "Implikasi" }
    ],
    4: [
      { id: "4-01", soal: "Berapa baris tabel kebenaran untuk 2 variabel?", opsi: ["2", "4", "6", "8"], topik: "Menghitung jumlah baris" },
      { id: "4-02", soal: "Berapa baris tabel kebenaran untuk 3 variabel (p, q, r)?", opsi: ["3", "6", "8", "9"], topik: "Menghitung jumlah baris" },
      { id: "4-03", soal: "Jika p = T dan q = F, berapa nilai dari p ∧ q?", opsi: ["T (benar)", "F (salah)", "Tidak bisa ditentukan", "T dan F sekaligus"], topik: "Apa itu Tabel Kebenaran?" },
      { id: "4-04", soal: "Di tabel p ∨ q, berapa baris yang bernilai T?", opsi: ["1", "2", "3", "4"], topik: "Apa itu Tabel Kebenaran?" },
      { id: "4-05", soal: "Urutan baris yang dianjurkan untuk 2 variabel adalah…", opsi: ["TT, TF, FT, FF", "FF, TT, TF, FT", "TF, FT, TT, FF", "Bebas, asal 3 baris"], topik: "Apa itu Tabel Kebenaran?" },
      { id: "4-06", soal: "Jika p = F, berapa nilai ¬p?", opsi: ["F", "¬T", "Tidak bisa ditentukan", "T"], topik: "Apa itu Tabel Kebenaran?" },
      { id: "4-07", soal: "Berapa nilai ¬(p ∨ q) saat p = F dan q = F?", opsi: ["F", "Tidak bisa ditentukan", "Sama dengan p", "T"], topik: "Menghitung jumlah baris" },
      { id: "4-08", soal: "Di tabel p ∧ q, berapa baris yang bernilai F?", opsi: ["1", "2", "3", "4"], topik: "Apa itu Tabel Kebenaran?" },
      { id: "4-09", soal: "Kolom bantu di tabel kebenaran dipakai untuk…", opsi: ["Menghias tabel", "Menghitung bagian ekspresi sebelum hasil akhir", "Menambah variabel", "Mengganti kolom p"], topik: "Menghitung jumlah baris" },
      { id: "4-10", soal: "p = T dan q = T. Berapa nilai (p ∨ q) ∧ ¬p?", opsi: ["T", "Tidak bisa ditentukan", "T dan F", "F"], topik: "Menghitung jumlah baris" },
      { id: "4-11", soal: "Berapa baris tabel kebenaran untuk 4 variabel?", opsi: ["8", "12", "16", "4"], topik: "Menghitung jumlah baris" },
      { id: "4-12", soal: "Berapa baris tabel kebenaran untuk 1 variabel?", opsi: ["2", "1", "4", "0"], topik: "Menghitung jumlah baris" },
      { id: "4-13", soal: "Jumlah baris tabel kebenaran untuk n variabel adalah…", opsi: ["n × 2", "2 pangkat n", "n pangkat 2", "n + 2"], topik: "Menghitung jumlah baris" },
      { id: "4-14", soal: "Di satu baris tabel kebenaran, sebuah variabel bisa bernilai…", opsi: ["T saja", "T, F, atau kosong", "Angka 1 sampai 4", "T atau F"], topik: "Apa itu Tabel Kebenaran?" },
      { id: "4-15", soal: "Tabel untuk ¬p punya 2 baris. Berapa baris yang hasilnya T?", opsi: ["0", "1", "2", "4"], topik: "Apa itu Tabel Kebenaran?" },
      { id: "4-16", soal: "Kenapa semua kombinasi T dan F ditulis di tabel kebenaran?", opsi: ["Supaya tidak ada kemungkinan yang terlewat", "Supaya tabelnya terlihat panjang", "Supaya semua hasilnya T", "Supaya jumlah variabelnya berkurang"], topik: "Kenapa perlu tabel?" },
      { id: "4-17", soal: "p: \"Hujan\" dan q: \"Bawa payung\". Baris p = T dan q = F berarti…", opsi: ["Hujan dan bawa payung", "Tidak hujan, tetapi bawa payung", "Hujan, tetapi tidak bawa payung", "Tidak hujan dan tidak bawa payung"], topik: "Kenapa perlu tabel?" },
      { id: "4-18", soal: "Kolom bantu untuk menghitung (p ∨ q) ∧ ¬p adalah…", opsi: ["p ∧ q dan ¬q", "p ∨ q dan ¬p", "p → q saja", "¬q saja"], topik: "Menghitung jumlah baris" },
      { id: "4-19", soal: "p = F dan q = T. Berapa nilai (p ∨ q) ∧ ¬p?", opsi: ["F", "Tidak bisa ditentukan", "T dan F", "T"], topik: "Menghitung jumlah baris" },
      { id: "4-20", soal: "Di tabel ¬(p ∧ q), berapa baris yang bernilai T?", opsi: ["1", "2", "3", "4"], topik: "Menghitung jumlah baris" }
    ],
    5: [
      { id: "5-01", soal: "¬(p ∧ q) ekuivalen dengan…", opsi: ["¬p ∧ ¬q", "¬p ∨ ¬q", "p ∨ q", "p ∧ ¬q"], topik: "Hukum De Morgan" },
      { id: "5-02", soal: "¬(p ∨ q) ekuivalen dengan…", opsi: ["¬p ∧ ¬q", "¬p ∨ ¬q", "p ∧ q", "¬p ∨ q"], topik: "Hukum De Morgan" },
      { id: "5-03", soal: "Dua ekspresi disebut ekuivalen kalau…", opsi: ["Hurufnya sama", "Nilainya sama di setiap baris", "Panjangnya sama", "Sama-sama bernilai T"], topik: "Ekuivalensi" },
      { id: "5-04", soal: "¬¬p ekuivalen dengan…", opsi: ["¬p", "p ∧ ¬p", "T", "p"], topik: "Hukum logika lainnya" },
      { id: "5-05", soal: "p ∧ q ekuivalen dengan…", opsi: ["q ∧ p", "p ∨ q", "¬p ∧ ¬q", "q → p"], topik: "Hukum logika lainnya" },
      { id: "5-06", soal: "p → q ekuivalen dengan…", opsi: ["p ∧ ¬q", "q → p", "¬p ∨ q", "¬p ∧ q"], topik: "Hukum logika lainnya" },
      { id: "5-07", soal: "Negasi dari \"Saya membawa laptop dan charger\" adalah…", opsi: ["Saya tidak membawa laptop dan tidak membawa charger", "Saya tidak membawa laptop atau tidak membawa charger", "Saya membawa laptop atau charger", "Saya tidak membawa laptop"], topik: "Hukum De Morgan" },
      { id: "5-08", soal: "Negasi dari \"Wi-Fi menyala atau kabel LAN tersambung\" adalah…", opsi: ["Wi-Fi tidak menyala atau kabel LAN tidak tersambung", "Wi-Fi menyala dan kabel LAN tersambung", "Wi-Fi tidak menyala dan kabel LAN tidak tersambung", "Kabel LAN tidak tersambung"], topik: "Hukum De Morgan" },
      { id: "5-09", soal: "Cara paling pasti membuktikan dua ekspresi ekuivalen adalah…", opsi: ["Mencoba satu baris saja", "Menghitung jumlah hurufnya", "Melihat operatornya sama atau tidak", "Membandingkan kolom keduanya di tabel kebenaran"], topik: "Ekuivalensi" },
      { id: "5-10", soal: "p = T dan q = F. Nilai ¬(p ∧ q) dan ¬p ∨ ¬q berturut-turut adalah…", opsi: ["T dan T", "T dan F", "F dan T", "F dan F"], topik: "Hukum De Morgan" },
      { id: "5-11", soal: "p ∨ q ekuivalen dengan…", opsi: ["p ∧ q", "q ∨ p", "¬p ∨ ¬q", "q → p"], topik: "Hukum logika lainnya" },
      { id: "5-12", soal: "¬(¬p ∧ q) ekuivalen dengan…", opsi: ["p ∨ ¬q", "¬p ∨ ¬q", "p ∧ ¬q", "¬p ∨ q"], topik: "Hukum De Morgan" },
      { id: "5-13", soal: "Simbol ≡ dibaca…", opsi: ["\"lebih besar dari\"", "\"kalau … maka …\"", "\"tidak sama dengan\"", "\"ekuivalen dengan\""], topik: "Ekuivalensi" },
      { id: "5-14", soal: "Paling sedikit berapa baris tabel yang harus berbeda supaya dua ekspresi dinyatakan TIDAK ekuivalen?", opsi: ["Satu", "Dua", "Separuh dari semua baris", "Semua baris"], topik: "Ekuivalensi" },
      { id: "5-15", soal: "p = F dan q = F. Nilai ¬(p ∨ q) dan ¬p ∧ ¬q berturut-turut adalah…", opsi: ["F dan F", "T dan F", "T dan T", "F dan T"], topik: "Hukum De Morgan" },
      { id: "5-16", soal: "\"Kalau hujan, jalan basah\" ekuivalen dengan…", opsi: ["Hujan dan jalan tidak basah", "Tidak hujan atau jalan basah", "Hujan atau jalan basah", "Tidak hujan dan jalan basah"], topik: "Hukum logika lainnya" },
      { id: "5-17", soal: "¬¬¬p ekuivalen dengan…", opsi: ["p", "T", "F", "¬p"], topik: "Hukum logika lainnya" },
      { id: "5-18", soal: "Mana pasangan yang TIDAK ekuivalen?", opsi: ["p ∧ q dan q ∧ p", "¬¬p dan p", "p → q dan q → p", "¬(p ∨ q) dan ¬p ∧ ¬q"], topik: "Ekuivalensi" },
      { id: "5-19", soal: "Saat NOT masuk ke dalam kurung pada ¬(p ∨ q), tanda ∨ menjadi…", opsi: ["→", "∧", "↔", "Tetap ∨"], topik: "Hukum De Morgan" },
      { id: "5-20", soal: "\"Tidak benar bahwa printer rusak dan kertas habis\" sama artinya dengan…", opsi: ["Printer tidak rusak atau kertas tidak habis", "Printer tidak rusak dan kertas tidak habis", "Printer rusak atau kertas habis", "Printer rusak dan kertas tidak habis"], topik: "Hukum De Morgan" }
    ],
    6: [
      { id: "6-01", soal: "Memecah masalah besar menjadi langkah kecil disebut…", opsi: ["Abstraksi", "Dekomposisi", "Algoritma", "Debugging"], topik: "Dekomposisi" },
      { id: "6-02", soal: "Langkah pertama memasang konektor LAN adalah…", opsi: ["Kupas kulit luar kabel", "Jepit konektor", "Potong rata ujung kabel", "Masukkan ke konektor"], topik: "Dekomposisi" },
      { id: "6-03", soal: "Ciri langkah algoritma yang baik adalah…", opsi: ["Acak", "Sepanjang mungkin", "Urut dan jelas", "Tanpa akhir"], topik: "Abstraksi dan algoritma" },
      { id: "6-04", soal: "Mengabaikan detail yang tidak penting untuk menyelesaikan masalah disebut…", opsi: ["Dekomposisi", "Pengenalan pola", "Algoritma", "Abstraksi"], topik: "Abstraksi dan algoritma" },
      { id: "6-05", soal: "Kabel straight dan cross dibuat dengan langkah yang hampir sama. Menyadari kesamaan ini disebut…", opsi: ["Abstraksi", "Pengenalan pola", "Debugging", "Dekomposisi"], topik: "Pengenalan pola" },
      { id: "6-06", soal: "Untuk menghitung rata-rata nilai kelas, informasi mana yang TIDAK penting?", opsi: ["Nilai setiap siswa", "Jumlah siswa", "Warna seragam siswa", "Rumus rata-rata"], topik: "Abstraksi dan algoritma" },
      { id: "6-07", soal: "Urutan langkah yang jelas dan berakhir untuk menyelesaikan masalah disebut…", opsi: ["Algoritma", "Pola", "Variabel", "Data"], topik: "Abstraksi dan algoritma" },
      { id: "6-08", soal: "\"Membuat website sekolah\" dipecah jadi desain, menulis isi, membuat halaman, lalu uji coba. Ini contoh…", opsi: ["Abstraksi", "Pengenalan pola", "Dekomposisi", "Perulangan"], topik: "Dekomposisi" },
      { id: "6-09", soal: "Kenapa pengenalan pola berguna?", opsi: ["Supaya langkahnya makin panjang", "Supaya cara lama bisa dipakai lagi untuk masalah yang mirip", "Supaya tidak perlu algoritma", "Supaya detail penting dibuang"], topik: "Pengenalan pola" },
      { id: "6-10", soal: "Dalam algoritma membuka website, \"Buka browser\" harus dilakukan sebelum…", opsi: ["Nyalakan komputer", "Colokkan kabel listrik", "Tekan tombol power", "Ketik alamat website"], topik: "Abstraksi dan algoritma" },
      { id: "6-11", soal: "Persiapan acara kelas dibagi menjadi tugas konsumsi, dekorasi, dan dokumentasi. Ini contoh…", opsi: ["Abstraksi", "Pengenalan pola", "Debugging", "Dekomposisi"], topik: "Dekomposisi" },
      { id: "6-12", soal: "Kenapa masalah besar perlu didekomposisi?", opsi: ["Supaya tiap bagian lebih mudah dikerjakan", "Supaya masalahnya bertambah banyak", "Supaya masalahnya tidak perlu diselesaikan", "Supaya urutannya jadi acak"], topik: "Dekomposisi" },
      { id: "6-13", soal: "Cara membuat daftar hadir dipakai lagi untuk membuat daftar pinjam buku karena bentuknya mirip. Ini contoh…", opsi: ["Dekomposisi", "Pengenalan pola", "Abstraksi", "Debugging"], topik: "Pengenalan pola" },
      { id: "6-14", soal: "Peta jalur bus hanya menampilkan halte dan rute, tanpa gambar pohon dan rumah. Ini contoh…", opsi: ["Dekomposisi", "Pengenalan pola", "Abstraksi", "Debugging"], topik: "Abstraksi dan algoritma" },
      { id: "6-15", soal: "Setiap angka di barisan 2, 4, 6, 8 bertambah 2. Angka berikutnya adalah…", opsi: ["9", "12", "16", "10"], topik: "Pengenalan pola" },
      { id: "6-16", soal: "Mana langkah yang paling jelas untuk ditulis dalam algoritma?", opsi: ["Tambahkan air secukupnya", "Tuang 200 ml air ke gelas", "Lakukan seperti biasa", "Kerjakan sampai terasa pas"], topik: "Abstraksi dan algoritma" },
      { id: "6-17", soal: "Sebuah daftar langkah terus berputar dan tidak pernah selesai. Ciri algoritma yang tidak dipenuhi adalah…", opsi: ["Urut", "Jelas", "Ada akhirnya", "Mudah dibaca"], topik: "Abstraksi dan algoritma" },
      { id: "6-18", soal: "Urutan yang benar untuk memasang konektor LAN adalah…", opsi: ["Kupas kabel, urutkan warna, potong rata, masukkan ke konektor, jepit", "Jepit, kupas kabel, masukkan ke konektor, urutkan warna, potong rata", "Masukkan ke konektor, jepit, potong rata, kupas kabel, urutkan warna", "Urutkan warna, jepit, kupas kabel, masukkan ke konektor, potong rata"], topik: "Dekomposisi" },
      { id: "6-19", soal: "Untuk mencari siswa tertinggi di kelas, data yang dibutuhkan adalah…", opsi: ["Hobi setiap siswa", "Warna tas setiap siswa", "Nomor sepatu setiap siswa", "Tinggi badan setiap siswa"], topik: "Abstraksi dan algoritma" },
      { id: "6-20", soal: "Pertanyaan yang paling membantu saat mengenali pola adalah…", opsi: ["Berapa panjang langkahnya?", "Pernahkah aku menyelesaikan masalah yang mirip?", "Apa warna yang cocok untuk hasilnya?", "Siapa yang membuat masalah ini?"], topik: "Pengenalan pola" }
    ],
    7: [
      { id: "7-01", soal: "Bentuk belah ketupat di flowchart berarti…", opsi: ["Mulai", "Proses", "Keputusan", "Input"], topik: "Simbol flowchart" },
      { id: "7-02", soal: "Bentuk jajar genjang dipakai untuk…", opsi: ["Input atau output", "Keputusan", "Selesai", "Panah"], topik: "Simbol flowchart" },
      { id: "7-03", soal: "Flowchart selalu diawali dengan…", opsi: ["Keputusan", "Mulai", "Proses", "Output"], topik: "Simbol flowchart" },
      { id: "7-04", soal: "Simbol persegi panjang dipakai untuk…", opsi: ["Keputusan", "Input", "Mulai", "Proses, misalnya menghitung"], topik: "Simbol flowchart" },
      { id: "7-05", soal: "Langkah \"luas ← panjang × lebar\" digambar dengan simbol…", opsi: ["Proses (persegi panjang)", "Keputusan (belah ketupat)", "Terminal (kapsul)", "Input/output (jajar genjang)"], topik: "Alur berurutan" },
      { id: "7-06", soal: "Langkah \"Input panjang dan lebar\" digambar dengan simbol…", opsi: ["Proses", "Input/output (jajar genjang)", "Keputusan", "Terminal"], topik: "Simbol flowchart" },
      { id: "7-07", soal: "Berapa jalan keluar dari simbol keputusan?", opsi: ["Satu", "Tiga", "Dua: Ya dan Tidak", "Tidak ada"], topik: "Keputusan di flowchart" },
      { id: "7-08", soal: "Flowchart dibaca dengan mengikuti…", opsi: ["Warna simbol", "Ukuran simbol", "Urutan abjad", "Arah panah"], topik: "Alur berurutan" },
      { id: "7-09", soal: "n = 7. Di keputusan \"n mod 2 = 0?\", jalur yang diambil adalah…", opsi: ["Ya, lalu tampilkan \"Genap\"", "Tidak, lalu tampilkan \"Ganjil\"", "Kedua jalur", "Flowchart berhenti"], topik: "Keputusan di flowchart" },
      { id: "7-10", soal: "Panjang = 5 dan lebar = 3. Output flowchart luas persegi panjang adalah…", opsi: ["15", "8", "53", "2"], topik: "Alur berurutan" },
      { id: "7-11", soal: "Simbol kapsul di flowchart dipakai untuk…", opsi: ["Mulai dan Selesai", "Proses", "Keputusan", "Input"], topik: "Simbol flowchart" },
      { id: "7-12", soal: "Setiap flowchart berakhir di simbol…", opsi: ["Input", "Keputusan", "Selesai", "Proses"], topik: "Simbol flowchart" },
      { id: "7-13", soal: "Langkah \"Tampilkan luas\" digambar dengan simbol…", opsi: ["Persegi panjang", "Jajar genjang", "Belah ketupat", "Kapsul"], topik: "Simbol flowchart" },
      { id: "7-14", soal: "Pertanyaan \"nilai ≥ 70?\" digambar dengan simbol…", opsi: ["Jajar genjang", "Persegi panjang", "Kapsul", "Belah ketupat"], topik: "Keputusan di flowchart" },
      { id: "7-15", soal: "Pada alur berurutan, setiap langkah dijalankan…", opsi: ["Tepat satu kali", "Tepat dua kali", "Hanya kalau syaratnya T", "Berulang tanpa henti"], topik: "Alur berurutan" },
      { id: "7-16", soal: "Flowchart berisi: Input a, lalu kuadrat ← a × a, lalu Output kuadrat. Untuk a = 6, keluarannya…", opsi: ["12", "6", "36", "66"], topik: "Alur berurutan" },
      { id: "7-17", soal: "Keputusan \"n mod 2 = 0?\" menampilkan \"Genap\" di jalur Ya dan \"Ganjil\" di jalur Tidak. Untuk n = 10, yang tampil adalah…", opsi: ["\"Ganjil\"", "\"Genap\"", "\"Genap\" dan \"Ganjil\"", "Tidak ada"], topik: "Keputusan di flowchart" },
      { id: "7-18", soal: "mod berarti sisa pembagian. Berapa hasil 9 mod 4?", opsi: ["2", "0", "4", "1"], topik: "Keputusan di flowchart" },
      { id: "7-19", soal: "Setelah melewati keputusan, jalur Ya dan jalur Tidak biasanya…", opsi: ["Bergabung lagi sebelum Selesai", "Dijalankan bersamaan", "Kembali ke Mulai", "Saling bertukar tempat"], topik: "Keputusan di flowchart" },
      { id: "7-20", soal: "Kenapa flowchart memakai bentuk simbol yang standar?", opsi: ["Supaya gambarnya berwarna", "Supaya langkahnya bertambah", "Supaya siapa pun membacanya dengan cara yang sama", "Supaya tidak perlu panah"], topik: "Simbol flowchart" }
    ],
    8: [
      { id: "8-01", soal: "Setelah total ← 2 lalu total ← total + 3, nilai total adalah…", opsi: ["2", "3", "5", "23"], topik: "Variabel dan penugasan" },
      { id: "8-02", soal: "Tanda ← pada pseudocode berarti…", opsi: ["Lebih kecil", "Isi dengan", "Kembali", "Sama dengan"], topik: "Variabel dan penugasan" },
      { id: "8-03", soal: "Variabel adalah…", opsi: ["Kotak penyimpan nilai", "Perintah cetak", "Jenis perulangan", "Bentuk flowchart"], topik: "Variabel dan penugasan" },
      { id: "8-04", soal: "Perintah pseudocode untuk menampilkan nilai ke layar adalah…", opsi: ["BACA", "SIMPAN", "ULANG", "TULIS"], topik: "Apa itu pseudocode?" },
      { id: "8-05", soal: "Perintah BACA nama dipakai untuk…", opsi: ["Menampilkan nama", "Menerima input dan menyimpannya di variabel nama", "Menghapus nama", "Mengulang nama"], topik: "Apa itu pseudocode?" },
      { id: "8-06", soal: "a ← 3, lalu b ← a + 2, lalu a ← b × 2. Berapa nilai a di akhir?", opsi: ["3", "5", "10", "6"], topik: "Menelusuri nilai variabel" },
      { id: "8-07", soal: "x ← 4 lalu x ← 9. Nilai x sekarang…", opsi: ["9", "4", "13", "4 dan 9"], topik: "Menelusuri nilai variabel" },
      { id: "8-08", soal: "Pseudocode dibaca dengan urutan…", opsi: ["Dari bawah ke atas", "Acak", "Dari baris terpanjang", "Dari atas ke bawah, satu baris satu langkah"], topik: "Apa itu pseudocode?" },
      { id: "8-09", soal: "a ← 2, b ← 5, a ← a + b, b ← a − 1. Nilai b di akhir adalah…", opsi: ["5", "6", "7", "4"], topik: "Menelusuri nilai variabel" },
      { id: "8-10", soal: "Tabel penelusuran (trace table) dipakai untuk…", opsi: ["Mencatat nilai setiap variabel setelah setiap baris", "Menggambar flowchart", "Menghitung jumlah baris kode", "Mengganti nama variabel"], topik: "Menelusuri nilai variabel" },
      { id: "8-11", soal: "x ← 6, lalu x ← x − 2. Nilai x sekarang…", opsi: ["6", "4", "2", "8"], topik: "Variabel dan penugasan" },
      { id: "8-12", soal: "BACA nama, lalu TULIS \"Halo, \" + nama. Kalau pengguna mengetik Sari, keluarannya…", opsi: ["Halo, nama", "Sari", "nama", "Halo, Sari"], topik: "Apa itu pseudocode?" },
      { id: "8-13", soal: "Pada b ← a + 2, bagian mana yang dihitung lebih dulu?", opsi: ["a + 2", "b", "Tanda ←", "Tidak ada yang dihitung"], topik: "Variabel dan penugasan" },
      { id: "8-14", soal: "Pseudocode yang baik seharusnya…", opsi: ["Hanya bisa dibaca komputer", "Terikat pada satu bahasa pemrograman", "Bisa dipahami tanpa tahu bahasa pemrograman", "Ditulis dalam satu baris panjang"], topik: "Apa itu pseudocode?" },
      { id: "8-15", soal: "a ← 4, b ← a, a ← 10. Nilai b di akhir adalah…", opsi: ["10", "4", "14", "0"], topik: "Menelusuri nilai variabel" },
      { id: "8-16", soal: "a ← 1, b ← 2, c ← a + b, a ← c + b. Nilai a di akhir adalah…", opsi: ["1", "3", "4", "5"], topik: "Menelusuri nilai variabel" },
      { id: "8-17", soal: "Baris mana yang mengisi variabel skor dengan nilai 100?", opsi: ["skor ← 100", "TULIS skor", "100 ← skor", "TULIS 100"], topik: "Variabel dan penugasan" },
      { id: "8-18", soal: "Setelah variabel diisi nilai baru, nilai lamanya…", opsi: ["Pindah ke variabel lain", "Ditambahkan ke nilai baru", "Hilang", "Tampil di layar"], topik: "Menelusuri nilai variabel" },
      { id: "8-19", soal: "panjang ← 8, lebar ← 2, luas ← panjang × lebar, TULIS luas. Keluarannya…", opsi: ["10", "16", "82", "luas"], topik: "Menelusuri nilai variabel" },
      { id: "8-20", soal: "jumlah ← 5, lalu jumlah ← jumlah + jumlah. Nilai jumlah sekarang…", opsi: ["5", "55", "0", "10"], topik: "Variabel dan penugasan" }
    ],
    9: [
      { id: "9-01", soal: "JIKA nilai ≥ 70 MAKA TULIS \"Lulus\". Jika nilai = 70, keluarannya…", opsi: ["Lulus", "Belum lulus", "Tidak ada", "Error"], topik: "JIKA dan SELAIN ITU" },
      { id: "9-02", soal: "Berapa jalur yang dijalankan dalam satu percabangan JIKA/SELAIN ITU?", opsi: ["Nol", "Satu", "Dua", "Semua"], topik: "JIKA dan SELAIN ITU" },
      { id: "9-03", soal: "Bagian SELAIN ITU dijalankan kalau syaratnya…", opsi: ["T", "Kosong", "F", "Selalu"], topik: "JIKA dan SELAIN ITU" },
      { id: "9-04", soal: "Syarat \"suhu > 30\" saat suhu = 30 bernilai…", opsi: ["T", "Tidak bisa ditentukan", "30", "F"], topik: "Syarat dan operator perbandingan" },
      { id: "9-05", soal: "Operator ≠ berarti…", opsi: ["Tidak sama dengan", "Lebih kecil", "Sama dengan", "Lebih besar atau sama dengan"], topik: "Syarat dan operator perbandingan" },
      { id: "9-06", soal: "Syarat \"nilai ≥ 70 AND hadir ≥ 80\" bernilai T kalau…", opsi: ["Salah satu syarat T", "Kedua syarat T", "Kedua syarat F", "Selalu T"], topik: "Syarat dan operator perbandingan" },
      { id: "9-07", soal: "Dengan aturan predikat ≥ 90 A, ≥ 80 B, ≥ 70 C, selain itu D, nilai 85 mendapat…", opsi: ["A", "C", "B", "D"], topik: "Percabangan bertingkat" },
      { id: "9-08", soal: "Dengan aturan predikat ≥ 90 A, ≥ 80 B, ≥ 70 C, selain itu D, nilai 65 mendapat…", opsi: ["A", "B", "C", "D"], topik: "Percabangan bertingkat" },
      { id: "9-09", soal: "Pada percabangan bertingkat, syarat diperiksa…", opsi: ["Semuanya sekaligus", "Dari bawah ke atas", "Dari atas, berhenti di syarat pertama yang T", "Secara acak"], topik: "Percabangan bertingkat" },
      { id: "9-10", soal: "JIKA stok = 0 MAKA TULIS \"Habis\" SELAIN ITU TULIS \"Tersedia\". Jika stok = 12, keluarannya…", opsi: ["Tersedia", "Habis", "12", "Tidak ada"], topik: "JIKA dan SELAIN ITU" },
      { id: "9-11", soal: "JIKA umur ≥ 17 MAKA TULIS \"Boleh\" SELAIN ITU TULIS \"Belum\". Jika umur = 16, keluarannya…", opsi: ["Boleh", "Belum", "16", "Boleh Belum"], topik: "JIKA dan SELAIN ITU" },
      { id: "9-12", soal: "Syarat mana yang bernilai T saat x = 5?", opsi: ["x > 5", "x < 5", "x ≤ 5", "x ≠ 5"], topik: "Syarat dan operator perbandingan" },
      { id: "9-13", soal: "Operator yang berarti \"lebih kecil atau sama dengan\" adalah…", opsi: ["<", "≥", "≠", "≤"], topik: "Syarat dan operator perbandingan" },
      { id: "9-14", soal: "Syarat \"hari = Sabtu OR hari = Minggu\" bernilai T kalau hari berisi…", opsi: ["Minggu", "Senin", "Rabu", "Jumat"], topik: "Syarat dan operator perbandingan" },
      { id: "9-15", soal: "nilai = 90 dan hadir = 75. Syarat \"nilai ≥ 70 AND hadir ≥ 80\" bernilai…", opsi: ["T", "F", "Tidak bisa ditentukan", "T dan F"], topik: "Syarat dan operator perbandingan" },
      { id: "9-16", soal: "Dengan aturan predikat ≥ 90 A, ≥ 80 B, ≥ 70 C, selain itu D, nilai 90 mendapat…", opsi: ["B", "C", "A", "D"], topik: "Percabangan bertingkat" },
      { id: "9-17", soal: "SELAIN JIKA dipakai untuk…", opsi: ["Mengulang langkah", "Menerima input", "Mengakhiri percabangan", "Menambah syarat kalau pilihannya lebih dari dua"], topik: "Percabangan bertingkat" },
      { id: "9-18", soal: "JIKA nilai ≥ 70 MAKA predikat ← \"C\" SELAIN JIKA nilai ≥ 90 MAKA predikat ← \"A\". Untuk nilai 95, predikat berisi…", opsi: ["C", "A", "C dan A", "Kosong"], topik: "Percabangan bertingkat" },
      { id: "9-19", soal: "stok = 3. Syarat \"NOT (stok = 0)\" bernilai…", opsi: ["F", "T", "3", "0"], topik: "Syarat dan operator perbandingan" },
      { id: "9-20", soal: "JIKA belanja > 100 MAKA diskon ← 10 SELAIN ITU diskon ← 0. Untuk belanja = 100, nilai diskon adalah…", opsi: ["10", "100", "0", "90"], topik: "Syarat dan operator perbandingan" }
    ],
    10: [
      { id: "10-01", soal: "UNTUK i ← 1 SAMPAI 5 berputar berapa kali?", opsi: ["4", "5", "6", "1"], topik: "Perulangan UNTUK" },
      { id: "10-02", soal: "Perulangan yang berjalan selama syaratnya T adalah…", opsi: ["UNTUK", "JIKA", "TULIS", "SELAMA"], topik: "Perulangan SELAMA" },
      { id: "10-03", soal: "UNTUK i ← 1 SAMPAI 3, TULIS i. Keluarannya…", opsi: ["3", "1 3", "1 2 3", "0 1 2"], topik: "Perulangan UNTUK" },
      { id: "10-04", soal: "UNTUK i ← 2 SAMPAI 6 berputar berapa kali?", opsi: ["4", "5", "6", "2"], topik: "Perulangan UNTUK" },
      { id: "10-05", soal: "n ← 1, lalu SELAMA n ≤ 3: TULIS n, n ← n + 1. Keluarannya…", opsi: ["1 2 3", "1 2", "1 2 3 4", "3"], topik: "Perulangan SELAMA" },
      { id: "10-06", soal: "Apa yang terjadi kalau di dalam SELAMA tidak ada langkah yang mengubah syarat?", opsi: ["Perulangan berhenti sendiri", "Perulangan dilewati", "Perulangan tidak pernah berhenti", "Program pindah ke UNTUK"], topik: "Perulangan SELAMA" },
      { id: "10-07", soal: "total ← 0, lalu UNTUK i ← 1 SAMPAI 4: total ← total + i. Nilai total di akhir…", opsi: ["4", "5", "1", "10"], topik: "Akumulator dalam perulangan" },
      { id: "10-08", soal: "Di mana sebaiknya total ← 0 ditulis?", opsi: ["Sebelum perulangan", "Di dalam perulangan", "Sesudah perulangan", "Tidak perlu ditulis"], topik: "Akumulator dalam perulangan" },
      { id: "10-09", soal: "x ← 10, lalu SELAMA x > 0: x ← x − 3. Berapa kali perulangan berjalan?", opsi: ["3", "4", "10", "Tidak berhenti"], topik: "Perulangan SELAMA" },
      { id: "10-10", soal: "Kalau total ← 0 ditulis di DALAM perulangan penjumlahan, hasil akhirnya…", opsi: ["Tetap benar", "Selalu 0", "Hanya berisi nilai i terakhir", "Dua kali lipat"], topik: "Akumulator dalam perulangan" },
      { id: "10-11", soal: "UNTUK i ← 3 SAMPAI 7 berputar berapa kali?", opsi: ["4", "7", "3", "5"], topik: "Perulangan UNTUK" },
      { id: "10-12", soal: "UNTUK i ← 4 SAMPAI 6, TULIS i. Keluarannya…", opsi: ["4 5 6", "4 6", "1 2 3", "4 5"], topik: "Perulangan UNTUK" },
      { id: "10-13", soal: "Di setiap putaran UNTUK, variabel penghitung i…", opsi: ["Tetap sama", "Otomatis bertambah 1", "Kembali ke nilai awal", "Berkurang 1"], topik: "Perulangan UNTUK" },
      { id: "10-14", soal: "Kapan SELAMA lebih cocok dipakai daripada UNTUK?", opsi: ["Kalau tidak ada langkah yang diulang", "Kalau jumlah putaran sudah pasti 10", "Kalau jumlah putaran belum pasti", "Kalau perulangannya tidak punya syarat"], topik: "Perulangan SELAMA" },
      { id: "10-15", soal: "n ← 5, lalu SELAMA n ≤ 3: n ← n + 1. Berapa kali perulangan berjalan?", opsi: ["1", "3", "Tidak berhenti", "0"], topik: "Perulangan SELAMA" },
      { id: "10-16", soal: "n ← 1, lalu SELAMA n < 4: n ← n + 1. Nilai n di akhir adalah…", opsi: ["4", "3", "5", "1"], topik: "Perulangan SELAMA" },
      { id: "10-17", soal: "total ← 0, lalu UNTUK i ← 1 SAMPAI 3: total ← total + 2. Nilai total di akhir adalah…", opsi: ["2", "6", "5", "3"], topik: "Akumulator dalam perulangan" },
      { id: "10-18", soal: "total ← 10, lalu UNTUK i ← 1 SAMPAI 2: total ← total + i. Nilai total di akhir adalah…", opsi: ["3", "10", "13", "12"], topik: "Akumulator dalam perulangan" },
      { id: "10-19", soal: "Akumulator adalah variabel yang…", opsi: ["Menghentikan perulangan", "Menyimpan nama pengguna", "Selalu bernilai 0", "Mengumpulkan hasil dari setiap putaran"], topik: "Akumulator dalam perulangan" },
      { id: "10-20", soal: "Pada SELAMA, kapan syaratnya diperiksa?", opsi: ["Sebelum setiap putaran", "Sekali saja di akhir", "Setelah semua putaran selesai", "Tidak pernah"], topik: "Perulangan SELAMA" }
    ]
  }
};
