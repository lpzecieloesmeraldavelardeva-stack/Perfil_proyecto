<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('publicaciones', function (Blueprint $t) {
            $t->id();
            $t->foreignId('deportista_id')->constrained('usuarios')->cascadeOnDelete();
            $t->text('texto');
            $t->string('imagen')->nullable();
            $t->string('tipo_apoyo', 50)->nullable();
            $t->decimal('meta', 12, 2)->nullable();
            $t->timestamps();
        });

        Schema::create('donaciones', function (Blueprint $t) {
            $t->id();
            $t->foreignId('publicacion_id')->constrained('publicaciones')->cascadeOnDelete();
            $t->foreignId('patrocinador_id')->constrained('usuarios')->cascadeOnDelete();
            $t->decimal('monto', 12, 2);
            $t->string('mensaje', 300)->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('donaciones');
        Schema::dropIfExists('publicaciones');
    }
};
