<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Usuario (clase padre)
        Schema::create('usuarios', function (Blueprint $t) {
            $t->id();
            $t->string('nombre', 150);
            $t->string('correo', 150)->unique();
            $t->string('contrasena');
            $t->string('rol', 20);
            $t->string('estado', 20)->default('activo');
            $t->timestamps();
        });
        DB::statement("ALTER TABLE usuarios ADD CONSTRAINT usuarios_rol_check CHECK (rol IN ('deportista','patrocinador','administrador'))");

        // Herencia: cada hijo apunta al id de usuarios
        Schema::create('administradores', function (Blueprint $t) {
            $t->foreignId('usuario_id')->primary()->constrained('usuarios')->cascadeOnDelete();
            $t->unsignedInteger('nivel_acceso')->default(1);
        });

        Schema::create('patrocinadores', function (Blueprint $t) {
            $t->foreignId('usuario_id')->primary()->constrained('usuarios')->cascadeOnDelete();
            $t->string('empresa', 150);
            $t->string('actividad', 150)->nullable();
        });

        Schema::create('deportistas', function (Blueprint $t) {
            $t->foreignId('usuario_id')->primary()->constrained('usuarios')->cascadeOnDelete();
            $t->string('categoria', 50)->nullable();
            $t->string('departamento', 50)->nullable();
            $t->text('trayectoria')->nullable();
        });

        // Disciplina (gestionada por un administrador)
        Schema::create('disciplinas', function (Blueprint $t) {
            $t->id();
            $t->string('nombre', 100)->unique();
            $t->string('tipo', 50)->nullable();
            $t->boolean('activa')->default(true);
            $t->foreignId('administrador_id')->nullable()->constrained('administradores', 'usuario_id')->nullOnDelete();
        });

        // Deportista N <-> M Disciplina
        Schema::create('deportista_disciplina', function (Blueprint $t) {
            $t->foreignId('deportista_id')->constrained('deportistas', 'usuario_id')->cascadeOnDelete();
            $t->foreignId('disciplina_id')->constrained('disciplinas')->cascadeOnDelete();
            $t->primary(['deportista_id', 'disciplina_id']);
        });

        // Deportista 1 -> 1 PerfilDeportivo
        Schema::create('perfiles_deportivos', function (Blueprint $t) {
            $t->id();
            $t->foreignId('deportista_id')->unique()->constrained('deportistas', 'usuario_id')->cascadeOnDelete();
            $t->text('biografia')->nullable();
            $t->text('objetivos')->nullable();
        });

        // Deportista 1 -> N Logro
        Schema::create('logros', function (Blueprint $t) {
            $t->id();
            $t->foreignId('deportista_id')->constrained('deportistas', 'usuario_id')->cascadeOnDelete();
            $t->string('competencia', 200);
            $t->string('medalla', 50)->nullable();
            $t->unsignedSmallInteger('anio')->nullable();
        });

        // Deportista 1 -> N SolicitudApoyo
        Schema::create('solicitudes_apoyo', function (Blueprint $t) {
            $t->id();
            $t->foreignId('deportista_id')->constrained('deportistas', 'usuario_id')->cascadeOnDelete();
            $t->string('tipo_apoyo', 100);
            $t->text('descripcion')->nullable();
            $t->string('estado', 30)->default('abierta');
        });

        // Patrocinador 1 -> N OfertaPatrocinio, dirigida a un Deportista
        Schema::create('ofertas_patrocinio', function (Blueprint $t) {
            $t->id();
            $t->foreignId('patrocinador_id')->constrained('patrocinadores', 'usuario_id')->cascadeOnDelete();
            $t->foreignId('deportista_id')->constrained('deportistas', 'usuario_id')->cascadeOnDelete();
            $t->decimal('monto', 12, 2);
            $t->text('condiciones')->nullable();
            $t->string('estado', 30)->default('pendiente');
        });

        // Administrador 1 -> N Reporte
        Schema::create('reportes', function (Blueprint $t) {
            $t->id();
            $t->foreignId('administrador_id')->constrained('administradores', 'usuario_id');
            $t->string('tipo_reporte', 100);
            $t->timestamp('fecha_generacion')->useCurrent();
        });

        // Notificacion
        Schema::create('notificaciones', function (Blueprint $t) {
            $t->id();
            $t->foreignId('usuario_id')->constrained('usuarios')->cascadeOnDelete();
            $t->foreignId('solicitud_id')->nullable()->constrained('solicitudes_apoyo')->cascadeOnDelete();
            $t->foreignId('oferta_id')->nullable()->constrained('ofertas_patrocinio')->cascadeOnDelete();
            $t->text('mensaje');
            $t->timestamp('fecha')->useCurrent();
            $t->boolean('leido')->default(false);
            $t->index(['usuario_id', 'leido']);
        });
    }

    public function down(): void
    {
        foreach ([
            'notificaciones', 'reportes', 'ofertas_patrocinio', 'solicitudes_apoyo', 'logros',
            'perfiles_deportivos', 'deportista_disciplina', 'disciplinas', 'deportistas',
            'patrocinadores', 'administradores', 'usuarios',
        ] as $tabla) {
            Schema::dropIfExists($tabla);
        }
    }
};
