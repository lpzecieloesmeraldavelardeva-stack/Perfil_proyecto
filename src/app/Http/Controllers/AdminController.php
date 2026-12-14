<?php

namespace App\Http\Controllers;

use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    private function soloAdmin(Request $r): void
    {
        abort_unless($r->user() && $r->user()->rol === 'administrador', 403, 'Acceso solo para administradores.');
    }

    public function resumen(Request $r)
    {
        $this->soloAdmin($r);

        $porRol = DB::table('usuarios')->select('rol', DB::raw('COUNT(*) as total'))->groupBy('rol')->pluck('total', 'rol');
        $mensual = DB::table('usuarios')
            ->selectRaw("to_char(created_at, 'YYYY-MM') as mes, COUNT(*) as total")
            ->where('created_at', '>=', now()->subMonths(5)->startOfMonth())
            ->groupBy('mes')->pluck('total', 'mes');

        $meses = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = now()->subMonths($i)->format('Y-m');
            $meses[] = ['mes' => $m, 'total' => (int) ($mensual[$m] ?? 0)];
        }

        $ofertas = DB::table('ofertas_patrocinio')->select('estado', DB::raw('COUNT(*) as total'))->groupBy('estado')->pluck('total', 'estado');

        return [
            'usuarios'       => (int) DB::table('usuarios')->count(),
            'deportistas'    => (int) ($porRol['deportista'] ?? 0),
            'patrocinadores' => (int) ($porRol['patrocinador'] ?? 0),
            'administradores'=> (int) ($porRol['administrador'] ?? 0),
            'bloqueados'     => (int) DB::table('usuarios')->where('estado', 'bloqueado')->count(),
            'solicitudes'    => [
                'abiertas' => (int) DB::table('solicitudes_apoyo')->where('estado', 'abierta')->count(),
                'total'    => (int) DB::table('solicitudes_apoyo')->count(),
            ],
            'ofertas' => [
                'pendientes' => (int) ($ofertas['pendiente'] ?? 0),
                'aceptadas'  => (int) ($ofertas['aceptada'] ?? 0),
                'rechazadas' => (int) ($ofertas['rechazada'] ?? 0),
                'monto_aceptado' => (float) DB::table('ofertas_patrocinio')->where('estado', 'aceptada')->sum('monto'),
            ],
            'meses'     => $meses,
            'recientes' => DB::table('usuarios')->orderByDesc('id')->limit(5)->get(['id', 'nombre', 'rol', 'created_at']),
        ];
    }

    public function usuarios(Request $r)
    {
        $this->soloAdmin($r);

        $consulta = DB::table('usuarios');
        $q = trim((string) $r->query('q', ''));
        if ($q !== '') {
            $consulta->where(fn ($w) => $w->where('nombre', 'ilike', "%$q%")->orWhere('correo', 'ilike', "%$q%"));
        }
        if (in_array($r->query('rol'), ['deportista', 'patrocinador', 'administrador'], true)) {
            $consulta->where('rol', $r->query('rol'));
        }
        if (in_array($r->query('estado'), ['activo', 'bloqueado'], true)) {
            $consulta->where('estado', $r->query('estado'));
        }

        $pag = $consulta->orderByDesc('id')->paginate(8, ['id', 'nombre', 'correo', 'rol', 'estado', 'foto', 'created_at']);

        return [
            'data' => collect($pag->items())->map(fn ($u) => [
                'id' => $u->id, 'nombre' => $u->nombre, 'correo' => $u->correo, 'rol' => $u->rol,
                'estado' => $u->estado, 'foto' => $u->foto ? '/storage/' . $u->foto : null, 'created_at' => $u->created_at,
            ])->values(),
            'total'  => $pag->total(),
            'pagina' => $pag->currentPage(),
            'ultima' => $pag->lastPage(),
        ];
    }

    public function cambiarEstado(Request $r, int $id)
    {
        $this->soloAdmin($r);
        $u = Usuario::findOrFail($id);
        abort_if($u->id === $r->user()->id, 422, 'No puedes bloquear tu propia cuenta.');

        $u->estado = $u->estado === 'activo' ? 'bloqueado' : 'activo';
        $u->save();
        if ($u->estado === 'bloqueado') $u->tokens()->delete(); // cierra sus sesiones

        return ['id' => $u->id, 'estado' => $u->estado];
    }

    public function eliminarUsuario(Request $r, int $id)
    {
        $this->soloAdmin($r);
        $u = Usuario::findOrFail($id);
        abort_if($u->id === $r->user()->id, 422, 'No puedes eliminar tu propia cuenta.');
        abort_if($u->rol === 'administrador', 422, 'No se pueden eliminar cuentas de administrador desde aquí.');

        if ($u->foto) Storage::disk('public')->delete($u->foto);
        $u->delete();

        return response()->json(['message' => 'Usuario eliminado.']);
    }

    public function disciplinas(Request $r)
    {
        $this->soloAdmin($r);

        return DB::table('disciplinas as d')
            ->leftJoin('deportista_disciplina as dd', 'dd.disciplina_id', '=', 'd.id')
            ->groupBy('d.id')
            ->orderBy('d.nombre')
            ->get(['d.id', 'd.nombre', 'd.tipo', 'd.activa', DB::raw('COUNT(dd.deportista_id) as deportistas')])
            ->map(fn ($d) => [
                'id' => $d->id, 'nombre' => $d->nombre, 'tipo' => $d->tipo,
                'activa' => (bool) $d->activa, 'deportistas' => (int) $d->deportistas,
            ])->values();
    }

    public function crearDisciplina(Request $r)
    {
        $this->soloAdmin($r);
        $d = $r->validate([
            'nombre' => 'required|string|max:100|unique:disciplinas,nombre',
            'tipo'   => 'nullable|in:Individual,Equipo,Combate',
        ]);
        $id = DB::table('disciplinas')->insertGetId([
            'nombre' => trim($d['nombre']), 'tipo' => $d['tipo'] ?? null,
            'activa' => true, 'administrador_id' => $r->user()->id,
        ]);

        return response()->json(['id' => $id], 201);
    }

    public function actualizarDisciplina(Request $r, int $id)
    {
        $this->soloAdmin($r);
        $d = $r->validate([
            'nombre' => ['sometimes', 'string', 'max:100', Rule::unique('disciplinas', 'nombre')->ignore($id)],
            'tipo'   => 'sometimes|nullable|in:Individual,Equipo,Combate',
            'activa' => 'sometimes|boolean',
        ]);
        abort_unless(DB::table('disciplinas')->where('id', $id)->exists(), 404);
        if ($d) DB::table('disciplinas')->where('id', $id)->update($d);

        return ['id' => $id];
    }

    public function reportes(Request $r)
    {
        $this->soloAdmin($r);
        return DB::table('reportes')
            ->where('administrador_id', $r->user()->id)
            ->orderByDesc('fecha_generacion')
            ->limit(30)
            ->get(['id', 'tipo_reporte', 'fecha_generacion']);
    }

    public function reporteDetalladoDeportistas(Request $r)
    {
        $this->soloAdmin($r);

        $filtros = $r->validate([
            'disciplina' => 'nullable|in:futbol,atletismo',
            'q' => 'nullable|string|max:150',
            'departamento' => 'nullable|string|max:50',
            'apoyo' => 'nullable|in:con,sin',
        ]);

        $consulta = DB::table('usuarios as u')
            ->join('deportistas as d', 'd.usuario_id', '=', 'u.id')
            ->leftJoin('perfiles_deportivos as p', 'p.deportista_id', '=', 'u.id')
            ->where('u.rol', 'deportista')
            ->orderBy('u.nombre');

        if (!empty($filtros['q'])) {
            $termino = trim($filtros['q']);
            $consulta->whereRaw('LOWER(u.nombre) LIKE ?', ['%' . mb_strtolower($termino) . '%']);
        }
        if (!empty($filtros['departamento'])) {
            $consulta->where('d.departamento', $filtros['departamento']);
        }
        if (!empty($filtros['disciplina'])) {
            $nombre = $filtros['disciplina'] === 'futbol' ? 'futbol' : 'atletismo';
            $consulta->whereExists(function ($subconsulta) use ($nombre) {
                $subconsulta->selectRaw('1')
                    ->from('deportista_disciplina as dd')
                    ->join('disciplinas as di', 'di.id', '=', 'dd.disciplina_id')
                    ->whereColumn('dd.deportista_id', 'u.id')
                    ->whereRaw("LOWER(REPLACE(di.nombre, 'ú', 'u')) = ?", [$nombre]);
            });
        }

        $deportistas = $consulta->get([
            'u.id', 'u.nombre', 'u.foto', 'u.estado', 'u.created_at',
            'd.departamento', 'd.categoria', 'd.trayectoria',
            'p.biografia', 'p.objetivos',
        ]);

        $ids = $deportistas->pluck('id');
        $disciplinas = DB::table('deportista_disciplina as dd')
            ->join('disciplinas as d', 'd.id', '=', 'dd.disciplina_id')
            ->whereIn('dd.deportista_id', $ids)
            ->orderBy('d.nombre')
            ->get(['dd.deportista_id', 'd.nombre'])
            ->groupBy('deportista_id');

        $logros = DB::table('logros')
            ->whereIn('deportista_id', $ids)
            ->orderByDesc('anio')
            ->orderByDesc('id')
            ->get(['id', 'deportista_id', 'competencia', 'medalla', 'anio'])
            ->groupBy('deportista_id');

        $registros = DB::table('registros_deportivos as r')
            ->join('disciplinas as d', 'd.id', '=', 'r.disciplina_id')
            ->whereIn('r.deportista_id', $ids)
            ->orderByDesc('r.fecha_competencia')
            ->orderByDesc('r.id')
            ->get([
                'r.id', 'r.deportista_id', 'd.nombre as disciplina',
                'r.competencia', 'r.evento', 'r.fecha_competencia',
                'r.partidos', 'r.goles', 'r.asistencias', 'r.marca', 'r.unidad', 'r.puesto',
            ])
            ->groupBy('deportista_id');

        $ofertas = DB::table('ofertas_patrocinio')
            ->whereIn('deportista_id', $ids)
            ->where('estado', 'completada')
            ->select('deportista_id')
            ->selectRaw('SUM(monto) as total')
            ->groupBy('deportista_id')
            ->pluck('total', 'deportista_id');

        $donaciones = DB::table('donaciones as d')
            ->join('publicaciones as p', 'p.id', '=', 'd.publicacion_id')
            ->whereIn('p.deportista_id', $ids)
            ->select('p.deportista_id')
            ->selectRaw('SUM(d.monto) as total')
            ->groupBy('p.deportista_id')
            ->pluck('total', 'p.deportista_id');

        $resultado = $deportistas->map(function ($deportista) use (
            $disciplinas, $logros, $registros, $ofertas, $donaciones, $filtros
        ) {
            $listaDisciplinas = $disciplinas->get($deportista->id, collect())
                ->pluck('nombre')->unique()->values();
            $rendimientos = $registros->get($deportista->id, collect());
            if (!empty($filtros['disciplina'])) {
                $objetivo = $filtros['disciplina'] === 'futbol' ? 'futbol' : 'atletismo';
                $rendimientos = $rendimientos->filter(
                    fn ($registro) => strtolower(str_replace('ú', 'u', $registro->disciplina)) === $objetivo
                )->values();
            }

            $esFutbol = $listaDisciplinas->contains(
                fn ($nombre) => strtolower(str_replace('ú', 'u', $nombre)) === 'futbol'
            );
            $registrosFutbol = $registros->get($deportista->id, collect())
                ->filter(fn ($registro) => strtolower(str_replace('ú', 'u', $registro->disciplina)) === 'futbol');
            $totalOfertas = (float) ($ofertas[$deportista->id] ?? 0);
            $totalDonaciones = (float) ($donaciones[$deportista->id] ?? 0);
            $totalApoyo = $totalOfertas + $totalDonaciones;

            return [
                'id' => (int) $deportista->id,
                'nombre' => $deportista->nombre,
                'foto' => $deportista->foto ? '/storage/' . $deportista->foto : null,
                'disciplina' => $listaDisciplinas->implode(', ') ?: 'Sin disciplina',
                'disciplinas' => $listaDisciplinas,
                'departamento' => $deportista->departamento,
                'categoria' => $deportista->categoria,
                'biografia' => $deportista->biografia,
                'objetivos' => $deportista->objetivos,
                'trayectoria' => $deportista->trayectoria,
                'total_recaudado' => $totalApoyo,
                'total_donaciones' => $totalDonaciones,
                'total_ofertas_completadas' => $totalOfertas,
                'recibio_apoyo' => $totalApoyo > 0,
                'estado' => $deportista->estado,
                'fecha' => $deportista->created_at,
                'logros' => $logros->get($deportista->id, collect())->map(fn ($logro) => [
                    'competencia' => $logro->competencia,
                    'medalla' => $logro->medalla,
                    'anio' => $logro->anio,
                ])->values(),
                'registros' => $rendimientos->map(fn ($registro) => [
                    'id' => (int) $registro->id,
                    'disciplina' => $registro->disciplina,
                    'competencia' => $registro->competencia,
                    'evento' => $registro->evento,
                    'fecha' => $registro->fecha_competencia,
                    'partidos' => $registro->partidos === null ? null : (int) $registro->partidos,
                    'goles' => $registro->goles === null ? null : (int) $registro->goles,
                    'asistencias' => $registro->asistencias === null ? null : (int) $registro->asistencias,
                    'marca' => $registro->marca,
                    'unidad' => $registro->unidad,
                    'puesto' => $registro->puesto === null ? null : (int) $registro->puesto,
                ])->values(),
                'estadisticas_futbol' => $esFutbol && $registrosFutbol->isNotEmpty() ? [
                    'partidos' => (int) $registrosFutbol->sum('partidos'),
                    'goles' => (int) $registrosFutbol->sum('goles'),
                    'asistencias' => (int) $registrosFutbol->sum('asistencias'),
                    'registros' => $registrosFutbol->count(),
                ] : null,
            ];
        })->values();

        if (($filtros['apoyo'] ?? null) === 'con') {
            $resultado = $resultado->where('recibio_apoyo', true)->values();
        } elseif (($filtros['apoyo'] ?? null) === 'sin') {
            $resultado = $resultado->where('recibio_apoyo', false)->values();
        }

        return $resultado;
    }

    public function donantes(Request $r)
    {
        $this->soloAdmin($r);

        $pag = DB::table('donaciones as d')
            ->join('usuarios as u', 'u.id', '=', 'd.patrocinador_id')
            ->leftJoin('patrocinadores as p', 'p.usuario_id', '=', 'u.id')
            ->where('u.rol', 'patrocinador')
            ->groupBy('u.id', 'u.nombre', 'u.correo', 'u.foto', 'p.empresa')
            ->orderByRaw('SUM(d.monto) DESC')
            ->select([
                'u.id', 'u.nombre', 'u.correo', 'u.foto', 'p.empresa',
                DB::raw('SUM(d.monto) as total_donado'),
                DB::raw('COUNT(d.id) as cantidad_donaciones'),
                DB::raw('MAX(d.created_at) as ultima_donacion'),
            ])
            ->paginate(20);

        return [
            'total_general' => (float) DB::table('donaciones')->sum('monto'),
            'cantidad_donaciones' => (int) DB::table('donaciones')->count(),
            'data' => collect($pag->items())->map(fn ($donante) => [
                'id' => (int) $donante->id,
                'nombre' => $donante->nombre,
                'correo' => $donante->correo,
                'empresa' => $donante->empresa,
                'foto' => $donante->foto ? '/storage/' . $donante->foto : null,
                'total_donado' => (float) $donante->total_donado,
                'cantidad_donaciones' => (int) $donante->cantidad_donaciones,
                'ultima_donacion' => $donante->ultima_donacion,
            ])->values(),
            'total' => $pag->total(),
            'pagina' => $pag->currentPage(),
            'ultima' => $pag->lastPage(),
        ];
    }

    public function persona(Request $r, int $id)
    {
        $this->soloAdmin($r);
        $usuario = DB::table('usuarios as u')
            ->leftJoin('patrocinadores as p', 'p.usuario_id', '=', 'u.id')
            ->where('u.id', $id)
            ->first([
                'u.id', 'u.nombre', 'u.correo', 'u.rol', 'u.estado', 'u.foto', 'u.created_at',
                'p.empresa', 'p.actividad',
            ]);
        abort_if(!$usuario, 404, 'La persona no existe.');

        $perfil = [
            'id' => (int) $usuario->id,
            'nombre' => $usuario->nombre,
            'correo' => $usuario->correo,
            'rol' => $usuario->rol,
            'estado' => $usuario->estado,
            'foto' => $usuario->foto ? '/storage/' . $usuario->foto : null,
            'fecha_registro' => $usuario->created_at,
            'empresa' => $usuario->empresa,
            'actividad' => $usuario->actividad,
            'donaciones' => [],
            'ofertas' => [],
            'deportistas_apoyados' => [],
            'total_donado' => 0.0,
            'total_ofertas_completadas' => 0.0,
            'deportista' => null,
        ];

        if ($usuario->rol === 'deportista') {
            $datosDeportista = DB::table('deportistas as d')
                ->leftJoin('perfiles_deportivos as p', 'p.deportista_id', '=', 'd.usuario_id')
                ->where('d.usuario_id', $id)
                ->first([
                    'd.categoria', 'd.departamento', 'd.trayectoria',
                    'p.biografia', 'p.objetivos',
                ]);

            if ($datosDeportista) {
                $totalDonaciones = (float) DB::table('donaciones as d')
                    ->join('publicaciones as p', 'p.id', '=', 'd.publicacion_id')
                    ->where('p.deportista_id', $id)
                    ->sum('d.monto');
                $totalOfertasCompletadas = (float) DB::table('ofertas_patrocinio')
                    ->where('deportista_id', $id)
                    ->where('estado', 'completada')
                    ->sum('monto');
                $totalApoyo = $totalDonaciones + $totalOfertasCompletadas;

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

                $perfil['deportista'] = [
                    'disciplinas' => $disciplinas,
                    'categoria' => $datosDeportista->categoria,
                    'departamento' => $datosDeportista->departamento,
                    'trayectoria' => $datosDeportista->trayectoria,
                    'biografia' => $datosDeportista->biografia,
                    'objetivos' => $datosDeportista->objetivos,
                    'oro' => (int) ($medallas['Oro'] ?? 0),
                    'plata' => (int) ($medallas['Plata'] ?? 0),
                    'bronce' => (int) ($medallas['Bronce'] ?? 0),
                    'recibio_apoyo' => $totalApoyo > 0,
                ];
            }

            return $perfil;
        }

        if ($usuario->rol !== 'patrocinador') {
            return $perfil;
        }

        $donaciones = DB::table('donaciones as d')
            ->join('publicaciones as p', 'p.id', '=', 'd.publicacion_id')
            ->join('usuarios as deportista', 'deportista.id', '=', 'p.deportista_id')
            ->where('d.patrocinador_id', $id)
            ->orderByDesc('d.created_at')
            ->get([
                'd.id', 'd.monto', 'd.mensaje', 'd.created_at',
                'p.texto as publicacion', 'p.tipo_apoyo',
                'deportista.id as deportista_id', 'deportista.nombre as deportista',
            ]);

        $fechasOfertas = DB::table('notificaciones')
            ->whereNotNull('oferta_id')
            ->select('oferta_id')
            ->selectRaw('MIN(fecha) as fecha')
            ->groupBy('oferta_id');
        $ofertasCompletadas = DB::table('notificaciones')
            ->where('tipo', 'oferta_completada')
            ->whereNotNull('oferta_id')
            ->select('oferta_id')
            ->selectRaw('MIN(fecha) as fecha_completada')
            ->groupBy('oferta_id');
        $ofertas = DB::table('ofertas_patrocinio as o')
            ->join('usuarios as deportista', 'deportista.id', '=', 'o.deportista_id')
            ->leftJoinSub($fechasOfertas, 'nf', fn ($join) => $join->on('nf.oferta_id', '=', 'o.id'))
            ->leftJoinSub($ofertasCompletadas, 'nc', fn ($join) => $join->on('nc.oferta_id', '=', 'o.id'))
            ->where('o.patrocinador_id', $id)
            ->orderByDesc('nf.fecha')
            ->get([
                'o.id', 'o.monto', 'o.estado', 'o.condiciones',
                'nf.fecha as fecha', 'nc.fecha_completada',
                'deportista.id as deportista_id', 'deportista.nombre as deportista',
            ]);

        $apoyados = collect();
        foreach ($donaciones as $donacion) {
            $apoyo = $apoyados->get($donacion->deportista_id, [
                'id' => (int) $donacion->deportista_id,
                'nombre' => $donacion->deportista,
                'donaciones' => 0.0,
                'ofertas_completadas' => 0.0,
            ]);
            $apoyo['donaciones'] += (float) $donacion->monto;
            $apoyados->put($donacion->deportista_id, $apoyo);
        }
        foreach ($ofertas->where('estado', 'completada') as $oferta) {
            $apoyo = $apoyados->get($oferta->deportista_id, [
                'id' => (int) $oferta->deportista_id,
                'nombre' => $oferta->deportista,
                'donaciones' => 0.0,
                'ofertas_completadas' => 0.0,
            ]);
            $apoyo['ofertas_completadas'] += (float) $oferta->monto;
            $apoyados->put($oferta->deportista_id, $apoyo);
        }

        $perfil['donaciones'] = $donaciones->map(fn ($donacion) => [
            'id' => (int) $donacion->id,
            'monto' => (float) $donacion->monto,
            'mensaje' => $donacion->mensaje,
            'fecha' => $donacion->created_at,
            'tipo_apoyo' => $donacion->tipo_apoyo,
            'publicacion' => $donacion->publicacion,
            'deportista' => $donacion->deportista,
        ])->values();
        $perfil['ofertas'] = $ofertas->map(fn ($oferta) => [
            'id' => (int) $oferta->id,
            'monto' => (float) $oferta->monto,
            'estado' => $oferta->estado,
            'condiciones' => $oferta->condiciones,
            'fecha' => $oferta->fecha,
            'fecha_completada' => $oferta->fecha_completada,
            'deportista' => $oferta->deportista,
        ])->values();
        $perfil['deportistas_apoyados'] = $apoyados->map(fn (array $apoyo) => [
            ...$apoyo,
            'total_aportado' => $apoyo['donaciones'] + $apoyo['ofertas_completadas'],
        ])->sortBy('nombre')->values();
        $perfil['total_donado'] = (float) DB::table('donaciones')
            ->where('patrocinador_id', $id)->sum('monto');
        $perfil['total_ofertas_completadas'] = (float) DB::table('ofertas_patrocinio')
            ->where('patrocinador_id', $id)->where('estado', 'completada')->sum('monto');

        return $perfil;
    }

    public function transacciones(Request $r)
    {
        $this->soloAdmin($r);

        $fechasOfertas = DB::table('notificaciones')
            ->whereNotNull('oferta_id')
            ->select('oferta_id')
            ->selectRaw('MIN(fecha) as fecha')
            ->groupBy('oferta_id');

        $donaciones = DB::table('donaciones as d')
            ->join('publicaciones as p', 'p.id', '=', 'd.publicacion_id')
            ->join('usuarios as patrocinador', 'patrocinador.id', '=', 'd.patrocinador_id')
            ->join('usuarios as deportista', 'deportista.id', '=', 'p.deportista_id')
            ->where('patrocinador.rol', 'patrocinador')
            ->where('deportista.rol', 'deportista')
            ->get([
                'd.id', 'd.created_at as fecha', 'd.monto',
                'patrocinador.nombre as patrocinador',
                'deportista.nombre as deportista',
            ])
            ->map(fn ($donacion) => [
                'id' => 'donacion-' . $donacion->id,
                'fecha' => $donacion->fecha,
                'patrocinador' => $donacion->patrocinador,
                'deportista' => $donacion->deportista,
                'monto' => (float) $donacion->monto,
                'tipo' => 'Donación directa',
                'estado' => 'Completada',
            ]);

        $ofertas = DB::table('ofertas_patrocinio as o')
            ->join('usuarios as patrocinador', 'patrocinador.id', '=', 'o.patrocinador_id')
            ->join('usuarios as deportista', 'deportista.id', '=', 'o.deportista_id')
            ->leftJoinSub($fechasOfertas, 'nf', fn ($join) => $join->on('nf.oferta_id', '=', 'o.id'))
            ->where('patrocinador.rol', 'patrocinador')
            ->where('deportista.rol', 'deportista')
            ->whereIn('o.estado', ['pendiente', 'aceptada', 'completada'])
            ->get([
                'o.id', 'o.monto', 'o.estado', 'nf.fecha',
                'patrocinador.nombre as patrocinador',
                'deportista.nombre as deportista',
            ])
            ->map(fn ($oferta) => [
                'id' => 'oferta-' . $oferta->id,
                'fecha' => $oferta->fecha,
                'patrocinador' => $oferta->patrocinador,
                'deportista' => $oferta->deportista,
                'monto' => (float) $oferta->monto,
                'tipo' => 'Oferta de patrocinio',
                'estado' => $oferta->estado === 'completada' ? 'Completada' : 'Pendiente',
            ]);

        return $donaciones->concat($ofertas)
            ->sortByDesc(fn (array $transaccion) => $transaccion['fecha'] ?? '')
            ->values();
    }

    public function generarReporte(Request $r)
    {
        $this->soloAdmin($r);
        $d = $r->validate([
            'tipo' => 'required|in:general,usuarios,solicitudes,ofertas,donaciones',
        ]);

        abort_unless(DB::table('administradores')->where('usuario_id', $r->user()->id)->exists(),
            422, 'La cuenta no tiene un registro administrativo asociado.');

        $id = DB::table('reportes')->insertGetId([
            'administrador_id' => $r->user()->id,
            'tipo_reporte' => $d['tipo'],
            'fecha_generacion' => now(),
        ]);

        $datos = match ($d['tipo']) {
            'usuarios' => DB::table('usuarios')
                ->select('rol', DB::raw('COUNT(*) as total'))
                ->groupBy('rol')->get(),
            'solicitudes' => DB::table('solicitudes_apoyo')
                ->select('estado', DB::raw('COUNT(*) as total'))
                ->groupBy('estado')->get(),
            'ofertas' => DB::table('ofertas_patrocinio')
                ->select('estado', DB::raw('COUNT(*) as total'))
                ->groupBy('estado')->get(),
            'donaciones' => DB::table('donaciones')
                ->select(DB::raw('SUM(monto) as total'), DB::raw('COUNT(*) as operaciones'))
                ->first(),
            default => [
                'usuarios' => DB::table('usuarios')->count(),
                'deportistas' => DB::table('usuarios')->where('rol', 'deportista')->count(),
                'patrocinadores' => DB::table('usuarios')->where('rol', 'patrocinador')->count(),
                'solicitudes' => DB::table('solicitudes_apoyo')->count(),
                'ofertas' => DB::table('ofertas_patrocinio')->count(),
                'donaciones' => (float) DB::table('donaciones')->sum('monto'),
            ],
        };

        return response()->json([
            'id' => $id,
            'tipo_reporte' => $d['tipo'],
            'fecha_generacion' => now()->toIso8601String(),
            'datos' => $datos,
        ], 201);
    }
}