<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PerfilController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/disciplinas', fn () => DB::table('disciplinas')->where('activa', true)->orderBy('nombre')->get(['id', 'nombre', 'tipo']));

Route::post('/registro', [AuthController::class, 'registro'])->middleware('throttle:10,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/perfil/foto', [PerfilController::class, 'subirFoto']);
    Route::delete('/perfil/foto', [PerfilController::class, 'quitarFoto']);
});
