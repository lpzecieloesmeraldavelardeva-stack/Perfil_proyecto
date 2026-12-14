<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campanas_marketing', function (Blueprint $table) {
            $table->id();
            $table->foreignId('administrador_id')
                ->constrained('administradores', 'usuario_id')
                ->restrictOnDelete();
            $table->string('nombre', 150);
            $table->string('objetivo', 200);
            $table->text('descripcion');
            $table->date('fecha');
            $table->string('estado', 20)->default('planificada');
            $table->text('resultados')->nullable();
            $table->timestamps();
            $table->index(['estado', 'fecha']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campanas_marketing');
    }
};
