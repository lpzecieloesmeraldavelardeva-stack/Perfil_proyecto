<?php

namespace Tests\Feature;

use App\Models\Usuario;
use App\Models\Donacion;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReportesDeportivosTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->crearEsquema();
    }

    public function test_admin_puede_filtrar_atletas_y_ver_resultados_y_apoyos_registrados(): void
    {
        $this->crearAtleta(10, 'Fútbol', 1, 'Ana Fútbol');
        $this->crearAtleta(11, 'Atletismo', 2, 'Luis Atletismo');

        DB::table('registros_deportivos')->insert([
            'id' => 1,
            'deportista_id' => 10,
            'disciplina_id' => 1,
            'competencia' => 'Torneo nacional',
            'evento' => 'Temporada 2026',
            'fecha_competencia' => '2026-10-12',
            'partidos' => 8,
            'goles' => 4,
            'asistencias' => 3,
        ]);
        DB::table('registros_deportivos')->insert([
            'id' => 2,
            'deportista_id' => 11,
            'disciplina_id' => 2,
            'competencia' => 'Meeting nacional',
            'evento' => '400 metros',
            'fecha_competencia' => '2026-10-14',
            'marca' => '52.31',
            'unidad' => 's',
            'puesto' => 2,
        ]);
        DB::table('publicaciones')->insert([
            'id' => 1, 'deportista_id' => 10, 'texto' => 'Apoyo para el torneo',
        ]);
        DB::table('donaciones')->insert([
            'id' => 1, 'publicacion_id' => 1, 'patrocinador_id' => 20, 'monto' => 25.50,
        ]);
        DB::table('ofertas_patrocinio')->insert([
            'id' => 1, 'patrocinador_id' => 20, 'deportista_id' => 10,
            'monto' => 50.00, 'estado' => 'completada',
        ]);

        Sanctum::actingAs($this->usuario(1, 'administrador'));

        $respuesta = $this->getJson('/api/admin/reportes/deportistas?disciplina=futbol&apoyo=con')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.nombre', 'Ana Fútbol')
            ->assertJsonPath('0.total_recaudado', 75.5)
            ->assertJsonPath('0.estadisticas_futbol.partidos', 8)
            ->assertJsonPath('0.estadisticas_futbol.goles', 4)
            ->assertJsonPath('0.estadisticas_futbol.asistencias', 3);

        $this->assertSame('Temporada 2026', $respuesta->json('0.registros.0.evento'));
    }

    public function test_reporte_de_atletismo_muestra_marcas_del_registro_y_no_inventa_datos(): void
    {
        $this->crearAtleta(11, 'Atletismo', 2, 'Luis Atletismo');
        DB::table('registros_deportivos')->insert([
            'id' => 2,
            'deportista_id' => 11,
            'disciplina_id' => 2,
            'competencia' => 'Meeting nacional',
            'evento' => '400 metros',
            'fecha_competencia' => '2026-10-14',
            'marca' => '52.31',
            'unidad' => 's',
            'puesto' => 2,
        ]);
        Sanctum::actingAs($this->usuario(1, 'administrador'));

        $this->getJson('/api/admin/reportes/deportistas?disciplina=atletismo')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.nombre', 'Luis Atletismo')
            ->assertJsonPath('0.registros.0.marca', '52.31')
            ->assertJsonPath('0.registros.0.unidad', 's')
            ->assertJsonPath('0.total_recaudado', 0);
    }

    public function test_reporte_global_consolida_donaciones_y_ofertas_con_sus_estados_reales(): void
    {
        DB::table('usuarios')->insert([
            'id' => 20, 'nombre' => 'Patrocinador Uno', 'correo' => 'patrocinador@example.test',
            'rol' => 'patrocinador', 'estado' => 'activo',
        ]);
        $this->crearAtleta(10, 'Fútbol', 1, 'Ana Fútbol');
        $this->crearAtleta(11, 'Atletismo', 2, 'Luis Atletismo');
        DB::table('publicaciones')->insert([
            'id' => 1, 'deportista_id' => 10, 'texto' => 'Apoyo para el torneo',
        ]);
        DB::table('donaciones')->insert([
            'id' => 1, 'publicacion_id' => 1, 'patrocinador_id' => 20, 'monto' => 35.50,
            'created_at' => '2026-10-15 12:00:00',
        ]);
        DB::table('ofertas_patrocinio')->insert([
            ['id' => 1, 'patrocinador_id' => 20, 'deportista_id' => 11, 'monto' => 80.00, 'estado' => 'completada'],
            ['id' => 2, 'patrocinador_id' => 20, 'deportista_id' => 10, 'monto' => 50.00, 'estado' => 'pendiente'],
            ['id' => 3, 'patrocinador_id' => 20, 'deportista_id' => 10, 'monto' => 45.00, 'estado' => 'aceptada'],
            ['id' => 4, 'patrocinador_id' => 20, 'deportista_id' => 11, 'monto' => 25.00, 'estado' => 'rechazada'],
        ]);
        DB::table('notificaciones')->insert([
            ['id' => 1, 'oferta_id' => 1, 'tipo' => 'oferta', 'fecha' => '2026-10-12 12:00:00'],
            ['id' => 2, 'oferta_id' => 2, 'tipo' => 'oferta', 'fecha' => '2026-10-14 12:00:00'],
            ['id' => 3, 'oferta_id' => 3, 'tipo' => 'oferta', 'fecha' => '2026-10-13 12:00:00'],
            ['id' => 4, 'oferta_id' => 4, 'tipo' => 'oferta', 'fecha' => '2026-10-11 12:00:00'],
        ]);
        Sanctum::actingAs($this->usuario(1, 'administrador'));

        $this->getJson('/api/admin/reportes/transacciones')
            ->assertOk()
            ->assertJsonCount(4)
            ->assertJsonPath('0.fecha', '2026-10-15 12:00:00')
            ->assertJsonPath('0.patrocinador', 'Patrocinador Uno')
            ->assertJsonPath('0.deportista', 'Ana Fútbol')
            ->assertJsonPath('0.monto', 35.5)
            ->assertJsonPath('0.tipo', 'Donación directa')
            ->assertJsonPath('0.estado', 'Completada')
            ->assertJsonPath('1.fecha', '2026-10-14 12:00:00')
            ->assertJsonPath('1.patrocinador', 'Patrocinador Uno')
            ->assertJsonPath('1.deportista', 'Ana Fútbol')
            ->assertJsonPath('1.monto', 50)
            ->assertJsonPath('1.tipo', 'Oferta de patrocinio')
            ->assertJsonPath('1.estado', 'Pendiente')
            ->assertJsonPath('2.estado', 'Pendiente')
            ->assertJsonPath('3.estado', 'Completada');
    }

    public function test_perfil_completo_de_deportista_es_privado_para_patrocinadores_y_visible_al_admin(): void
    {
        $this->crearAtleta(10, 'Fútbol', 1, 'Ana Fútbol');
        $biografia = str_repeat('Participó en competencias nacionales. ', 8);
        DB::table('perfiles_deportivos')->where('deportista_id', 10)->update([
            'biografia' => $biografia,
            'objetivos' => 'Clasificar al torneo nacional.',
        ]);
        DB::table('deportistas')->where('usuario_id', 10)->update([
            'trayectoria' => 'Cinco años de trayectoria.',
        ]);
        DB::table('logros')->insert([
            ['id' => 1, 'deportista_id' => 10, 'competencia' => 'Torneo nacional', 'medalla' => 'Oro'],
            ['id' => 2, 'deportista_id' => 10, 'competencia' => 'Copa regional', 'medalla' => 'Plata'],
        ]);
        Schema::create('solicitudes_apoyo', function (Blueprint $table) {
            $table->unsignedBigInteger('id')->primary();
            $table->unsignedBigInteger('deportista_id');
            $table->string('tipo_apoyo');
            $table->text('descripcion')->nullable();
            $table->string('estado');
        });

        $listado = $this->getJson('/api/deportistas')->assertOk();
        $this->assertArrayNotHasKey('correo', $listado->json()[0]);

        Sanctum::actingAs($this->usuario(20, 'patrocinador'));
        $this->getJson('/api/deportistas/10')
            ->assertOk()
            ->assertJsonPath('correo', 'atleta10@example.test')
            ->assertJsonPath('disciplinas.0', 'Fútbol')
            ->assertJsonPath('categoria', 'Adulto')
            ->assertJsonPath('departamento', 'La Paz')
            ->assertJsonPath('oro', 1)
            ->assertJsonPath('plata', 1)
            ->assertJsonPath('biografia', $biografia)
            ->assertJsonPath('trayectoria', 'Cinco años de trayectoria.');

        Sanctum::actingAs($this->usuario(11, 'deportista'));
        $this->getJson('/api/deportistas/10')->assertForbidden();

        Sanctum::actingAs($this->usuario(1, 'administrador'));
        $this->getJson('/api/admin/personas/10')
            ->assertOk()
            ->assertJsonPath('deportista.disciplinas.0', 'Fútbol')
            ->assertJsonPath('deportista.biografia', $biografia)
            ->assertJsonPath('deportista.oro', 1);
    }

    public function test_detalle_administrativo_muestra_el_estado_de_apoyo_de_cada_deportista(): void
    {
        $this->crearAtleta(10, 'Fútbol', 1, 'Ana Fútbol');
        $this->crearAtleta(11, 'Atletismo', 2, 'Luis Atletismo');
        DB::table('publicaciones')->insert([
            'id' => 1, 'deportista_id' => 10, 'texto' => 'Apoyo para el torneo',
        ]);
        DB::table('donaciones')->insert([
            'id' => 1, 'publicacion_id' => 1, 'patrocinador_id' => 20, 'monto' => 15.00,
        ]);
        DB::table('ofertas_patrocinio')->insert([
            'id' => 1, 'patrocinador_id' => 20, 'deportista_id' => 10,
            'monto' => 20.00, 'estado' => 'completada',
        ]);

        Sanctum::actingAs($this->usuario(1, 'administrador'));

        $this->getJson('/api/admin/personas/10')
            ->assertOk()
            ->assertJsonPath('deportista.recibio_apoyo', true);
        $this->getJson('/api/admin/personas/11')
            ->assertOk()
            ->assertJsonPath('deportista.recibio_apoyo', false);
    }

    public function test_solo_administradores_pueden_consultar_el_registro_de_donantes(): void
    {
        DB::table('usuarios')->insert([
            ['id' => 20, 'nombre' => 'Patrocinador Uno', 'correo' => 'uno@example.test', 'rol' => 'patrocinador'],
            ['id' => 21, 'nombre' => 'Deportista Uno', 'correo' => 'atleta@example.test', 'rol' => 'deportista'],
        ]);
        DB::table('patrocinadores')->insert(['usuario_id' => 20, 'empresa' => 'Empresa Uno']);
        DB::table('publicaciones')->insert(['id' => 1, 'deportista_id' => 21, 'texto' => 'Apoyo']);
        DB::table('donaciones')->insert([
            'id' => 1, 'publicacion_id' => 1, 'patrocinador_id' => 20, 'monto' => 10.25,
        ]);

        Sanctum::actingAs(Usuario::query()->findOrFail(20));
        $this->getJson('/api/admin/donantes')->assertForbidden();

        Sanctum::actingAs($this->usuario(1, 'administrador'));
        $this->getJson('/api/admin/donantes')
            ->assertOk()
            ->assertJsonPath('total_general', 10.25)
            ->assertJsonPath('cantidad_donaciones', 1)
            ->assertJsonPath('data.0.nombre', 'Patrocinador Uno')
            ->assertJsonPath('data.0.total_donado', 10.25);
    }

    public function test_deportista_puede_registrar_metricas_solo_en_una_disciplina_de_su_perfil(): void
    {
        $this->crearAtleta(10, 'Fútbol', 1, 'Ana Fútbol');
        DB::table('disciplinas')->insert(['id' => 2, 'nombre' => 'Atletismo', 'activa' => true]);
        Sanctum::actingAs(Usuario::query()->findOrFail(10));

        $this->postJson('/api/rendimiento', [
            'disciplina_id' => 1,
            'competencia' => 'Torneo nacional',
            'evento' => 'Temporada 2026',
            'fecha_competencia' => '2026-10-12',
            'partidos' => 8,
            'goles' => 4,
            'asistencias' => 3,
        ])->assertCreated();

        $this->assertDatabaseHas('registros_deportivos', [
            'deportista_id' => 10,
            'disciplina_id' => 1,
            'competencia' => 'Torneo nacional',
            'partidos' => 8,
            'goles' => 4,
        ]);

        $this->postJson('/api/rendimiento', [
            'disciplina_id' => 2,
            'competencia' => 'Meeting nacional',
            'evento' => '400 metros',
            'fecha_competencia' => '2026-10-14',
            'marca' => '52.31',
            'unidad' => 's',
        ])->assertUnprocessable();
    }

    public function test_patrocinador_actualiza_sus_datos_de_cuenta_y_empresa(): void
    {
        DB::table('usuarios')->insert([
            'id' => 20, 'nombre' => 'Patrocinador Uno', 'correo' => 'uno@example.test',
            'rol' => 'patrocinador', 'estado' => 'activo',
        ]);
        DB::table('patrocinadores')->insert([
            'usuario_id' => 20, 'empresa' => 'Empresa Uno', 'actividad' => 'Deportes',
        ]);
        Sanctum::actingAs(Usuario::query()->findOrFail(20));

        $this->putJson('/api/perfil/patrocinador', [
            'nombre' => 'Patrocinador Actualizado',
            'correo' => 'NUEVO@example.test',
            'empresa' => 'Empresa Nueva',
            'actividad' => 'Apoyo deportivo',
        ])->assertOk();

        $this->assertDatabaseHas('usuarios', [
            'id' => 20, 'nombre' => 'Patrocinador Actualizado', 'correo' => 'nuevo@example.test',
        ]);
        $this->assertDatabaseHas('patrocinadores', [
            'usuario_id' => 20, 'empresa' => 'Empresa Nueva', 'actividad' => 'Apoyo deportivo',
        ]);
    }

    public function test_perfil_y_detalle_administrativo_resumen_aportes_del_mismo_donante(): void
    {
        DB::table('usuarios')->insert([
            'id' => 20, 'nombre' => 'Patrocinador Uno', 'correo' => 'uno@example.test',
            'rol' => 'patrocinador', 'estado' => 'activo',
        ]);
        DB::table('patrocinadores')->insert([
            'usuario_id' => 20, 'empresa' => 'Empresa Uno', 'actividad' => 'Deportes',
        ]);
        $this->crearAtleta(10, 'Fútbol', 1, 'Ana Fútbol');
        DB::table('publicaciones')->insert([
            'id' => 1, 'deportista_id' => 10, 'texto' => 'Apoyo para el torneo', 'tipo_apoyo' => 'Equipamiento',
        ]);
        DB::table('donaciones')->insert([
            'id' => 1, 'publicacion_id' => 1, 'patrocinador_id' => 20, 'monto' => 25.50,
            'created_at' => '2026-10-12 10:00:00',
        ]);
        DB::table('donaciones')->insert([
            'id' => 2, 'publicacion_id' => 1, 'patrocinador_id' => 20, 'monto' => 5.25,
            'created_at' => '2026-10-13 10:00:00',
        ]);
        DB::table('ofertas_patrocinio')->insert([
            'id' => 1, 'patrocinador_id' => 20, 'deportista_id' => 10,
            'monto' => 50.00, 'estado' => 'completada', 'condiciones' => 'Apoyo de temporada',
        ]);
        DB::table('notificaciones')->insert([
            ['id' => 1, 'oferta_id' => 1, 'tipo' => 'oferta', 'fecha' => '2026-10-10 10:00:00'],
            ['id' => 2, 'oferta_id' => 1, 'tipo' => 'oferta_completada', 'fecha' => '2026-10-11 10:00:00'],
        ]);

        $donacion = Donacion::query()->with('patrocinador.perfilPatrocinador')->findOrFail(1);
        $this->assertSame('Patrocinador Uno', $donacion->patrocinador->nombre);
        $this->assertSame('Empresa Uno', $donacion->patrocinador->perfilPatrocinador->empresa);
        $this->assertSame(2, $donacion->patrocinador->donaciones()->count());

        Sanctum::actingAs(Usuario::query()->findOrFail(20));
        $this->getJson('/api/perfil/patrocinador')
            ->assertOk()
            ->assertJsonPath('resumen.total_donado', 30.75)
            ->assertJsonPath('resumen.total_ofertas_completadas', 50)
            ->assertJsonPath('resumen.total_aportado', 80.75)
            ->assertJsonPath('deportistas.0.nombre', 'Ana Fútbol')
            ->assertJsonCount(3, 'historial');

        Sanctum::actingAs($this->usuario(1, 'administrador'));
        $this->getJson('/api/admin/personas/20')
            ->assertOk()
            ->assertJsonPath('correo', 'uno@example.test')
            ->assertJsonPath('empresa', 'Empresa Uno')
            ->assertJsonPath('total_donado', 30.75)
            ->assertJsonPath('deportistas_apoyados.0.nombre', 'Ana Fútbol')
            ->assertJsonPath('deportistas_apoyados.0.donaciones', 30.75)
            ->assertJsonPath('deportistas_apoyados.0.total_aportado', 80.75)
            ->assertJsonPath('ofertas.0.fecha_completada', '2026-10-11 10:00:00');
    }

    public function test_historial_del_patrocinador_calcula_el_total_sobre_todas_las_donaciones(): void
    {
        DB::table('usuarios')->insert([
            'id' => 20, 'nombre' => 'Patrocinador Uno', 'correo' => 'uno@example.test',
            'rol' => 'patrocinador', 'estado' => 'activo',
        ]);
        $this->crearAtleta(10, 'Fútbol', 1, 'Ana Fútbol');
        DB::table('publicaciones')->insert([
            'id' => 1, 'deportista_id' => 10, 'texto' => 'Apoyo', 'tipo_apoyo' => 'Equipamiento',
        ]);
        $donaciones = [];
        for ($id = 1; $id <= 101; $id++) {
            $donaciones[] = [
                'id' => $id,
                'publicacion_id' => 1,
                'patrocinador_id' => 20,
                'monto' => 1.00,
                'created_at' => '2026-10-12 10:00:00',
            ];
        }
        DB::table('donaciones')->insert($donaciones);
        Sanctum::actingAs(Usuario::query()->findOrFail(20));

        $this->getJson('/api/mis-donaciones')
            ->assertOk()
            ->assertJsonPath('total', 101)
            ->assertJsonPath('cantidad', 101)
            ->assertJsonPath('deportistas', 1)
            ->assertJsonCount(101, 'lista');
    }

    public function test_admin_puede_crear_una_campana_interna(): void
    {
        DB::table('administradores')->insert(['usuario_id' => 1]);
        Sanctum::actingAs($this->usuario(1, 'administrador'));

        $this->postJson('/api/admin/campanas', [
            'nombre' => 'Historias que inspiran',
            'objetivo' => 'Difundir logros deportivos',
            'descripcion' => 'Compartir historias de atletas con datos de sus perfiles.',
            'fecha' => '2026-12-01',
            'estado' => 'planificada',
            'resultados' => null,
        ])->assertCreated();

        $this->assertDatabaseHas('campanas_marketing', [
            'administrador_id' => 1,
            'nombre' => 'Historias que inspiran',
            'estado' => 'planificada',
        ]);
    }

    private function crearAtleta(int $id, string $disciplina, int $disciplinaId, string $nombre): void
    {
        DB::table('usuarios')->insert([
            'id' => $id,
            'nombre' => $nombre,
            'correo' => "atleta{$id}@example.test",
            'rol' => 'deportista',
            'estado' => 'activo',
        ]);
        DB::table('deportistas')->insert(['usuario_id' => $id, 'departamento' => 'La Paz', 'categoria' => 'Adulto']);
        DB::table('perfiles_deportivos')->insert(['deportista_id' => $id]);
        DB::table('disciplinas')->insert(['id' => $disciplinaId, 'nombre' => $disciplina, 'activa' => true]);
        DB::table('deportista_disciplina')->insert([
            'deportista_id' => $id,
            'disciplina_id' => $disciplinaId,
        ]);
    }

    private function usuario(int $id, string $rol): Usuario
    {
        DB::table('usuarios')->updateOrInsert(
            ['id' => $id],
            ['nombre' => 'Cuenta de prueba', 'correo' => "cuenta{$id}@example.test", 'rol' => $rol, 'estado' => 'activo'],
        );

        return Usuario::query()->findOrFail($id);
    }

    private function crearEsquema(): void
    {
        Schema::create('usuarios', function (Blueprint $table) {
            $table->unsignedBigInteger('id')->primary();
            $table->string('nombre');
            $table->string('correo');
            $table->string('rol');
            $table->string('estado')->nullable();
            $table->string('foto')->nullable();
            $table->timestamps();
        });
        Schema::create('deportistas', function (Blueprint $table) {
            $table->unsignedBigInteger('usuario_id')->primary();
            $table->string('departamento')->nullable();
            $table->string('categoria')->nullable();
            $table->text('trayectoria')->nullable();
        });
        Schema::create('perfiles_deportivos', function (Blueprint $table) {
            $table->unsignedBigInteger('deportista_id')->primary();
            $table->text('biografia')->nullable();
            $table->text('objetivos')->nullable();
        });
        Schema::create('disciplinas', function (Blueprint $table) {
            $table->unsignedBigInteger('id')->primary();
            $table->string('nombre');
            $table->boolean('activa')->default(true);
        });
        Schema::create('deportista_disciplina', function (Blueprint $table) {
            $table->unsignedBigInteger('deportista_id');
            $table->unsignedBigInteger('disciplina_id');
        });
        Schema::create('logros', function (Blueprint $table) {
            $table->unsignedBigInteger('id')->primary();
            $table->unsignedBigInteger('deportista_id');
            $table->string('competencia');
            $table->string('medalla')->nullable();
            $table->unsignedSmallInteger('anio')->nullable();
        });
        Schema::create('registros_deportivos', function (Blueprint $table) {
            $table->unsignedBigInteger('id')->primary();
            $table->unsignedBigInteger('deportista_id');
            $table->unsignedBigInteger('disciplina_id');
            $table->string('competencia');
            $table->string('evento')->nullable();
            $table->date('fecha_competencia');
            $table->unsignedSmallInteger('partidos')->nullable();
            $table->unsignedSmallInteger('goles')->nullable();
            $table->unsignedSmallInteger('asistencias')->nullable();
            $table->string('marca')->nullable();
            $table->string('unidad')->nullable();
            $table->unsignedSmallInteger('puesto')->nullable();
            $table->timestamp('created_at')->nullable();
            $table->timestamp('updated_at')->nullable();
        });
        Schema::create('ofertas_patrocinio', function (Blueprint $table) {
            $table->unsignedBigInteger('id')->primary();
            $table->unsignedBigInteger('patrocinador_id');
            $table->unsignedBigInteger('deportista_id');
            $table->decimal('monto', 12, 2);
            $table->string('estado');
            $table->text('condiciones')->nullable();
        });
        Schema::create('publicaciones', function (Blueprint $table) {
            $table->unsignedBigInteger('id')->primary();
            $table->unsignedBigInteger('deportista_id');
            $table->text('texto');
            $table->string('tipo_apoyo')->nullable();
        });
        Schema::create('donaciones', function (Blueprint $table) {
            $table->unsignedBigInteger('id')->primary();
            $table->unsignedBigInteger('publicacion_id');
            $table->unsignedBigInteger('patrocinador_id');
            $table->decimal('monto', 12, 2);
            $table->string('mensaje')->nullable();
            $table->timestamp('created_at')->nullable();
        });
        Schema::create('notificaciones', function (Blueprint $table) {
            $table->unsignedBigInteger('id')->primary();
            $table->unsignedBigInteger('oferta_id')->nullable();
            $table->string('tipo')->nullable();
            $table->timestamp('fecha')->nullable();
        });
        Schema::create('patrocinadores', function (Blueprint $table) {
            $table->unsignedBigInteger('usuario_id')->primary();
            $table->string('empresa');
            $table->string('actividad')->nullable();
        });
        Schema::create('administradores', function (Blueprint $table) {
            $table->unsignedBigInteger('usuario_id')->primary();
        });
        Schema::create('campanas_marketing', function (Blueprint $table) {
            $table->unsignedBigInteger('id')->primary();
            $table->unsignedBigInteger('administrador_id');
            $table->string('nombre');
            $table->string('objetivo');
            $table->text('descripcion');
            $table->date('fecha');
            $table->string('estado');
            $table->text('resultados')->nullable();
            $table->timestamp('created_at')->nullable();
            $table->timestamp('updated_at')->nullable();
        });
    }
}
