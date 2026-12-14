<?php

namespace App\Models;

use App\Mail\RestablecerContrasenaMail;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\HasApiTokens;
use Throwable;

class Usuario extends Authenticatable
{
    use HasApiTokens;

    protected $table = 'usuarios';
    protected $fillable = ['nombre', 'correo', 'contrasena', 'rol', 'estado', 'foto'];
    protected $hidden = ['contrasena'];

    public function getAuthPassword()
    {
        return $this->contrasena;
    }

    public function getEmailForPasswordReset(): string
    {
        return $this->correo;
    }

    public function sendPasswordResetNotification($token): void
    {
        $url = rtrim((string) config('app.frontend_url'), '/')
            . '/restablecer-contrasena?'
            . http_build_query([
                'token' => $token,
                'correo' => $this->correo,
            ], '', '&', PHP_QUERY_RFC3986);

        try {
            Mail::to($this->correo)->send(
                new RestablecerContrasenaMail(
                    $this->nombre,
                    $url,
                    (int) config('auth.passwords.users.expire', 60),
                )
            );
        } catch (Throwable $exception) {
            Log::warning('No se pudo enviar el correo de recuperación de contraseña.', [
                'usuario_id' => $this->getKey(),
                'exception' => $exception,
            ]);
        }
    }

    public function donaciones(): HasMany
    {
        return $this->hasMany(Donacion::class, 'patrocinador_id');
    }

    public function perfilPatrocinador(): HasOne
    {
        return $this->hasOne(Patrocinador::class, 'usuario_id');
    }
}
