<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotificacionController extends Controller
{
    public function index(Request $r)
    {
        $usuarioId = $r->user()->id;
        $datos = DB::table('notificaciones')
            ->where('usuario_id', $usuarioId)
            ->orderByDesc('fecha')
            ->limit(30)
            ->get(['id', 'mensaje', 'tipo', 'prioridad', 'fecha', 'leido', 'solicitud_id', 'oferta_id']);

        return [
            'no_leidas' => (int) $datos->where('leido', false)->count(),
            'data' => $datos,
        ];
    }

    public function marcarLeida(Request $r, int $id)
    {
        $actualizadas = DB::table('notificaciones')
            ->where('id', $id)
            ->where('usuario_id', $r->user()->id)
            ->update(['leido' => true]);

        abort_if(!$actualizadas, 404, 'Notificación no encontrada.');
        return ['id' => $id, 'leido' => true];
    }

    public function marcarTodas(Request $r)
    {
        DB::table('notificaciones')
            ->where('usuario_id', $r->user()->id)
            ->where('leido', false)
            ->update(['leido' => true]);

        return ['message' => 'Notificaciones marcadas como leídas.'];
    }
}
