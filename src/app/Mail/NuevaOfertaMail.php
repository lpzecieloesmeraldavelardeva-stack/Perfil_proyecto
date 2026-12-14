<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NuevaOfertaMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly string $nombreDeportista,
        public readonly string $nombrePatrocinador,
        public readonly float $monto,
        public readonly ?string $condiciones,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Tienes una nueva oferta de apoyo | Apoyo Deportivo',
        );
    }

    public function content(): Content
    {
        $detalles = 'Monto ofrecido: Bs ' . number_format($this->monto, 2, ',', '.');
        if ($this->condiciones) {
            $detalles .= ' | Condiciones: ' . $this->condiciones;
        }

        return new Content(
            view: 'emails.nueva-oferta',
            text: 'emails.texto',
            with: [
                'titulo' => 'Recibiste una nueva oferta',
                'saludo' => 'Hola ' . $this->nombreDeportista . ',',
                'mensaje' => $this->nombrePatrocinador . ' te envió una oferta de apoyo.',
                'detalles' => $detalles,
            ],
        );
    }
}
