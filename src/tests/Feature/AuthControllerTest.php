<?php

namespace Tests\Feature;

use App\Mail\BienvenidaMail;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class AuthControllerTest extends TestCase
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
            $table->string('foto')->nullable();
            $table->timestamps();
        });
        Schema::create('patrocinadores', function (Blueprint $table) {
            $table->unsignedBigInteger('usuario_id')->primary();
            $table->string('empresa');
            $table->string('actividad')->nullable();
        });
        Schema::create('personal_access_tokens', function (Blueprint $table) {
            $table->id();
            $table->morphs('tokenable');
            $table->string('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });
    }

    public function test_registro_envia_correo_de_bienvenida_sin_salir_a_smtp(): void
    {
        Mail::fake();

        $this->postJson('/api/registro', [
            'nombre' => 'Deportista Ejemplo',
            'correo' => 'deportista@example.test',
            'contrasena' => 'clave-segura-123',
            'rol' => 'patrocinador',
        ])->assertCreated()
            ->assertJsonPath('usuario.nombre', 'Deportista Ejemplo')
            ->assertJsonPath('usuario.correo', 'deportista@example.test');

        Mail::assertSent(BienvenidaMail::class, function (BienvenidaMail $mail) {
            $contenido = $mail->render();

            return $mail->hasTo('deportista@example.test')
                && $mail->nombre === 'Deportista Ejemplo'
                && str_contains($contenido, 'Apoyo Deportivo')
                && str_contains($contenido, 'Qué bueno tenerte');
        });
    }
}
