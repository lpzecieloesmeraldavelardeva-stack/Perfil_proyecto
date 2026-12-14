<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Patrocinador extends Model
{
    protected $table = 'patrocinadores';
    protected $primaryKey = 'usuario_id';
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = ['usuario_id', 'empresa', 'actividad'];

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'usuario_id');
    }

    public function donaciones(): HasMany
    {
        return $this->hasMany(Donacion::class, 'patrocinador_id', 'usuario_id');
    }
}
