<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('peran', 16)->default('siswa')->after('email');
        });

        Schema::create('kelas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('guru_id')->constrained('users')->cascadeOnDelete();
            $table->string('nama', 80);
            $table->string('kode', 12)->unique();
            $table->timestamps();
        });

        Schema::create('anggota_kelas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kelas_id')->constrained('kelas')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['kelas_id', 'user_id']);
        });

        /* Kunci tabel baru dari API REST publik Supabase (RLS tanpa policy). */
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY');
            DB::statement('ALTER TABLE public.anggota_kelas ENABLE ROW LEVEL SECURITY');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('anggota_kelas');
        Schema::dropIfExists('kelas');
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('peran');
        });
    }
};
