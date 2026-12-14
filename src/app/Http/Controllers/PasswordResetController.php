<?php

namespace App\Http\Controllers;

use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;

class PasswordResetController extends Controller
{
    public function solicitar(Request $request)
    {
        $datos = $request->validate([
            'correo' => 'required|email|max:150',
        ]);

        Password::broker()->sendResetLink([
            'correo' => mb_strtolower(trim($datos['correo'])),
        ]);

        return response()->json([
            'message' => 'Si existe una cuenta con ese correo, recibirás instrucciones para restablecer tu contraseña.',
        ]);
    }

    public function restablecer(Request $request)
    {
        $datos = $request->validate([
            'correo' => 'required|email|max:150',
            'token' => 'required|string',
            'contrasena' => 'required|string|min:8|confirmed',
        ]);

        $estado = Password::broker()->reset([
            'correo' => mb_strtolower(trim($datos['correo'])),
            'token' => $datos['token'],
            'password' => $datos['contrasena'],
        ], function (Usuario $usuario, string $contrasena) {
            $usuario->forceFill([
                'contrasena' => Hash::make($contrasena),
            ])->save();
        });

        if ($estado === Password::PASSWORD_RESET) {
            return response()->json([
                'message' => 'Tu contraseña fue restablecida. Ya puedes iniciar sesión.',
            ]);
        }

        return response()->json([
            'message' => 'El enlace de recuperación no es válido o ya expiró.',
        ], 422);
    }
}
