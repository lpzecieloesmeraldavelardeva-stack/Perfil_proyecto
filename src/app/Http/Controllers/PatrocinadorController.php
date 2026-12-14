<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PatrocinadorController extends Controller
{
    private function soloPatrocinador(Request $request): void
    {
        abort_unless($request->user()->rol === 'patrocinador', 403, 'Solo los patrocinadores pueden consultar este perfil.');
    }

    public function mostrar(Request $request)
    {
        $this->soloPatrocinador($request);
        $usuario = $request->user();
        $patrocinador = DB::table('patrocinadores')->where('usuario_id', $usuario->id)->first();
        abort_if(!$patrocinador, 404, 'No se encontró el perfil de patrocinador.');

        $donaciones = DB::table('donaciones')->where('patrocinador_id', $usuario->id);
        $totalDonaciones = (float) (clone $donaciones)->sum('monto');
        $cantidadDonaciones = (int) (clone $donaciones)->count();
        $totalOfertas = (float) DB::table('ofertas_patrocinio')
            ->where('patrocinador_id', $usuario->id)
            ->where('estado', 'completada')
            ->sum('monto');

        $apoyosDonaciones = DB::table('donaciones as d')
            ->join('publicaciones as p', 'p.id', '=', 'd.publicacion_id')
            ->join('usuarios as u', 'u.id', '=', 'p.deportista_id')
            ->where('d.patrocinador_id', $usuario->id)
            ->groupBy('u.id', 'u.nombre')
            ->get(['u.id', 'u.nombre', DB::raw('SUM(d.monto) as total')]);

        $apoyosOfertas = DB::table('ofertas_patrocinio as o')
            ->join('usuarios as u', 'u.id', '=', 'o.deportista_id')
            ->where('o.patrocinador_id', $usuario->id)
            ->where('o.estado', 'completada')
            ->groupBy('u.id', 'u.nombre')
            ->get(['u.id', 'u.nombre', DB::raw('SUM(o.monto) as total')]);

        $deportistas = collect();
        foreach ($apoyosDonaciones as $apoyo) {
            $deportistas->put($apoyo->id, [
                'id' => (int) $apoyo->id,
                'nombre' => $apoyo->nombre,
                'donaciones' => (float) $apoyo->total,
                'ofertas' => 0.0,
            ]);
        }
        foreach ($apoyosOfertas as $apoyo) {
            $actual = $deportistas->get($apoyo->id, [
                'id' => (int) $apoyo->id,
                'nombre' => $apoyo->nombre,
                'donaciones' => 0.0,
                'ofertas' => 0.0,
            ]);
            $actual['ofertas'] = (float) $apoyo->total;
            $deportistas->put($apoyo->id, $actual);
        }

        $historialDonaciones = DB::table('donaciones as d')
            ->join('publicaciones as p', 'p.id', '=', 'd.publicacion_id')
            ->join('usuarios as u', 'u.id', '=', 'p.deportista_id')
            ->where('d.patrocinador_id', $usuario->id)
            ->orderByDesc('d.created_at')
            ->get([
                'd.id', 'd.monto', 'd.created_at', 'p.texto as publicacion',
                'p.tipo_apoyo', 'u.nombre as deportista',
            ])
            ->map(fn ($donacion) => [
                'id' => 'donacion-' . $donacion->id,
                'tipo' => 'Donación',
                'monto' => (float) $donacion->monto,
                'fecha' => $donacion->created_at,
                'estado' => 'Registrada (pago simulado)',
                'deportista' => $donacion->deportista,
                'detalle' => $donacion->tipo_apoyo ?: $donacion->publicacion,
            ]);

        $fechasOfertas = DB::table('notificaciones')
            ->whereNotNull('oferta_id')
            ->select('oferta_id')
            ->selectRaw('MIN(fecha) as fecha')
            ->groupBy('oferta_id');
        $historialOfertas = DB::table('ofertas_patrocinio as o')
            ->join('usuarios as u', 'u.id', '=', 'o.deportista_id')
            ->leftJoinSub($fechasOfertas, 'nf', fn ($join) => $join->on('nf.oferta_id', '=', 'o.id'))
            ->where('o.patrocinador_id', $usuario->id)
            ->orderByDesc('nf.fecha')
            ->get([
                'o.id', 'o.monto', 'o.estado', 'o.condiciones',
                'nf.fecha', 'u.nombre as deportista',
            ])
            ->map(fn ($oferta) => [
                'id' => 'oferta-' . $oferta->id,
                'tipo' => 'Oferta de patrocinio',
                'monto' => (float) $oferta->monto,
                'fecha' => $oferta->fecha,
                'estado' => $oferta->estado,
                'deportista' => $oferta->deportista,
                'detalle' => $oferta->condiciones,
            ]);

        return [
            'usuario' => [
                'id' => (int) $usuario->id,
                'nombre' => $usuario->nombre,
                'correo' => $usuario->correo,
                'foto' => $usuario->foto ? '/storage/' . $usuario->foto : null,
            ],
            'empresa' => $patrocinador->empresa,
            'actividad' => $patrocinador->actividad,
            'resumen' => [
                'total_donado' => $totalDonaciones,
                'total_ofertas_completadas' => $totalOfertas,
                'total_aportado' => $totalDonaciones + $totalOfertas,
                'cantidad_donaciones' => $cantidadDonaciones,
                'deportistas_apoyados' => $deportistas->count(),
            ],
            'historial' => $historialDonaciones->concat($historialOfertas)
                ->sortByDesc('fecha')->values(),
            'deportistas' => $deportistas->map(fn (array $deportista) => [
                ...$deportista,
                'total_aportado' => $deportista['donaciones'] + $deportista['ofertas'],
            ])->sortBy('nombre')->values(),
        ];
    }

    public function actualizar(Request $request)
    {
        $this->soloPatrocinador($request);
        $usuario = $request->user();
        $request->merge(['correo' => strtolower(trim((string) $request->input('correo', '')))]);
        $datos = $request->validate([
            'nombre' => 'required|string|max:150',
            'correo' => [
                'required', 'email', 'max:150',
                Rule::unique('usuarios', 'correo')->ignore($usuario->id),
            ],
            'empresa' => 'required|string|max:150',
            'actividad' => 'nullable|string|max:150',
        ]);

        DB::transaction(function () use ($usuario, $datos) {
            $usuario->nombre = trim($datos['nombre']);
            $usuario->correo = strtolower(trim($datos['correo']));
            $usuario->save();

            DB::table('patrocinadores')
                ->where('usuario_id', $usuario->id)
                ->update([
                    'empresa' => trim($datos['empresa']),
                    'actividad' => isset($datos['actividad']) ? trim($datos['actividad']) : null,
                ]);
        });

        return response()->json(['message' => 'Perfil actualizado.']);
    }
}
