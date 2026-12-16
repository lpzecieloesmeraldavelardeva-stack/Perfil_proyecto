<?php

namespace App\Http\Controllers;

use App\Mail\AgradecimientoAporteMail;
use App\Mail\ApoyoRecibidoMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class DonacionController extends Controller
{
    public function donar(Request $r, int $id)
    {
        $u = $r->user();
        abort_unless($u->rol === 'patrocinador', 403, 'Solo los patrocinadores pueden donar.');

        $d = $r->validate([
            'monto'   => 'required|numeric|min:1|max:1000000',
            'mensaje' => 'nullable|string|max:300',
        ]);

        $p = DB::table('publicaciones')->where('id', $id)->first();
        abort_if(!$p, 404, 'Publicación no encontrada.');
        abort_if($p->meta === null, 422, 'Esta publicación no pide apoyo económico.');

        $empresa = DB::table('patrocinadores')->where('usuario_id', $u->id)->value('empresa') ?: $u->nombre;

        DB::transaction(function () use ($u, $p, $id, $d, $empresa) {
            DB::table('donaciones')->insert([
                'publicacion_id'  => $id,
                'patrocinador_id' => $u->id,
                'monto'           => $d['monto'],
                'mensaje'         => isset($d['mensaje']) ? trim($d['mensaje']) : null,
                'created_at'      => now(),
                'updated_at'      => now(),
            ]);
            DB::table('notificaciones')->insert([
                'usuario_id' => $p->deportista_id,
                'tipo'       => 'donacion',
                'mensaje'    => $empresa . ' donó Bs ' . number_format((float) $d['monto'], 2) . ' a tu publicación',
            ]);
        });

        $deportista = DB::table('usuarios')
            ->where('id', $p->deportista_id)
            ->first(['nombre', 'correo']);

        try {
            if ($deportista) {
                Mail::to($u->correo)->send(new AgradecimientoAporteMail(
                    $u->nombre,
                    $deportista->nombre,
                    (float) $d['monto'],
                    'donación',
                ));
            }
        } catch (Throwable $exception) {
            Log::warning('No se pudo enviar la confirmación de donación.', [
                'patrocinador_id' => $u->id,
                'deportista_id' => $p->deportista_id,
                'exception' => $exception,
            ]);
        }

        try {
            if ($deportista) {
                Mail::to($deportista->correo)->send(new ApoyoRecibidoMail(
                    $deportista->nombre,
                    $empresa,
                    (float) $d['monto'],
                    'donación',
                ));
            }
        } catch (Throwable $exception) {
            Log::warning('No se pudo avisar al deportista de la donación recibida.', [
                'patrocinador_id' => $u->id,
                'deportista_id' => $p->deportista_id,
                'exception' => $exception,
            ]);
        }

        $t = DB::table('donaciones')->where('publicacion_id', $id)
            ->selectRaw('COALESCE(SUM(monto), 0) as recaudado, COUNT(*) as donantes')->first();

        $recaudadoSolicitud = $p->solicitud_id
            ? (float) DB::table('solicitudes_apoyo')->where('id', $p->solicitud_id)->value('monto_recaudado')
            : 0;

        return response()->json([
            'recaudado' => (float) $t->recaudado + $recaudadoSolicitud,
            'donantes' => (int) $t->donantes,
        ], 201);
    }

    public function mias(Request $r)
    {
        abort_unless($r->user()->rol === 'patrocinador', 403, 'Solo para patrocinadores.');

        $consulta = DB::table('donaciones as d')
            ->join('publicaciones as p', 'p.id', '=', 'd.publicacion_id')
            ->join('usuarios as u', 'u.id', '=', 'p.deportista_id')
            ->where('d.patrocinador_id', $r->user()->id);
        $resumen = (clone $consulta)
            ->selectRaw('COALESCE(SUM(d.monto), 0) as total, COUNT(d.id) as cantidad, COUNT(DISTINCT p.deportista_id) as deportistas')
            ->first();
        $filas = (clone $consulta)
            ->orderByDesc('d.created_at')
            ->get([
                'd.id', 'd.monto', 'd.mensaje', 'd.created_at',
                'p.texto', 'p.tipo_apoyo', 'u.nombre as deportista',
            ]);

        return [
            'total'       => (float) $resumen->total,
            'cantidad'    => (int) $resumen->cantidad,
            'deportistas' => (int) $resumen->deportistas,
            'lista'       => $filas->map(fn ($f) => [
                'id' => $f->id, 'monto' => (float) $f->monto, 'mensaje' => $f->mensaje,
                'creada' => $f->created_at, 'deportista' => $f->deportista,
                'tipo_apoyo' => $f->tipo_apoyo,
                'publicacion' => mb_strimwidth($f->texto, 0, 90, '...'),
            ])->values(),
        ];
    }
}