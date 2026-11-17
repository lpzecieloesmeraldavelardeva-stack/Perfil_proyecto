<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OfertaController extends Controller
{
    private function soloDeportista(Request $r): void
    {
        abort_unless($r->user()->rol === 'deportista', 403, 'Solo los deportistas pueden hacer esto.');
    }

    public function index(Request $r)
    {
        $this->soloDeportista($r);

        return DB::table('ofertas_patrocinio as o')
            ->join('patrocinadores as p', 'p.usuario_id', '=', 'o.patrocinador_id')
            ->join('usuarios as u', 'u.id', '=', 'o.patrocinador_id')
            ->where('o.deportista_id', $r->user()->id)
            ->orderByDesc('o.id')
            ->get([
                'o.id', 'o.monto', 'o.condiciones', 'o.estado',
                'p.empresa', 'p.actividad', 'u.nombre as patrocinador',
            ]);
    }

    public function responder(Request $r, int $id)
    {
        $this->soloDeportista($r);
        $d = $r->validate(['estado' => 'required|in:aceptada,rechazada']);

        $oferta = DB::table('ofertas_patrocinio')
            ->where('id', $id)
            ->where('deportista_id', $r->user()->id)
            ->first();

        if (!$oferta) {
            return response()->json(['message' => 'La oferta no existe.'], 404);
        }
        if ($oferta->estado !== 'pendiente') {
            return response()->json(['message' => 'Esta oferta ya fue respondida.'], 422);
        }

        DB::transaction(function () use ($r, $d, $oferta, $id) {
            DB::table('ofertas_patrocinio')->where('id', $id)->update(['estado' => $d['estado']]);

            DB::table('notificaciones')->insert([
                'usuario_id' => $oferta->patrocinador_id,
                'oferta_id'  => $id,
                'mensaje'    => $r->user()->nombre . ' '
                    . ($d['estado'] === 'aceptada' ? 'aceptó' : 'rechazó')
                    . ' tu oferta de Bs ' . number_format((float) $oferta->monto, 2) . '.',
            ]);
        });

        return response()->json(['estado' => $d['estado']]);
    }
}