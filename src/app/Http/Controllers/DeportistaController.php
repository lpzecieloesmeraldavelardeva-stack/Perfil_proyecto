<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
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

        $solicitudes = DB::table('solicitudes_apoyo')
            ->whereIn('deportista_id', $ids)
            ->where('estado', 'abierta')
            ->orderByDesc('id')
            ->get(['id', 'deportista_id', 'tipo_apoyo', 'descripcion'])
            ->groupBy('deportista_id');

        return $deportistas->map(function ($d) use ($disciplinas, $medallas, $solicitudes) {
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
                'solicitudes'  => ($solicitudes[$d->id] ?? collect())
                    ->map(fn ($s) => [
                        'id' => (int) $s->id,
                        'tipo_apoyo' => $s->tipo_apoyo,
                        'descripcion' => $s->descripcion,
                    ])->values(),
            ];
        })->values();
    }

    public function show(Request $r, int $id)
    {
        abort_unless($r->user()->rol === 'patrocinador', 403, 'Solo los patrocinadores pueden consultar este perfil.');

        $deportista = DB::table('deportistas as d')
            ->join('usuarios as u', 'u.id', '=', 'd.usuario_id')
            ->leftJoin('perfiles_deportivos as p', 'p.deportista_id', '=', 'd.usuario_id')
            ->where('u.id', $id)
            ->where('u.rol', 'deportista')
            ->where('u.estado', 'activo')
            ->first([
                'u.id', 'u.nombre', 'u.correo', 'u.foto',
                'd.categoria', 'd.departamento', 'd.trayectoria',
                'p.biografia', 'p.objetivos',
            ]);

        abort_if(!$deportista, 404, 'No se encontró el perfil del deportista.');

        $disciplinas = DB::table('deportista_disciplina as dd')
            ->join('disciplinas as di', 'di.id', '=', 'dd.disciplina_id')
            ->where('dd.deportista_id', $id)
            ->orderBy('di.nombre')
            ->pluck('di.nombre')
            ->values();
        $medallas = DB::table('logros')
            ->where('deportista_id', $id)
            ->select('medalla', DB::raw('COUNT(*) as total'))
            ->groupBy('medalla')
            ->get()
            ->pluck('total', 'medalla');

        return [
            'id' => (int) $deportista->id,
            'nombre' => $deportista->nombre,
            'correo' => $deportista->correo,
            'foto' => $deportista->foto ? '/storage/' . $deportista->foto : null,
            'disciplinas' => $disciplinas,
            'categoria' => $deportista->categoria,
            'departamento' => $deportista->departamento,
            'trayectoria' => $deportista->trayectoria,
            'biografia' => $deportista->biografia,
            'objetivos' => $deportista->objetivos,
            'oro' => (int) ($medallas['Oro'] ?? 0),
            'plata' => (int) ($medallas['Plata'] ?? 0),
            'bronce' => (int) ($medallas['Bronce'] ?? 0),
        ];
    }
}
