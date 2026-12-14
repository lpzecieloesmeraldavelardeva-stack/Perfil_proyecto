<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CampanaController extends Controller
{
    private function soloAdmin(Request $request): void
    {
        abort_unless($request->user()->rol === 'administrador', 403, 'Acceso solo para administradores.');
    }

    public function index(Request $request)
    {
        $this->soloAdmin($request);

        return DB::table('campanas_marketing')
            ->orderByDesc('fecha')
            ->orderByDesc('id')
            ->get([
                'id', 'nombre', 'objetivo', 'descripcion', 'fecha',
                'estado', 'resultados', 'created_at', 'updated_at',
            ]);
    }

    public function store(Request $request)
    {
        $this->soloAdmin($request);
        abort_unless(DB::table('administradores')->where('usuario_id', $request->user()->id)->exists(),
            422, 'La cuenta no tiene un registro administrativo asociado.');
        $datos = $request->validate([
            'nombre' => 'required|string|max:150',
            'objetivo' => 'required|string|max:200',
            'descripcion' => 'required|string|max:5000',
            'fecha' => 'required|date',
            'estado' => ['required', Rule::in(['planificada', 'activa', 'finalizada', 'pausada'])],
            'resultados' => 'nullable|string|max:5000',
        ]);

        $id = DB::table('campanas_marketing')->insertGetId([
            ...$datos,
            'administrador_id' => $request->user()->id,
            'nombre' => trim($datos['nombre']),
            'objetivo' => trim($datos['objetivo']),
            'descripcion' => trim($datos['descripcion']),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(['id' => $id], 201);
    }

    public function update(Request $request, int $id)
    {
        $this->soloAdmin($request);
        $datos = $request->validate([
            'nombre' => 'sometimes|required|string|max:150',
            'objetivo' => 'sometimes|required|string|max:200',
            'descripcion' => 'sometimes|required|string|max:5000',
            'fecha' => 'sometimes|required|date',
            'estado' => ['sometimes', 'required', Rule::in(['planificada', 'activa', 'finalizada', 'pausada'])],
            'resultados' => 'sometimes|nullable|string|max:5000',
        ]);

        $existe = DB::table('campanas_marketing')->where('id', $id)->exists();
        abort_unless($existe, 404, 'La campaña no existe.');

        foreach (['nombre', 'objetivo', 'descripcion'] as $campo) {
            if (isset($datos[$campo])) {
                $datos[$campo] = trim($datos[$campo]);
            }
        }
        $datos['updated_at'] = now();
        DB::table('campanas_marketing')->where('id', $id)->update($datos);

        return response()->json(['id' => $id]);
    }

    public function destroy(Request $request, int $id)
    {
        $this->soloAdmin($request);
        $eliminados = DB::table('campanas_marketing')->where('id', $id)->delete();
        abort_if(!$eliminados, 404, 'La campaña no existe.');

        return response()->json(['message' => 'Campaña eliminada.']);
    }
}
