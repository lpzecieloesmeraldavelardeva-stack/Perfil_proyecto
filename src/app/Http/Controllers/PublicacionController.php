<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class PublicacionController extends Controller
{
    public function index(Request $r)
    {
        $yo = $r->user('sanctum');

        $consulta = DB::table('publicaciones as p')
            ->join('usuarios as u', 'u.id', '=', 'p.deportista_id')
            ->where('u.estado', 'activo')
            ->orderByDesc('p.id');

        if ($r->filled('deportista')) {
            $consulta->where('p.deportista_id', (int) $r->query('deportista'));
        }

        $filas = $consulta->limit(min(max((int) $r->query('limite', 12), 1), 50))
            ->get(['p.id', 'p.deportista_id', 'p.solicitud_id', 'p.texto', 'p.imagen', 'p.tipo_apoyo', 'p.meta', 'p.created_at', 'u.nombre', 'u.foto', 'u.rol']);

        $ids = $filas->pluck('id');

        $totales = DB::table('donaciones')
            ->whereIn('publicacion_id', $ids)
            ->select('publicacion_id', DB::raw('SUM(monto) as recaudado'), DB::raw('COUNT(*) as donantes'))
            ->groupBy('publicacion_id')->get()->keyBy('publicacion_id');

        $recaudadoSolicitudes = DB::table('solicitudes_apoyo')
            ->whereIn('id', $filas->pluck('solicitud_id')->filter())
            ->pluck('monto_recaudado', 'id');

        $likes = DB::table('me_gusta')->whereIn('publicacion_id', $ids)
            ->select('publicacion_id', DB::raw('COUNT(*) as n'))->groupBy('publicacion_id')->pluck('n', 'publicacion_id');

        $mios = $yo
            ? DB::table('me_gusta')->whereIn('publicacion_id', $ids)->where('usuario_id', $yo->id)->pluck('publicacion_id')->map(fn ($x) => (int) $x)->all()
            : [];

        $coms = DB::table('comentarios')->whereIn('publicacion_id', $ids)
            ->select('publicacion_id', DB::raw('COUNT(*) as n'))->groupBy('publicacion_id')->pluck('n', 'publicacion_id');

        $disciplinas = DB::table('deportista_disciplina as dd')
            ->join('disciplinas as di', 'di.id', '=', 'dd.disciplina_id')
            ->whereIn('dd.deportista_id', $filas->pluck('deportista_id')->unique())
            ->get(['dd.deportista_id', 'di.nombre'])->groupBy('deportista_id');

        return $filas->map(fn ($f) => [
            'id'          => $f->id,
            'texto'       => $f->texto,
            'imagen'      => $f->imagen ? '/storage/' . $f->imagen : null,
            'tipo_apoyo'  => $f->tipo_apoyo,
            'meta'        => $f->meta !== null ? (float) $f->meta : null,
            'recaudado'   => (float) ($totales->get($f->id)->recaudado ?? 0)
                + (float) ($recaudadoSolicitudes[$f->solicitud_id] ?? 0),
            'donantes'    => (int) ($totales->get($f->id)->donantes ?? 0),
            'likes'       => (int) ($likes[$f->id] ?? 0),
            'yo_like'     => in_array((int) $f->id, $mios, true),
            'comentarios' => (int) ($coms[$f->id] ?? 0),
            'creada'      => $f->created_at,
            'autor'       => [
                'id'          => $f->deportista_id,
                'nombre'      => $f->nombre,
                'foto'        => $f->foto ? '/storage/' . $f->foto : null,
                'rol'         => $f->rol,
                'disciplinas' => $disciplinas->get($f->deportista_id, collect())->pluck('nombre')->values(),
            ],
        ])->values();
    }

    public function crear(Request $r)
    {
        $u = $r->user();
        abort_unless(in_array($u->rol, ['deportista', 'patrocinador'], true), 403, 'Tu rol no puede publicar.');

        $d = $r->validate([
            'texto'      => 'required|string|max:1500',
            'imagen'     => 'nullable|image|mimes:jpg,jpeg,png,webp|max:3072',
            'tipo_apoyo' => 'nullable|string|max:50',
            'meta'       => 'nullable|numeric|min:1|max:10000000',
            'solicitud_id' => 'nullable|integer|exists:solicitudes_apoyo,id',
        ]);

        $solicitudId = $d['solicitud_id'] ?? null;
        if ($solicitudId !== null) {
            abort_unless($u->rol === 'deportista', 403, 'Solo los deportistas pueden vincular una solicitud.');
            abort_if(!isset($d['meta']), 422, 'Define una meta para mostrar el progreso de la solicitud.');
            $solicitudValida = DB::table('solicitudes_apoyo')
                ->where('id', $solicitudId)
                ->where('deportista_id', $u->id)
                ->where('estado', 'abierta')
                ->exists();
            abort_unless($solicitudValida, 422, 'La solicitud debe ser tuya y estar abierta.');
            abort_if(
                DB::table('publicaciones')->where('solicitud_id', $solicitudId)->exists(),
                422,
                'Esta solicitud ya está vinculada a otra publicación.'
            );
        }

        $ruta = $r->hasFile('imagen') ? $r->file('imagen')->store('publicaciones', 'public') : null;
        $esDeportista = $u->rol === 'deportista';

        $id = DB::table('publicaciones')->insertGetId([
            'deportista_id' => $u->id,
            'solicitud_id'  => $esDeportista ? $solicitudId : null,
            'texto'         => trim($d['texto']),
            'imagen'        => $ruta,
            'tipo_apoyo'    => $esDeportista ? ($d['tipo_apoyo'] ?? null) : null,
            'meta'          => $esDeportista ? ($d['meta'] ?? null) : null,
            'created_at'    => now(),
            'updated_at'    => now(),
        ]);

        return response()->json(['id' => $id], 201);
    }

    public function eliminar(Request $r, int $id)
    {
        $u = $r->user();
        $p = DB::table('publicaciones')->where('id', $id)->first();
        abort_if(!$p, 404, 'Publicación no encontrada.');
        abort_unless((int) $p->deportista_id === (int) $u->id || $u->rol === 'administrador', 403, 'No puedes eliminar esta publicación.');

        if ($p->imagen) Storage::disk('public')->delete($p->imagen);
        DB::table('publicaciones')->where('id', $id)->delete();

        return response()->json(['message' => 'Publicación eliminada.']);
    }

    public function alternarLike(Request $r, int $id)
    {
        $u = $r->user();
        abort_unless(DB::table('publicaciones')->where('id', $id)->exists(), 404, 'Publicación no encontrada.');

        $fila = DB::table('me_gusta')->where('publicacion_id', $id)->where('usuario_id', $u->id);
        if ($fila->exists()) {
            $fila->delete();
            $activo = false;
        } else {
            DB::table('me_gusta')->insert(['publicacion_id' => $id, 'usuario_id' => $u->id, 'created_at' => now(), 'updated_at' => now()]);
            $activo = true;
        }

        return ['yo_like' => $activo, 'likes' => (int) DB::table('me_gusta')->where('publicacion_id', $id)->count()];
    }

    public function comentarios(int $id)
    {
        return DB::table('comentarios as c')
            ->join('usuarios as u', 'u.id', '=', 'c.usuario_id')
            ->where('c.publicacion_id', $id)
            ->orderBy('c.id')
            ->limit(100)
            ->get(['c.id', 'c.texto', 'c.created_at', 'u.id as usuario_id', 'u.nombre', 'u.foto', 'u.rol'])
            ->map(fn ($c) => [
                'id'    => $c->id,
                'texto' => $c->texto,
                'creada' => $c->created_at,
                'autor' => [
                    'id'     => $c->usuario_id,
                    'nombre' => $c->nombre,
                    'foto'   => $c->foto ? '/storage/' . $c->foto : null,
                    'rol'    => $c->rol,
                ],
            ])->values();
    }

    public function comentar(Request $r, int $id)
    {
        $d = $r->validate(['texto' => 'required|string|max:500']);
        abort_unless(DB::table('publicaciones')->where('id', $id)->exists(), 404, 'Publicación no encontrada.');

        $cid = DB::table('comentarios')->insertGetId([
            'publicacion_id' => $id,
            'usuario_id'     => $r->user()->id,
            'texto'          => trim($d['texto']),
            'created_at'     => now(),
            'updated_at'     => now(),
        ]);

        return response()->json(['id' => $cid], 201);
    }

    public function eliminarComentario(Request $r, int $id)
    {
        $c = DB::table('comentarios')->where('id', $id)->first();
        abort_if(!$c, 404, 'Comentario no encontrado.');
        abort_unless((int) $c->usuario_id === (int) $r->user()->id || $r->user()->rol === 'administrador', 403, 'No puedes eliminar este comentario.');

        DB::table('comentarios')->where('id', $id)->delete();

        return ['message' => 'Comentario eliminado.'];
    }
}
