<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class OfertaAceptadaMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly string $nombrePatrocinador,
        public readonly string $nombreDeportista,
        public readonly float $monto,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Tu oferta fue aceptada | Apoyo Deportivo',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.oferta-aceptada',
            text: 'emails.texto',
            with: [
                'titulo' => '¡Tu oferta fue aceptada!',
                'saludo' => 'Hola ' . $this->nombrePatrocinador . ',',
                'mensaje' => $this->nombreDeportista . ' aceptó tu propuesta de apoyo.',
                'detalles' => 'Monto acordado: Bs ' . number_format($this->monto, 2, ',', '.')
                    . '. La confirmación del aporte se enviará cuando se complete el pago.',
            ],
        );
    }
}
