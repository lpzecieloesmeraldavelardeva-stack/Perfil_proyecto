<?php

namespace App\Http\Controllers;

use App\Mail\AgradecimientoAporteMail;
use App\Mail\ApoyoRecibidoMail;
use App\Mail\NuevaOfertaMail;
use App\Mail\OfertaAceptadaMail;
use App\Models\OfertaPatrocinio;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class OfertaController extends Controller
{
    public function crear(Request $r)
    {
        $u = $r->user();
        abort_unless($u->rol === 'patrocinador', 403, 'Solo los patrocinadores pueden enviar ofertas.');

        $d = $r->validate([
            'solicitud_id'     => 'required|integer|exists:solicitudes_apoyo,id',
            'patrocinador_id'  => 'required|integer|exists:patrocinadores,usuario_id',
            'monto_numerico'   => 'required|numeric|gt:0|max:9999999999.99',
            'condiciones_texto' => 'nullable|string|max:5000',
        ]);
        abort_unless((int) $d['patrocinador_id'] === (int) $u->id, 403, 'No puedes enviar ofertas desde otra cuenta.');

        $oferta = DB::transaction(function () use ($d, $u) {
            $solicitud = DB::table('solicitudes_apoyo')
                ->where('id', $d['solicitud_id'])
                ->lockForUpdate()
                ->first();

            abort_if(!$solicitud, 404, 'La solicitud no existe.');
            abort_unless($solicitud->estado === 'abierta', 422, 'La solicitud ya no está abierta.');

            $oferta = OfertaPatrocinio::create([
                'solicitud_id' => $solicitud->id,
                'patrocinador_id' => $u->id,
                'deportista_id' => $solicitud->deportista_id,
                'monto' => $d['monto_numerico'],
                'condiciones' => isset($d['condiciones_texto']) ? trim($d['condiciones_texto']) : null,
                'estado' => 'pendiente',
            ]);

            $empresa = DB::table('patrocinadores')
                ->where('usuario_id', $u->id)
                ->value('empresa') ?: $u->nombre;

            DB::table('notificaciones')->insert([
                'usuario_id' => $solicitud->deportista_id,
                'solicitud_id' => $solicitud->id,
                'oferta_id' => $oferta->id,
                'tipo' => 'oferta',
                'mensaje' => $empresa . ' te envió una oferta de Bs '
                    . number_format((float) $d['monto_numerico'], 2) . '.',
            ]);

            return $oferta;
        });

        try {
            $deportista = DB::table('usuarios')
                ->where('id', $oferta->deportista_id)
                ->first(['nombre', 'correo']);

            if ($deportista) {
                Mail::to($deportista->correo)->send(new NuevaOfertaMail(
                    $deportista->nombre,
                    $u->nombre,
                    (float) $oferta->monto,
                    $oferta->condiciones,
                ));
            }
        } catch (Throwable $exception) {
            Log::warning('No se pudo enviar la notificación de nueva oferta.', [
                'oferta_id' => $oferta->id,
                'patrocinador_id' => $u->id,
                'deportista_id' => $oferta->deportista_id,
                'exception' => $exception,
            ]);
        }

        return response()->json([
            'id' => $oferta->id,
            'solicitud_id' => (int) $d['solicitud_id'],
            'patrocinador_id' => (int) $oferta->patrocinador_id,
            'deportista_id' => (int) $oferta->deportista_id,
            'monto' => (float) $oferta->monto,
            'condiciones' => $oferta->condiciones,
            'estado' => $oferta->estado,
        ], 201);
    }

    private function soloDeportista(Request $r): void
    {
        abort_unless($r->user()->rol === 'deportista', 403, 'Solo los deportistas pueden hacer esto.');
    }

    public function index(Request $r)
    {
        $this->soloDeportista($r);

        return DB::table('ofertas_patrocinio as o')
            ->join('patrocinadores as p', 'p.usuario_id', '=', 'o.patrocinador_id')
            ->join('usuarios as u', 'u.id', '=', 'o.patrocinador_id')
            ->where('o.deportista_id', $r->user()->id)
            ->orderByDesc('o.id')
            ->get([
                'o.id', 'o.monto', 'o.condiciones', 'o.estado',
                'p.empresa', 'p.actividad', 'u.nombre as patrocinador',
            ]);
    }

    public function completar(Request $r, int $id)
    {
        $u = $r->user();
        abort_unless($u->rol === 'patrocinador', 403, 'Solo los patrocinadores pueden completar ofertas.');

        $resultado = DB::transaction(function () use ($u, $id) {
            $oferta = DB::table('ofertas_patrocinio')
                ->where('id', $id)
                ->lockForUpdate()
                ->first();

            abort_if(!$oferta, 404, 'La oferta no existe.');
            abort_unless((int) $oferta->patrocinador_id === (int) $u->id, 403, 'No puedes completar una oferta de otra cuenta.');
            abort_if(!$oferta->solicitud_id, 422, 'La oferta no está vinculada a una solicitud de apoyo.');

            if ($oferta->estado === 'completada') {
                return [
                    'monto_recaudado' => (float) DB::table('solicitudes_apoyo')
                        ->where('id', $oferta->solicitud_id)
                        ->value('monto_recaudado'),
                    'completada_ahora' => false,
                ];
            }

            abort_unless($oferta->estado === 'pendiente', 422, 'Solo se pueden completar ofertas pendientes.');

            $solicitud = DB::table('solicitudes_apoyo')
                ->where('id', $oferta->solicitud_id)
                ->lockForUpdate()
                ->first();

            abort_if(!$solicitud, 404, 'La solicitud de apoyo ya no existe.');

            DB::table('solicitudes_apoyo')
                ->where('id', $solicitud->id)
                ->increment('monto_recaudado', $oferta->monto);

            DB::table('ofertas_patrocinio')->where('id', $id)->update(['estado' => 'completada']);
            DB::table('notificaciones')->insert([
                'usuario_id' => $oferta->deportista_id,
                'oferta_id'  => $id,
                'tipo'       => 'oferta_completada',
                'mensaje'    => $u->nombre . ' completó el pago de tu oferta de Bs '
                    . number_format((float) $oferta->monto, 2) . '.',
            ]);

            return [
                'monto_recaudado' => (float) $solicitud->monto_recaudado + (float) $oferta->monto,
                'completada_ahora' => true,
                'deportista_id' => (int) $oferta->deportista_id,
                'monto' => (float) $oferta->monto,
            ];
        });

        if ($resultado['completada_ahora']) {
            $deportista = DB::table('usuarios')
                ->where('id', $resultado['deportista_id'])
                ->first(['nombre', 'correo']);

            try {
                if ($deportista) {
                    Mail::to($u->correo)->send(new AgradecimientoAporteMail(
                        $u->nombre,
                        $deportista->nombre,
                        $resultado['monto'],
                        'oferta de patrocinio',
                    ));
                }
            } catch (Throwable $exception) {
                Log::warning('No se pudo enviar la confirmación de oferta completada.', [
                    'oferta_id' => $id,
                    'patrocinador_id' => $u->id,
                    'deportista_id' => $resultado['deportista_id'],
                    'exception' => $exception,
                ]);
            }

            try {
                if ($deportista) {
                    Mail::to($deportista->correo)->send(new ApoyoRecibidoMail(
                        $deportista->nombre,
                        $u->nombre,
                        $resultado['monto'],
                        'oferta de patrocinio',
                    ));
                }
            } catch (Throwable $exception) {
                Log::warning('No se pudo avisar al deportista de la oferta completada.', [
                    'oferta_id' => $id,
                    'patrocinador_id' => $u->id,
                    'deportista_id' => $resultado['deportista_id'],
                    'exception' => $exception,
                ]);
            }
        }

        return response()->json([
            'id' => $id,
            'estado' => 'completada',
            'monto_recaudado' => $resultado['monto_recaudado'],
        ]);
    }

    public function responder(Request $r, int $id)
    {
        $this->soloDeportista($r);
        $d = $r->validate(['estado' => 'required|in:aceptada,rechazada']);

        $resultado = DB::transaction(function () use ($r, $d, $id) {
            $oferta = DB::table('ofertas_patrocinio')
                ->where('id', $id)
                ->where('deportista_id', $r->user()->id)
                ->lockForUpdate()
                ->first();

            if (!$oferta) {
                return ['resultado' => 'no_encontrada'];
            }
            if ($oferta->estado !== 'pendiente') {
                return ['resultado' => 'respondida'];
            }

            DB::table('ofertas_patrocinio')->where('id', $id)->update(['estado' => $d['estado']]);

            DB::table('notificaciones')->insert([
                'usuario_id' => $oferta->patrocinador_id,
                'oferta_id'  => $id,
                'tipo'       => 'respuesta_oferta',
                'mensaje'    => $r->user()->nombre . ' '
                    . ($d['estado'] === 'aceptada' ? 'aceptó' : 'rechazó')
                    . ' tu oferta de Bs ' . number_format((float) $oferta->monto, 2) . '.',
            ]);

            return ['resultado' => 'actualizada', 'oferta' => $oferta];
        });

        if ($resultado['resultado'] === 'no_encontrada') {
            return response()->json(['message' => 'La oferta no existe.'], 404);
        }
        if ($resultado['resultado'] === 'respondida') {
            return response()->json(['message' => 'Esta oferta ya fue respondida.'], 422);
        }

        if ($d['estado'] === 'aceptada') {
            try {
                $patrocinador = DB::table('usuarios')
                    ->where('id', $resultado['oferta']->patrocinador_id)
                    ->first(['nombre', 'correo']);

                if ($patrocinador) {
                    Mail::to($patrocinador->correo)->send(new OfertaAceptadaMail(
                        $patrocinador->nombre,
                        $r->user()->nombre,
                        (float) $resultado['oferta']->monto,
                    ));
                }
            } catch (Throwable $exception) {
                Log::warning('No se pudo enviar la notificación de oferta aceptada.', [
                    'oferta_id' => $id,
                    'patrocinador_id' => $resultado['oferta']->patrocinador_id,
                    'deportista_id' => $r->user()->id,
                    'exception' => $exception,
                ]);
            }
        }

        return response()->json(['estado' => $d['estado']]);
    }
}