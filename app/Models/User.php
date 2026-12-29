<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password', 'peran'])]
#[Hidden(['password', 'remember_token', 'google_id'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'punya_sandi' => 'boolean',
        ];
    }

    public function progres(): HasMany
    {
        return $this->hasMany(Progres::class);
    }

    public function kelasDiajar(): HasMany
    {
        return $this->hasMany(Kelas::class, 'guru_id');
    }

    public function kelasDiikuti(): BelongsToMany
    {
        return $this->belongsToMany(Kelas::class, 'anggota_kelas', 'user_id', 'kelas_id')->withTimestamps();
    }

    public function adalahGuru(): bool
    {
        return ($this->peran ?? 'siswa') === 'guru';
    }

    /** Data akun yang dikirim ke tampilan. Kata sandi dan token tidak ikut. */
    public function untukTampilan(): array
    {
        $progres = [];
        foreach ($this->progres()->orderBy('modul')->get() as $p) {
            $progres[(string) $p->modul] = [
                'langkah' => $p->langkah,
                'terakhir' => $p->terakhir,
                'terbaik' => $p->terbaik,
                'total' => $p->total,
            ];
        }

        $kelas = $this->kelasDiikuti()->with('guru:id,name')->orderBy('kelas.nama')->get()->map(fn (Kelas $k) => [
            'id' => $k->id,
            'nama' => $k->nama,
            'kode' => $k->kode,
            'guru' => $k->guru?->name ?? 'Guru',
        ])->values()->all();

        return [
            'nama' => $this->name,
            'email' => $this->email,
            'peran' => $this->peran ?: 'siswa',
            'punyaSandi' => $this->punya_sandi !== false,
            'progres' => (object) $progres,
            'kelas' => $kelas,
        ];
    }
}
