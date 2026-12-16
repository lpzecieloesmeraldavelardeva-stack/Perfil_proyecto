<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ApoyoRecibidoMail extends Mailable
{
    use Queueable, SerializesModels;

    public readonly string $fecha;

    public function __construct(
        public readonly string $nombreDeportista,
        public readonly string $nombrePatrocinador,
        public readonly float $monto,
        public readonly string $tipoAporte,
    ) {
        $this->fecha = now('America/La_Paz')->format('d/m/Y H:i');
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: '¡Recibiste un nuevo apoyo! | Apoyo Deportivo',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.aporte-confirmado',
            text: 'emails.texto',
            with: [
                'titulo' => '¡Recibiste un nuevo apoyo!',
                'saludo' => 'Hola ' . $this->nombreDeportista . ',',
                'mensaje' => $this->nombrePatrocinador . ' completó una ' . $this->tipoAporte . ' para ti.',
                'detalles' => 'Patrocinador: ' . $this->nombrePatrocinador
                    . ' | Monto: Bs ' . number_format($this->monto, 2, ',', '.')
                    . ' | Fecha: ' . $this->fecha,
            ],
        );
    }
}
