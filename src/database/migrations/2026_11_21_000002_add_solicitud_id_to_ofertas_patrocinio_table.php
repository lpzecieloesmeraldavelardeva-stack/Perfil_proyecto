<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('ofertas_patrocinio', 'solicitud_id')) {
            Schema::table('ofertas_patrocinio', function (Blueprint $table) {
                $table->foreignId('solicitud_id')
                    ->nullable()
                    ->constrained('solicitudes_apoyo');
            });

            return;
        }

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE ofertas_patrocinio ALTER COLUMN solicitud_id DROP NOT NULL');
        }

        $foreignKeyExists = collect(Schema::getForeignKeys('ofertas_patrocinio'))
            ->contains(fn (array $foreignKey) =>
                in_array('solicitud_id', $foreignKey['columns'], true)
                && $foreignKey['foreign_table'] === 'solicitudes_apoyo'
                && $foreignKey['foreign_columns'] === ['id']
            );

        if (!$foreignKeyExists) {
            Schema::table('ofertas_patrocinio', function (Blueprint $table) {
                $table->foreign('solicitud_id')->references('id')->on('solicitudes_apoyo');
            });
        }
    }

    public function down(): void
    {
        if (!Schema::hasColumn('ofertas_patrocinio', 'solicitud_id')) {
            return;
        }

        $foreignKeys = collect(Schema::getForeignKeys('ofertas_patrocinio'))
            ->filter(fn (array $foreignKey) =>
                in_array('solicitud_id', $foreignKey['columns'], true)
                && $foreignKey['foreign_table'] === 'solicitudes_apoyo'
            );

        foreach ($foreignKeys as $foreignKey) {
            Schema::table('ofertas_patrocinio', function (Blueprint $table) use ($foreignKey) {
                $table->dropForeign($foreignKey['name'] ?? ['solicitud_id']);
            });
        }

        Schema::table('ofertas_patrocinio', function (Blueprint $table) {
            $table->dropColumn('solicitud_id');
        });
    }
};
