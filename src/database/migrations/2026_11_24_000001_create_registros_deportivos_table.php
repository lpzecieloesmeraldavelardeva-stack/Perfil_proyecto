<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('registros_deportivos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('deportista_id')->constrained('deportistas', 'usuario_id')->cascadeOnDelete();
            $table->foreignId('disciplina_id')->constrained('disciplinas')->restrictOnDelete();
            $table->string('competencia', 200);
            $table->string('evento', 150)->nullable();
            $table->date('fecha_competencia');
            $table->unsignedSmallInteger('partidos')->nullable();
            $table->unsignedSmallInteger('goles')->nullable();
            $table->unsignedSmallInteger('asistencias')->nullable();
            $table->string('marca', 50)->nullable();
            $table->string('unidad', 20)->nullable();
            $table->unsignedSmallInteger('puesto')->nullable();
            $table->timestamps();
            $table->index(['disciplina_id', 'fecha_competencia']);
            $table->index(['deportista_id', 'fecha_competencia']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('registros_deportivos');
    }
};
