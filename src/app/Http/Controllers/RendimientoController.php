<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RendimientoController extends Controller
{
    private function soloDeportista(Request $request): void
    {
        abort_unless($request->user()->rol === 'deportista', 403, 'Solo los deportistas pueden gestionar sus resultados.');
    }

    public function index(Request $request)
    {
        $this->soloDeportista($request);

        return [
            'disciplinas' => DB::table('deportista_disciplina as dd')
                ->join('disciplinas as d', 'd.id', '=', 'dd.disciplina_id')
                ->where('dd.deportista_id', $request->user()->id)
                ->whereRaw("LOWER(REPLACE(d.nombre, 'ú', 'u')) IN (?, ?)", ['futbol', 'atletismo'])
                ->orderBy('d.nombre')
                ->get(['d.id', 'd.nombre']),
            'registros' => DB::table('registros_deportivos as r')
                ->join('disciplinas as d', 'd.id', '=', 'r.disciplina_id')
                ->where('r.deportista_id', $request->user()->id)
                ->orderByDesc('r.fecha_competencia')
                ->orderByDesc('r.id')
                ->get([
                    'r.id', 'r.disciplina_id', 'd.nombre as disciplina', 'r.competencia',
                    'r.evento', 'r.fecha_competencia', 'r.partidos', 'r.goles',
                    'r.asistencias', 'r.marca', 'r.unidad', 'r.puesto',
                ]),
        ];
    }

    public function store(Request $request)
    {
        $this->soloDeportista($request);

        $datos = $request->validate([
            'disciplina_id' => 'required|integer|exists:disciplinas,id',
            'competencia' => 'required|string|max:200',
            'evento' => 'nullable|string|max:150',
            'fecha_competencia' => 'required|date',
            'puesto' => 'nullable|integer|min:1|max:65535',
        ]);

        $disciplina = DB::table('deportista_disciplina as dd')
            ->join('disciplinas as d', 'd.id', '=', 'dd.disciplina_id')
            ->where('dd.deportista_id', $request->user()->id)
            ->where('d.id', $datos['disciplina_id'])
            ->first(['d.id', 'd.nombre']);

        abort_if(!$disciplina, 422, 'La disciplina no pertenece a tu perfil.');

        $tipo = Str::lower(Str::ascii($disciplina->nombre));
        if ($tipo === 'futbol') {
            $datos = array_merge($datos, $request->validate([
                'partidos' => 'required|integer|min:0|max:65535',
                'goles' => 'nullable|integer|min:0|max:65535',
                'asistencias' => 'nullable|integer|min:0|max:65535',
            ]));
            $datos['marca'] = null;
            $datos['unidad'] = null;
        } elseif ($tipo === 'atletismo') {
            $datos = array_merge($datos, $request->validate([
                'evento' => 'required|string|max:150',
                'marca' => 'required|string|max:50',
                'unidad' => 'required|string|max:20',
            ]));
            $datos['partidos'] = null;
            $datos['goles'] = null;
            $datos['asistencias'] = null;
        } else {
            abort(422, 'Los registros de rendimiento están disponibles para fútbol y atletismo.');
        }

        $id = DB::table('registros_deportivos')->insertGetId([
            'deportista_id' => $request->user()->id,
            'disciplina_id' => $disciplina->id,
            'competencia' => trim($datos['competencia']),
            'evento' => isset($datos['evento']) ? trim($datos['evento']) : null,
            'fecha_competencia' => $datos['fecha_competencia'],
            'partidos' => $datos['partidos'] ?? null,
            'goles' => $datos['goles'] ?? null,
            'asistencias' => $datos['asistencias'] ?? null,
            'marca' => isset($datos['marca']) ? trim($datos['marca']) : null,
            'unidad' => isset($datos['unidad']) ? trim($datos['unidad']) : null,
            'puesto' => $datos['puesto'] ?? null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(['id' => $id], 201);
    }

    public function destroy(Request $request, int $id)
    {
        $this->soloDeportista($request);

        $eliminados = DB::table('registros_deportivos')
            ->where('id', $id)
            ->where('deportista_id', $request->user()->id)
            ->delete();

        abort_if(!$eliminados, 404, 'El registro deportivo no existe.');

        return response()->json(['message' => 'Registro eliminado.']);
    }
}
