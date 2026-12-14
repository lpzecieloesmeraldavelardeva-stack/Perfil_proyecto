<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OfertaPatrocinio extends Model
{
    protected $table = 'ofertas_patrocinio';

    public $timestamps = false;

    protected $fillable = [
        'solicitud_id',
        'patrocinador_id',
        'deportista_id',
        'monto',
        'condiciones',
        'estado',
    ];
}
