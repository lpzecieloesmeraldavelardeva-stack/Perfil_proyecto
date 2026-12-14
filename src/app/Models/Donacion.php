<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Donacion extends Model
{
    protected $table = 'donaciones';

    protected $fillable = [
        'publicacion_id',
        'patrocinador_id',
        'monto',
        'mensaje',
    ];

    public function patrocinador(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'patrocinador_id');
    }
}
