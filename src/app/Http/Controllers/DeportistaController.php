<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DeportistaController extends Controller
{
    // Lista pública de deportistas activos (para la portada)
    public function index()
    {
        $deportistas = DB::table('deportistas as d')
            ->join('usuarios as u', 'u.id', '=', 'd.usuario_id')
            ->leftJoin('perfiles_deportivos as p', 'p.deportista_id', '=', 'd.usuario_id')
            ->where('u.estado', 'activo')
            ->orderByDesc('u.id')
            ->limit(12)
            ->get(['u.id', 'u.nombre', 'u.foto', 'd.departamento', 'd.categoria', 'p.biografia']);

        $ids = $deportistas->pluck('id');

        $disciplinas = DB::table('deportista_disciplina as dd')
            ->join('disciplinas as di', 'di.id', '=', 'dd.disciplina_id')
            ->whereIn('dd.deportista_id', $ids)
            ->get(['dd.deportista_id', 'di.nombre'])
            ->groupBy('deportista_id');

        $medallas = DB::table('logros')
            ->whereIn('deportista_id', $ids)
            ->select('deportista_id', 'medalla', DB::raw('COUNT(*) as total'))
            ->groupBy('deportista_id', 'medalla')
            ->get()
            ->groupBy('deportista_id');

        return $deportistas->map(function ($d) use ($disciplinas, $medallas) {
            $m = ($medallas[$d->id] ?? collect())->pluck('total', 'medalla');
            return [
                'id'           => $d->id,
                'nombre'       => $d->nombre,
                'foto'         => $d->foto ? '/storage/' . $d->foto : null,
                'disciplinas'  => ($disciplinas[$d->id] ?? collect())->pluck('nombre')->values(),
                'departamento' => $d->departamento,
                'categoria'    => $d->categoria,
                'biografia'    => $d->biografia ? Str::limit($d->biografia, 160) : null,
                'oro'          => (int) ($m['Oro'] ?? 0),
                'plata'        => (int) ($m['Plata'] ?? 0),
                'bronce'       => (int) ($m['Bronce'] ?? 0),
            ];
        })->values();
    }
}
