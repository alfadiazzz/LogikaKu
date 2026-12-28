<?php

/*
 * Mencetak JavaScript yang menempelkan kunci dan penjelasan kuis ke LOGIKAKU_DATA.
 * Hanya untuk versi demo GitHub Pages, yang tidak punya server untuk memeriksa jawaban:
 *
 *   php tools/kunci_demo.php >> _site/data/contoh.js
 *
 * Jangan menyimpan hasilnya di public/, karena siswa di situs utama jadi bisa membaca kuncinya.
 */
$kuis = require __DIR__.'/../config/kuis.php';

$data = [];
foreach ($kuis['kunci'] as $modul => $kunci) {
    foreach ($kunci as $id => $benar) {
        $data[$modul][$id] = ['benar' => $benar, 'alasan' => $kuis['alasan'][$modul][$id]];
    }
}
$json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);

echo <<<JS

/* Kunci kuis untuk versi demo, ditambahkan oleh tools/kunci_demo.php. */
(function () {
var KUNCI = {$json};
Object.keys(KUNCI).forEach(function (n) {
  window.LOGIKAKU_DATA.kuis[n].forEach(function (q) { Object.assign(q, KUNCI[n][q.id]); });
});
})();

JS;
