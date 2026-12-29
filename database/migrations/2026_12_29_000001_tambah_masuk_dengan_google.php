<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * google_id: id tetap dari Google (klaim "sub"), karena email bisa berganti.
 * punya_sandi: false kalau kata sandinya acak dan belum pernah dibuat pemilik akun.
 * Kolom password tidak dikosongkan, karena Laravel tidak mengingat akun yang password-nya null.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('google_id')->nullable()->unique();
            $table->boolean('punya_sandi')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['google_id']);
            $table->dropColumn(['google_id', 'punya_sandi']);
        });
    }
};
