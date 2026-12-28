<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

#[Fillable(['guru_id', 'nama', 'kode'])]
class Kelas extends Model
{
    protected $table = 'kelas';

    public function guru(): BelongsTo
    {
        return $this->belongsTo(User::class, 'guru_id');
    }

    /** Akun guru yang terlanjur menjadi anggota (sebelum server menolaknya) tidak dihitung. */
    public function siswa(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'anggota_kelas', 'kelas_id', 'user_id')
            ->where('users.peran', '!=', 'guru')
            ->withTimestamps();
    }

    /** Membuat kode kelas pendek yang mudah dibaca siswa (tanpa huruf ambigu O/0/I/1). */
    public static function buatKodeUnik(): string
    {
        $alfabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        do {
            $acak = '';
            for ($i = 0; $i < 5; $i++) {
                $acak .= $alfabet[random_int(0, strlen($alfabet) - 1)];
            }
            $kode = 'LK-'.$acak;
        } while (self::where('kode', $kode)->exists());

        return Str::upper($kode);
    }
}
