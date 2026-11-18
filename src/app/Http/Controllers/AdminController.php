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
}