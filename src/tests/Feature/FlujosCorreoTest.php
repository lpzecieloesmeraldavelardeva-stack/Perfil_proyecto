<?php

namespace Tests\Feature;

use App\Mail\AgradecimientoAporteMail;
use App\Mail\ApoyoRecibidoMail;
use App\Mail\NuevaOfertaMail;
use App\Mail\OfertaAceptadaMail;
use App\Mail\RestablecerContrasenaMail;
use App\Models\Usuario;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

class FlujosCorreoTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Schema::create('usuarios', function (Blueprint $table) {
            $table->id();
            $table->string('nombre');
            $table->string('correo')->unique();
            $table->string('contrasena');
            $table->string('rol');
            $table->string('estado')->default('activo');
            $table->timestamps();
        });
        Schema::create('patrocinadores', function (Blueprint $table) {
            $table->unsignedBigInteger('usuario_id')->primary();
            $table->string('empresa');
            $table->string('actividad')->nullable();
        });
        Schema::create('solicitudes_apoyo', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('deportista_id');
            $table->string('tipo_apoyo');
            $table->text('descripcion')->nullable();
            $table->string('estado');
            $table->decimal('monto_recaudado', 12, 2)->default(0);
        });
        Schema::create('ofertas_patrocinio', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('solicitud_id')->nullable();
            $table->unsignedBigInteger('patrocinador_id');
            $table->unsignedBigInteger('deportista_id');
            $table->decimal('monto', 12, 2);
            $table->text('condiciones')->nullable();
            $table->string('estado');
        });
        Schema::create('notificaciones', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('usuario_id');
            $table->unsignedBigInteger('solicitud_id')->nullable();
            $table->unsignedBigInteger('oferta_id')->nullable();
            $table->string('tipo')->nullable();
            $table->text('mensaje');
            $table->timestamp('fecha')->nullable();
            $table->boolean('leido')->default(false);
        });
        Schema::create('publicaciones', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('deportista_id');
            $table->unsignedBigInteger('solicitud_id')->nullable();
            $table->text('texto');
            $table->decimal('meta', 12, 2)->nullable();
            $table->string('tipo_apoyo')->nullable();
        });
        Schema::create('donaciones', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('publicacion_id');
            $table->unsignedBigInteger('patrocinador_id');
            $table->decimal('monto', 12, 2);
            $table->string('mensaje')->nullable();
            $table->timestamps();
        });
        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });
    }

    public function test_donacion_completada_envia_confirmacion_al_patrocinador(): void
    {
        Mail::fake();
        $patrocinador = $this->crearUsuario(20, 'Patrocinador Uno', 'patrocinador@example.test', 'patrocinador');
        $deportista = $this->crearUsuario(10, 'Ana Deportista', 'ana@example.test', 'deportista');
        DB::table('publicaciones')->insert([
            'id' => 1,
            'deportista_id' => $deportista->id,
            'texto' => 'Apoyo para el torneo',
            'meta' => 1000,
        ]);
        Sanctum::actingAs($patrocinador);

        $this->postJson('/api/publicaciones/1/donar', ['monto' => 125.5])
            ->assertCreated();

        Mail::assertSent(AgradecimientoAporteMail::class, function (AgradecimientoAporteMail $mail) {
            return $mail->hasTo('patrocinador@example.test')
                && $mail->nombreDeportista === 'Ana Deportista'
                && $mail->monto === 125.5
                && $mail->tipoAporte === 'donación'
                && $mail->fecha !== '';
        });
        Mail::assertSent(ApoyoRecibidoMail::class, function (ApoyoRecibidoMail $mail) {
            return $mail->hasTo('ana@example.test')
                && $mail->nombreDeportista === 'Ana Deportista'
                && $mail->monto === 125.5
                && $mail->tipoAporte === 'donación';
        });
    }

    public function test_error_de_correo_no_interrumpe_el_registro_de_donacion(): void
    {
        $patrocinador = $this->crearUsuario(20, 'Patrocinador Uno', 'patrocinador@example.test', 'patrocinador');
        $deportista = $this->crearUsuario(10, 'Ana Deportista', 'ana@example.test', 'deportista');
        DB::table('publicaciones')->insert([
            'id' => 1,
            'deportista_id' => $deportista->id,
            'texto' => 'Apoyo para el torneo',
            'meta' => 1000,
        ]);
        Sanctum::actingAs($patrocinador);
        Mail::shouldReceive('to')
            ->once()
            ->with('patrocinador@example.test')
            ->andThrow(new RuntimeException('SMTP temporalmente no disponible.'));
        Mail::shouldReceive('to')
            ->once()
            ->with('ana@example.test')
            ->andThrow(new RuntimeException('SMTP temporalmente no disponible.'));

        $this->postJson('/api/publicaciones/1/donar', ['monto' => 125.5])
            ->assertCreated();

        $this->assertDatabaseHas('donaciones', [
            'publicacion_id' => 1,
            'patrocinador_id' => $patrocinador->id,
            'monto' => 125.5,
        ]);
    }

    public function test_nueva_oferta_notifica_al_deportista(): void
    {
        Mail::fake();
        $patrocinador = $this->crearUsuario(20, 'Patrocinador Uno', 'patrocinador@example.test', 'patrocinador');
        $deportista = $this->crearUsuario(10, 'Ana Deportista', 'ana@example.test', 'deportista');
        DB::table('patrocinadores')->insert([
            'usuario_id' => $patrocinador->id,
            'empresa' => 'Empresa Uno',
        ]);
        DB::table('solicitudes_apoyo')->insert([
            'id' => 30,
            'deportista_id' => $deportista->id,
            'tipo_apoyo' => 'Equipamiento',
            'estado' => 'abierta',
        ]);
        Sanctum::actingAs($patrocinador);

        $this->postJson('/api/ofertas', [
            'solicitud_id' => 30,
            'patrocinador_id' => $patrocinador->id,
            'monto_numerico' => 400,
            'condiciones_texto' => 'Para el próximo torneo',
        ])->assertCreated();

        Mail::assertSent(NuevaOfertaMail::class, function (NuevaOfertaMail $mail) {
            return $mail->hasTo('ana@example.test')
                && $mail->nombrePatrocinador === 'Patrocinador Uno'
                && $mail->monto === 400.0;
        });
    }

    public function test_completar_oferta_agradece_al_patrocinador_solo_una_vez(): void
    {
        Mail::fake();
        $patrocinador = $this->crearUsuario(20, 'Patrocinador Uno', 'patrocinador@example.test', 'patrocinador');
        $deportista = $this->crearUsuario(10, 'Ana Deportista', 'ana@example.test', 'deportista');
        DB::table('solicitudes_apoyo')->insert([
            'id' => 30,
            'deportista_id' => $deportista->id,
            'tipo_apoyo' => 'Equipamiento',
            'estado' => 'abierta',
            'monto_recaudado' => 0,
        ]);
        DB::table('ofertas_patrocinio')->insert([
            'id' => 40,
            'solicitud_id' => 30,
            'patrocinador_id' => $patrocinador->id,
            'deportista_id' => $deportista->id,
            'monto' => 250,
            'estado' => 'pendiente',
        ]);
        Sanctum::actingAs($patrocinador);

        $this->patchJson('/api/ofertas/40/completar')->assertOk();
        $this->patchJson('/api/ofertas/40/completar')->assertOk();

        Mail::assertSentTimes(AgradecimientoAporteMail::class, 1);
        Mail::assertSent(AgradecimientoAporteMail::class, function (AgradecimientoAporteMail $mail) {
            return $mail->hasTo('patrocinador@example.test')
                && $mail->nombreDeportista === 'Ana Deportista'
                && $mail->tipoAporte === 'oferta de patrocinio';
        });
        Mail::assertSentTimes(ApoyoRecibidoMail::class, 1);
        Mail::assertSent(ApoyoRecibidoMail::class, function (ApoyoRecibidoMail $mail) {
            return $mail->hasTo('ana@example.test')
                && $mail->nombrePatrocinador === 'Patrocinador Uno'
                && $mail->tipoAporte === 'oferta de patrocinio';
        });
    }

    public function test_aceptar_oferta_notifica_al_patrocinador_pero_rechazar_no(): void
    {
        Mail::fake();
        $patrocinador = $this->crearUsuario(20, 'Patrocinador Uno', 'patrocinador@example.test', 'patrocinador');
        $deportista = $this->crearUsuario(10, 'Ana Deportista', 'ana@example.test', 'deportista');
        DB::table('ofertas_patrocinio')->insert([
            [
                'id' => 40,
                'patrocinador_id' => $patrocinador->id,
                'deportista_id' => $deportista->id,
                'monto' => 250,
                'estado' => 'pendiente',
            ],
            [
                'id' => 41,
                'patrocinador_id' => $patrocinador->id,
                'deportista_id' => $deportista->id,
                'monto' => 100,
                'estado' => 'pendiente',
            ],
        ]);
        Sanctum::actingAs($deportista);

        $this->patchJson('/api/ofertas/40', ['estado' => 'aceptada'])->assertOk();
        $this->patchJson('/api/ofertas/41', ['estado' => 'rechazada'])->assertOk();

        Mail::assertSentTimes(OfertaAceptadaMail::class, 1);
        Mail::assertSent(OfertaAceptadaMail::class, function (OfertaAceptadaMail $mail) {
            return $mail->hasTo('patrocinador@example.test')
                && $mail->nombreDeportista === 'Ana Deportista'
                && $mail->monto === 250.0;
        });
    }

    public function test_recuperacion_usa_correo_y_token_estandar_de_laravel(): void
    {
        Mail::fake();
        $usuario = $this->crearUsuario(
            20,
            'Patrocinador Uno',
            'patrocinador@example.test',
            'patrocinador',
            Hash::make('contrasena-anterior'),
        );
        $token = null;

        $this->postJson('/api/forgot-password', ['correo' => $usuario->correo])
            ->assertOk()
            ->assertJsonPath(
                'message',
                'Si existe una cuenta con ese correo, recibirás instrucciones para restablecer tu contraseña.',
            );

        Mail::assertSent(RestablecerContrasenaMail::class, function (RestablecerContrasenaMail $mail) use (&$token, $usuario) {
            $token = parse_url($mail->urlRestablecimiento, PHP_URL_QUERY);
            parse_str($token, $parametros);
            $token = $parametros['token'] ?? null;

            return $mail->hasTo($usuario->correo)
                && str_starts_with($mail->urlRestablecimiento, 'http://localhost:5173/restablecer-contrasena?');
        });

        $this->postJson('/api/reset-password', [
            'correo' => $usuario->correo,
            'token' => $token,
            'contrasena' => 'contrasena-nueva',
            'contrasena_confirmation' => 'contrasena-nueva',
        ])->assertOk();

        $this->assertTrue(Hash::check('contrasena-nueva', $usuario->fresh()->contrasena));
    }

    private function crearUsuario(
        int $id,
        string $nombre,
        string $correo,
        string $rol,
        ?string $contrasena = null,
    ): Usuario {
        DB::table('usuarios')->insert([
            'id' => $id,
            'nombre' => $nombre,
            'correo' => $correo,
            'contrasena' => $contrasena ?? Hash::make('prueba-segura-123'),
            'rol' => $rol,
            'estado' => 'activo',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return Usuario::query()->findOrFail($id);
    }
}
