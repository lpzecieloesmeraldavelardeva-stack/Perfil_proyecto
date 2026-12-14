<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $agregoMontoRecaudado = !Schema::hasColumn('solicitudes_apoyo', 'monto_recaudado');
        if ($agregoMontoRecaudado) {
            Schema::table('solicitudes_apoyo', function (Blueprint $table) {
                $table->decimal('monto_recaudado', 12, 2)->default(0);
            });
        }

        if (!Schema::hasColumn('publicaciones', 'solicitud_id')) {
            Schema::table('publicaciones', function (Blueprint $table) {
                $table->foreignId('solicitud_id')
                    ->nullable()
                    ->unique()
                    ->constrained('solicitudes_apoyo')
                    ->nullOnDelete();
            });
        }

        if ($agregoMontoRecaudado && Schema::hasColumn('ofertas_patrocinio', 'solicitud_id')) {
            $totales = DB::table('ofertas_patrocinio')
                ->whereNotNull('solicitud_id')
                ->where('estado', 'completada')
                ->select('solicitud_id')
                ->selectRaw('SUM(monto) as total')
                ->groupBy('solicitud_id')
                ->get();

            foreach ($totales as $total) {
                DB::table('solicitudes_apoyo')
                    ->where('id', $total->solicitud_id)
                    ->update(['monto_recaudado' => $total->total]);
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('publicaciones', 'solicitud_id')) {
            Schema::table('publicaciones', function (Blueprint $table) {
                $table->dropUnique('publicaciones_solicitud_id_unique');
                $table->dropConstrainedForeignId('solicitud_id');
            });
        }

        if (Schema::hasColumn('solicitudes_apoyo', 'monto_recaudado')) {
            Schema::table('solicitudes_apoyo', function (Blueprint $table) {
                $table->dropColumn('monto_recaudado');
            });
        }
    }
};
