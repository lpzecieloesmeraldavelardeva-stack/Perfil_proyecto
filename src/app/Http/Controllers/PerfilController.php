<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class PerfilController extends Controller
{
    public function subirFoto(Request $r)
    {
        $r->validate(['foto' => 'required|image|mimes:jpg,jpeg,png,webp|max:2048']);
        $u = $r->user();

        if ($u->foto) Storage::disk('public')->delete($u->foto);
        $u->foto = $r->file('foto')->store('fotos', 'public');
        $u->save();

        return response()->json(['foto' => '/storage/' . $u->foto]);
    }

    public function quitarFoto(Request $r)
    {
        $u = $r->user();
        if ($u->foto) Storage::disk('public')->delete($u->foto);
        $u->foto = null;
        $u->save();

        return response()->json(['foto' => null]);
    }

    private function deportista(Request $r)
    {
        $u = $r->user();
        abort_unless($u->rol === 'deportista', 403, 'Solo para deportistas.');
        return $u;
    }

    public function mostrar(Request $r)
    {
        $u = $this->deportista($r);
        $dep = DB::table('deportistas')->where('usuario_id', $u->id)->first();
        $perfil = DB::table('perfiles_deportivos')->where('deportista_id', $u->id)->first();
        $disciplinas = DB::table('deportista_disciplina as dd')
            ->join('disciplinas as d', 'd.id', '=', 'dd.disciplina_id')
            ->where('dd.deportista_id', $u->id)
            ->pluck('d.nombre');

        return response()->json([
            'departamento' => $dep->departamento ?? null,
            'categoria'    => $dep->categoria ?? null,
            'trayectoria'  => $dep->trayectoria ?? null,
            'biografia'    => $perfil->biografia ?? null,
            'objetivos'    => $perfil->objetivos ?? null,
            'disciplinas'  => $disciplinas,
        ]);
    }

    public function actualizar(Request $r)
    {
        $u = $this->deportista($r);
        $d = $r->validate([
            'departamento' => 'nullable|string|max:50',
            'categoria'    => 'nullable|string|max:50',
            'trayectoria'  => 'nullable|string|max:2000',
            'biografia'    => 'nullable|string|max:2000',
            'objetivos'    => 'nullable|string|max:2000',
        ]);

        DB::transaction(function () use ($u, $d) {
            $dep = Arr::only($d, ['departamento', 'categoria', 'trayectoria']);
            if ($dep) DB::table('deportistas')->where('usuario_id', $u->id)->update($dep);

            $perfil = Arr::only($d, ['biografia', 'objetivos']);
            if ($perfil) {
                DB::table('perfiles_deportivos')->updateOrInsert(['deportista_id' => $u->id], $perfil);
            }
        });

        return response()->json(['message' => 'Perfil actualizado.']);
    }

    public function logros(Request $r)
    {
        $u = $this->deportista($r);
        return DB::table('logros')
            ->where('deportista_id', $u->id)
            ->orderByDesc('anio')->orderByDesc('id')
            ->get(['id', 'competencia', 'medalla', 'anio']);
    }

    public function crearLogro(Request $r)
    {
        $u = $this->deportista($r);
        $d = $r->validate([
            'competencia' => 'required|string|max:200',
            'medalla'     => 'nullable|string|max:50',
            'anio'        => 'nullable|integer|min:1950|max:' . ((int) date('Y') + 1),
        ]);

        $id = DB::table('logros')->insertGetId([
            'deportista_id' => $u->id,
            'competencia'   => trim($d['competencia']),
            'medalla'       => $d['medalla'] ?? null,
            'anio'          => $d['anio'] ?? null,
        ]);

        return response()->json(DB::table('logros')->where('id', $id)->first(['id', 'competencia', 'medalla', 'anio']), 201);
    }

    public function borrarLogro(Request $r, int $id)
    {
        $u = $this->deportista($r);
        $borrados = DB::table('logros')->where('id', $id)->where('deportista_id', $u->id)->delete();
        abort_if(!$borrados, 404, 'Logro no encontrado.');

        return response()->json(['message' => 'Logro eliminado.']);
    }
}