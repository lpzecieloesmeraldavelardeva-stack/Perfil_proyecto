<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DeportistaController;
use App\Http\Controllers\OfertaController;
use App\Http\Controllers\PerfilController;
use App\Http\Controllers\SolicitudController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/disciplinas', fn () => DB::table('disciplinas')->where('activa', true)->orderBy('nombre')->get(['id', 'nombre', 'tipo']));
Route::get('/deportistas', [DeportistaController::class, 'index']);

Route::post('/registro', [AuthController::class, 'registro'])->middleware('throttle:10,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/perfil/foto', [PerfilController::class, 'subirFoto']);
    Route::delete('/perfil/foto', [PerfilController::class, 'quitarFoto']);

    Route::get('/perfil', [PerfilController::class, 'mostrar']);
    Route::put('/perfil', [PerfilController::class, 'actualizar']);
    Route::get('/logros', [PerfilController::class, 'logros']);
    Route::post('/logros', [PerfilController::class, 'crearLogro']);
    Route::delete('/logros/{id}', [PerfilController::class, 'borrarLogro']);

    Route::get('/solicitudes', [SolicitudController::class, 'index']);
    Route::post('/solicitudes', [SolicitudController::class, 'store']);
    Route::patch('/solicitudes/{id}', [SolicitudController::class, 'actualizar']);
    Route::delete('/solicitudes/{id}', [SolicitudController::class, 'borrar']);

    Route::get('/ofertas', [OfertaController::class, 'index']);
    Route::patch('/ofertas/{id}', [OfertaController::class, 'responder']);
});

Route::get('/estadisticas', fn () => [
    'deportistas'  => DB::table('deportistas')->count(),
    'patrocinadores' => DB::table('patrocinadores')->count(),
    'ofertas'      => DB::table('ofertas_patrocinio')->count(),
    'solicitudes'  => DB::table('solicitudes_apoyo')->where('estado', 'abierta')->count(),
]);