<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comentarios', function (Blueprint $t) {
            $t->id();
            $t->foreignId('publicacion_id')->constrained('publicaciones')->cascadeOnDelete();
            $t->foreignId('usuario_id')->constrained('usuarios')->cascadeOnDelete();
            $t->string('texto', 500);
            $t->timestamps();
        });

        Schema::create('me_gusta', function (Blueprint $t) {
            $t->foreignId('publicacion_id')->constrained('publicaciones')->cascadeOnDelete();
            $t->foreignId('usuario_id')->constrained('usuarios')->cascadeOnDelete();
            $t->timestamps();
            $t->primary(['publicacion_id', 'usuario_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('me_gusta');
        Schema::dropIfExists('comentarios');
    }
};
