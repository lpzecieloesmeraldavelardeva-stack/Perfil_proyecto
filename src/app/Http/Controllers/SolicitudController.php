<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SolicitudController extends Controller
{
    private function soloDeportista(Request $r): void
    {
        abort_unless($r->user()->rol === 'deportista', 403, 'Solo los deportistas pueden hacer esto.');
    }

    public function index(Request $r)
    {
        $this->soloDeportista($r);

        return DB::table('solicitudes_apoyo as s')
            ->leftJoin('publicaciones as p', 'p.solicitud_id', '=', 's.id')
            ->where('s.deportista_id', $r->user()->id)
            ->orderByDesc('s.id')
            ->get([
                's.id', 's.tipo_apoyo', 's.descripcion', 's.estado',
                'p.id as publicacion_id',
            ]);
    }

    public function store(Request $r)
    {
        $this->soloDeportista($r);
        $d = $r->validate([
            'tipo_apoyo'  => 'required|string|max:100',
            'descripcion' => 'nullable|string|max:2000',
        ]);

        $id = DB::table('solicitudes_apoyo')->insertGetId([
            'deportista_id' => $r->user()->id,
            'tipo_apoyo'    => trim($d['tipo_apoyo']),
            'descripcion'   => isset($d['descripcion']) ? trim($d['descripcion']) : null,
            'estado'        => 'abierta',
        ]);

        return response()->json(
            DB::table('solicitudes_apoyo')->where('id', $id)->first(['id', 'tipo_apoyo', 'descripcion', 'estado']),
            201
        );
    }

    public function actualizar(Request $r, int $id)
    {
        $this->soloDeportista($r);
        $d = $r->validate(['estado' => 'required|in:abierta,cerrada']);

        $filas = DB::table('solicitudes_apoyo')
            ->where('id', $id)
            ->where('deportista_id', $r->user()->id)
            ->update(['estado' => $d['estado']]);

        if ($filas === 0) {
            return response()->json(['message' => 'La solicitud no existe.'], 404);
        }
        return response()->json(['estado' => $d['estado']]);
    }

    public function borrar(Request $r, int $id)
    {
        $this->soloDeportista($r);

        $filas = DB::table('solicitudes_apoyo')
            ->where('id', $id)
            ->where('deportista_id', $r->user()->id)
            ->delete();

        if ($filas === 0) {
            return response()->json(['message' => 'La solicitud no existe.'], 404);
        }
        return response()->json(['ok' => true]);
    }
}