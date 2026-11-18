<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ActividadController extends Controller
{
    // Estadísticas de actividad para el panel del administrador
    public function admin(Request $r)
    {
        abort_unless($r->user()->rol === 'administrador', 403, 'Acceso solo para administradores.');

        $porDia = DB::table('accesos')
            ->selectRaw("to_char(created_at, 'YYYY-MM-DD') as dia, COUNT(*) as total, COUNT(DISTINCT usuario_id) as usuarios")
            ->where('created_at', '>=', now()->subDays(13)->startOfDay())
            ->groupBy('dia')->get()->keyBy('dia');
        $accesos = [];
        for ($i = 13; $i >= 0; $i--) {
            $d = now()->subDays($i)->format('Y-m-d');
            $f = $porDia->get($d);
            $accesos[] = ['dia' => $d, 'total' => (int) ($f->total ?? 0), 'usuarios' => (int) ($f->usuarios ?? 0)];
        }

        $donPorMes = DB::table('donaciones')
            ->selectRaw("to_char(created_at, 'YYYY-MM') as mes, SUM(monto) as total")
            ->where('created_at', '>=', now()->subMonths(5)->startOfMonth())
            ->groupBy('mes')->pluck('total', 'mes');
        $donaciones = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = now()->subMonths($i)->format('Y-m');
            $donaciones[] = ['mes' => $m, 'total' => (float) ($donPorMes[$m] ?? 0)];
        }

        $activos = DB::select(<<<'SQL'
            SELECT t.*, (t.accesos + t.publicaciones * 3 + t.comentarios + t.donaciones * 5) AS puntos
            FROM (
                SELECT u.id, u.nombre, u.rol, u.foto,
                    (SELECT COUNT(*) FROM accesos a WHERE a.usuario_id = u.id) AS accesos,
                    (SELECT COUNT(*) FROM publicaciones p WHERE p.deportista_id = u.id) AS publicaciones,
                    (SELECT COUNT(*) FROM comentarios c WHERE c.usuario_id = u.id) AS comentarios,
                    (SELECT COUNT(*) FROM donaciones d WHERE d.patrocinador_id = u.id) AS donaciones
                FROM usuarios u WHERE u.rol <> 'administrador'
            ) t
            ORDER BY puntos DESC, t.id LIMIT 6
        SQL);

        return [
            'totales' => [
                'accesos_hoy'   => (int) DB::table('accesos')->where('created_at', '>=', now()->startOfDay())->count(),
                'usuarios_hoy'  => (int) DB::table('accesos')->where('created_at', '>=', now()->startOfDay())->distinct()->count('usuario_id'),
                'publicaciones' => (int) DB::table('publicaciones')->count(),
                'comentarios'   => (int) DB::table('comentarios')->count(),
                'donado'        => (float) DB::table('donaciones')->sum('monto'),
            ],
            'accesos'    => $accesos,
            'donaciones' => $donaciones,
            'solicitudes_por_estado' => DB::table('solicitudes_apoyo')
                ->select('estado', DB::raw('COUNT(*) as total'))->groupBy('estado')->get(),
            'solicitudes_por_disciplina' => DB::table('solicitudes_apoyo as s')
                ->join('deportista_disciplina as dd', 'dd.deportista_id', '=', 's.deportista_id')
                ->join('disciplinas as di', 'di.id', '=', 'dd.disciplina_id')
                ->select('di.nombre', DB::raw('COUNT(*) as total'))->groupBy('di.nombre')->orderByDesc('total')->get(),
            'mas_activos' => array_map(fn ($a) => [
                'id' => $a->id, 'nombre' => $a->nombre, 'rol' => $a->rol,
                'foto' => $a->foto ? '/storage/' . $a->foto : null,
                'accesos' => (int) $a->accesos, 'publicaciones' => (int) $a->publicaciones,
                'comentarios' => (int) $a->comentarios, 'donaciones' => (int) $a->donaciones,
                'puntos' => (int) $a->puntos,
            ], $activos),
        ];
    }

    // Movimientos: el administrador ve todos; los demás, solo los suyos
    public function movimientos(Request $r)
    {
        $u = $r->user();

        $base = <<<'SQL'
            SELECT 'registro' AS tipo, u.id AS usuario_id, u.nombre, 'se registró como ' || u.rol AS detalle, u.created_at AS fecha
              FROM usuarios u
            UNION ALL
            SELECT 'acceso', u.id, u.nombre, 'inició sesión', a.created_at
              FROM accesos a JOIN usuarios u ON u.id = a.usuario_id
            UNION ALL
            SELECT 'publicacion', u.id, u.nombre, 'publicó en el muro', p.created_at
              FROM publicaciones p JOIN usuarios u ON u.id = p.deportista_id
            UNION ALL
            SELECT 'comentario', u.id, u.nombre, 'comentó una publicación', c.created_at
              FROM comentarios c JOIN usuarios u ON u.id = c.usuario_id
            UNION ALL
            SELECT 'donacion', u.id, u.nombre, 'donó Bs ' || d.monto, d.created_at
              FROM donaciones d JOIN usuarios u ON u.id = d.patrocinador_id
            UNION ALL
            SELECT 'donacion', u.id, u.nombre, 'recibió una donación de Bs ' || d.monto, d.created_at
              FROM donaciones d JOIN publicaciones p ON p.id = d.publicacion_id JOIN usuarios u ON u.id = p.deportista_id
        SQL;

        $sql = "SELECT * FROM ($base) m";
        $params = [];
        if ($u->rol !== 'administrador') {
            $sql .= ' WHERE m.usuario_id = ?';
            $params[] = $u->id;
        }
        $sql .= ' ORDER BY m.fecha DESC LIMIT 30';

        return array_map(fn ($f) => (array) $f, DB::select($sql, $params));
    }
}