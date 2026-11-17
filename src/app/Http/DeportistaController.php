<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\DB;

class DeportistaController extends Controller
{
    public function index()
    {
        $filas = DB::table('deportistas as d')
            ->join('usuarios as u', 'u.id', '=', 'd.usuario_id')
            ->leftJoin('perfiles_deportivos as p', 'p.deportista_id', '=', 'd.usuario_id')
            ->where('u.estado', 'activo')
            ->orderByDesc('u.id')
            ->limit(12)
            ->get(['u.id', 'u.nombre', 'u.foto', 'd.departamento', 'd.categoria', 'p.biografia']);

        $ids = $filas->pluck('id');

        $medallas = DB::table('logros')
            ->whereIn('deportista_id', $ids)
            ->select('deportista_id', 'medalla', DB::raw('count(*) as n'))
            ->groupBy('deportista_id', 'medalla')
            ->get()
            ->groupBy('deportista_id');

        $disciplinas = DB::table('deportista_disciplina as dd')
            ->join('disciplinas as di', 'di.id', '=', 'dd.disciplina_id')
            ->whereIn('dd.deportista_id', $ids)
            ->get(['dd.deportista_id', 'di.nombre'])
            ->groupBy('deportista_id');

        return $filas->map(function ($f) use ($medallas, $disciplinas) {
            $m = $medallas->get($f->id, collect())->pluck('n', 'medalla');
            return [
                'id'           => $f->id,
                'nombre'       => $f->nombre,
                'foto'         => $f->foto ? '/storage/' . $f->foto : null,
                'departamento' => $f->departamento,
                'categoria'    => $f->categoria,
                'biografia'    => $f->biografia,
                'disciplinas'  => $disciplinas->get($f->id, collect())->pluck('nombre')->values(),
                'oro'          => (int) ($m['Oro'] ?? 0),
                'plata'        => (int) ($m['Plata'] ?? 0),
                'bronce'       => (int) ($m['Bronce'] ?? 0),
            ];
        })->values();
    }
}