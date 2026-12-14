<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CampanaController;
use App\Http\Controllers\DeportistaController;
use App\Http\Controllers\OfertaController;
use App\Http\Controllers\PerfilController;
use App\Http\Controllers\RendimientoController;
use App\Http\Controllers\SolicitudController;
use App\Http\Controllers\NotificacionController;
use App\Http\Controllers\PasswordResetController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/disciplinas', fn () => DB::table('disciplinas')->where('activa', true)->orderBy('nombre')->get(['id', 'nombre', 'tipo']));
Route::get('/deportistas', [DeportistaController::class, 'index']);

Route::post('/registro', [AuthController::class, 'registro'])->middleware('throttle:10,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/forgot-password', [PasswordResetController::class, 'solicitar'])->middleware('throttle:5,1');
Route::post('/reset-password', [PasswordResetController::class, 'restablecer'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/deportistas/{id}', [DeportistaController::class, 'show'])->whereNumber('id');
    Route::post('/perfil/foto', [PerfilController::class, 'subirFoto']);
    Route::delete('/perfil/foto', [PerfilController::class, 'quitarFoto']);

    Route::get('/perfil', [PerfilController::class, 'mostrar']);
    Route::put('/perfil', [PerfilController::class, 'actualizar']);
    Route::get('/logros', [PerfilController::class, 'logros']);
    Route::post('/logros', [PerfilController::class, 'crearLogro']);
    Route::delete('/logros/{id}', [PerfilController::class, 'borrarLogro']);
    Route::get('/rendimiento', [RendimientoController::class, 'index']);
    Route::post('/rendimiento', [RendimientoController::class, 'store']);
    Route::delete('/rendimiento/{id}', [RendimientoController::class, 'destroy']);
    Route::get('/perfil/patrocinador', [\App\Http\Controllers\PatrocinadorController::class, 'mostrar']);
    Route::put('/perfil/patrocinador', [\App\Http\Controllers\PatrocinadorController::class, 'actualizar']);

    Route::get('/solicitudes', [SolicitudController::class, 'index']);
    Route::post('/solicitudes', [SolicitudController::class, 'store']);
    Route::patch('/solicitudes/{id}', [SolicitudController::class, 'actualizar']);
    Route::delete('/solicitudes/{id}', [SolicitudController::class, 'borrar']);

    Route::get('/ofertas', [OfertaController::class, 'index']);
    Route::post('/ofertas', [OfertaController::class, 'crear']);
    Route::patch('/ofertas/{id}/completar', [OfertaController::class, 'completar']);
    Route::patch('/ofertas/{id}', [OfertaController::class, 'responder']);

    Route::get('/notificaciones', [NotificacionController::class, 'index']);
    Route::patch('/notificaciones/{id}/leer', [NotificacionController::class, 'marcarLeida']);
    Route::post('/notificaciones/leer-todas', [NotificacionController::class, 'marcarTodas']);
});

Route::get('/estadisticas', fn () => [
    'deportistas'  => DB::table('deportistas')->count(),
    'patrocinadores' => DB::table('patrocinadores')->count(),
    'ofertas'      => DB::table('ofertas_patrocinio')->count(),
    'solicitudes'  => DB::table('solicitudes_apoyo')->where('estado', 'abierta')->count(),
]);

Route::middleware('auth:sanctum')->prefix('admin')->group(function () {
    Route::get('/resumen', [\App\Http\Controllers\AdminController::class, 'resumen']);
    Route::get('/usuarios', [\App\Http\Controllers\AdminController::class, 'usuarios']);
    Route::patch('/usuarios/{id}/estado', [\App\Http\Controllers\AdminController::class, 'cambiarEstado']);
    Route::delete('/usuarios/{id}', [\App\Http\Controllers\AdminController::class, 'eliminarUsuario']);
    Route::get('/disciplinas', [\App\Http\Controllers\AdminController::class, 'disciplinas']);
    Route::post('/disciplinas', [\App\Http\Controllers\AdminController::class, 'crearDisciplina']);
    Route::patch('/disciplinas/{id}', [\App\Http\Controllers\AdminController::class, 'actualizarDisciplina']);
    Route::get('/reportes/deportistas', [\App\Http\Controllers\AdminController::class, 'reporteDetalladoDeportistas']);
    Route::get('/reportes/transacciones', [\App\Http\Controllers\AdminController::class, 'transacciones']);
    Route::get('/reportes', [\App\Http\Controllers\AdminController::class, 'reportes']);
    Route::post('/reportes', [\App\Http\Controllers\AdminController::class, 'generarReporte']);
    Route::get('/donantes', [\App\Http\Controllers\AdminController::class, 'donantes']);
    Route::get('/personas/{id}', [\App\Http\Controllers\AdminController::class, 'persona']);
    Route::get('/campanas', [CampanaController::class, 'index']);
    Route::post('/campanas', [CampanaController::class, 'store']);
    Route::patch('/campanas/{id}', [CampanaController::class, 'update']);
    Route::delete('/campanas/{id}', [CampanaController::class, 'destroy']);
});

Route::get('/publicaciones', [\App\Http\Controllers\PublicacionController::class, 'index']);
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/publicaciones', [\App\Http\Controllers\PublicacionController::class, 'crear']);
    Route::delete('/publicaciones/{id}', [\App\Http\Controllers\PublicacionController::class, 'eliminar']);
});

Route::get('/publicaciones/{id}/comentarios', [\App\Http\Controllers\PublicacionController::class, 'comentarios']);
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/publicaciones/{id}/like', [\App\Http\Controllers\PublicacionController::class, 'alternarLike']);
    Route::post('/publicaciones/{id}/comentarios', [\App\Http\Controllers\PublicacionController::class, 'comentar']);
    Route::delete('/comentarios/{id}', [\App\Http\Controllers\PublicacionController::class, 'eliminarComentario']);
});

Route::post('/newsletter', function (\Illuminate\Http\Request $r) {
    $d = $r->validate(['correo' => 'required|email|max:150']);
    \Illuminate\Support\Facades\DB::table('suscriptores')->updateOrInsert(
        ['correo' => strtolower(trim($d['correo']))],
        ['created_at' => now(), 'updated_at' => now()]
    );
    return response()->json(['message' => '¡Gracias por suscribirte!'], 201);
})->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/admin/actividad', [\App\Http\Controllers\ActividadController::class, 'admin']);
    Route::get('/movimientos', [\App\Http\Controllers\ActividadController::class, 'movimientos']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/publicaciones/{id}/donar', [\App\Http\Controllers\DonacionController::class, 'donar']);
    Route::get('/mis-donaciones', [\App\Http\Controllers\DonacionController::class, 'mias']);
});

Route::post('/suscripciones', function (\Illuminate\Http\Request $r) {
    $d = $r->validate(['correo' => 'required|email|max:150']);
    \Illuminate\Support\Facades\DB::table('suscripciones')->insertOrIgnore(['correo' => strtolower(trim($d['correo']))]);
    return response()->json(['message' => '¡Gracias por suscribirte!'], 201);
})->middleware('throttle:5,1');
