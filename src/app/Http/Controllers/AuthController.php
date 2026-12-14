<?php

namespace App\Http\Controllers;

use App\Mail\BienvenidaMail;
use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class AuthController extends Controller
{
    public function registro(Request $r)
    {
        $d = $r->validate([
            'nombre'        => 'required|string|max:150',
            'correo'        => 'required|email|max:150|unique:usuarios,correo',
            'contrasena'    => 'required|string|min:6|max:100',
            'rol'           => 'required|in:deportista,patrocinador',
            'disciplina_id' => 'required_if:rol,deportista|nullable|exists:disciplinas,id',
            'departamento'  => 'nullable|string|max:50',
            'categoria'     => 'nullable|string|max:50',
            'empresa'       => 'sometimes|nullable|string|max:150',
            'actividad'     => 'nullable|string|max:150',
        ]);

        $usuario = DB::transaction(function () use ($d) {
            $nombre = trim($d['nombre']);
            $u = Usuario::create([
                'nombre'     => $nombre,
                'correo'     => strtolower(trim($d['correo'])),
                'contrasena' => Hash::make($d['contrasena']),
                'rol'        => $d['rol'],
            ]);
            if ($d['rol'] === 'deportista') {
                DB::table('deportistas')->insert([
                    'usuario_id'   => $u->id,
                    'departamento' => $d['departamento'] ?? null,
                    'categoria'    => $d['categoria'] ?? null,
                ]);
                DB::table('perfiles_deportivos')->insert(['deportista_id' => $u->id]);
                DB::table('deportista_disciplina')->insert([
                    'deportista_id' => $u->id,
                    'disciplina_id' => $d['disciplina_id'],
                ]);
            } else {
                DB::table('patrocinadores')->insert([
                    'usuario_id' => $u->id,
                    'empresa'    => trim($d['empresa'] ?? $d['nombre']),
                    'actividad'  => $d['actividad'] ?? null,
                ]);
            }

            if ($d['rol'] === 'deportista') {
                $administradores = DB::table('usuarios')
                    ->where('rol', 'administrador')
                    ->pluck('id');

                foreach ($administradores as $administradorId) {
                    DB::table('notificaciones')->insert([
                        'usuario_id' => $administradorId,
                        'mensaje' => "Nuevo deportista registrado: {$nombre}. Requiere revisión",
                        'tipo' => 'registro_deportista',
                        'fecha' => now(),
                        'leido' => false,
                    ]);
                }
            }

            return $u;
        });

        try {
            Mail::to($usuario->correo)->send(new BienvenidaMail($usuario->nombre));
        } catch (Throwable $exception) {
            Log::warning('No se pudo enviar el correo de bienvenida.', [
                'usuario_id' => $usuario->id,
                'exception' => $exception,
            ]);
        }

        return response()->json([
            'token'   => $usuario->createToken('auth')->plainTextToken,
            'usuario' => $this->datos($usuario),
        ], 201);
    }

    public function login(Request $r)
    {
        $d = $r->validate(['correo' => 'required|email', 'contrasena' => 'required|string']);
        $u = Usuario::where('correo', strtolower(trim($d['correo'])))->first();

        if (!$u || $u->estado !== 'activo' || !Hash::check($d['contrasena'], $u->contrasena)) {
            return response()->json(['message' => 'Correo o contraseña incorrectos.'], 422);
        }
        return response()->json([
            'token'   => $this->registrarAcceso($u, $r),
            'usuario' => $this->datos($u),
        ]);
    }

    public function me(Request $r)
    {
        return response()->json(['usuario' => $this->datos($r->user())]);
    }

    public function logout(Request $r)
    {
        $r->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Sesión cerrada.']);
    }

    private function registrarAcceso(Usuario $u, Request $r): string
    {
        \Illuminate\Support\Facades\DB::table('accesos')->insert(['usuario_id' => $u->id, 'ip' => $r->ip()]);
        return $u->createToken('auth')->plainTextToken;
    }

    private function datos(Usuario $u): array
    {
        return ['id' => $u->id, 'nombre' => $u->nombre, 'correo' => $u->correo, 'rol' => $u->rol, 'foto' => $u->foto ? '/storage/' . $u->foto : null];
    }
}