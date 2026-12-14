<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('notificaciones', 'tipo')) {
            Schema::table('notificaciones', function (Blueprint $table) {
                $table->string('tipo')->nullable();
            });
        }

        if (!Schema::hasColumn('notificaciones', 'prioridad')) {
            Schema::table('notificaciones', function (Blueprint $table) {
                $table->string('prioridad')->default('baja');
            });
        }
    }

    public function down(): void
    {
        $columnas = array_values(array_filter(
            ['tipo', 'prioridad'],
            fn (string $columna) => Schema::hasColumn('notificaciones', $columna)
        ));

        if ($columnas !== []) {
            Schema::table('notificaciones', function (Blueprint $table) use ($columnas) {
                $table->dropColumn($columnas);
            });
        }
    }
};
