<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AgradecimientoAporteMail extends Mailable
{
    use Queueable, SerializesModels;

    public readonly string $fecha;

    public function __construct(
        public readonly string $nombrePatrocinador,
        public readonly string $nombreDeportista,
        public readonly float $monto,
        public readonly string $tipoAporte,
    ) {
        $this->fecha = now('America/La_Paz')->format('d/m/Y H:i');
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Gracias por apoyar a ' . $this->nombreDeportista . ' | Apoyo Deportivo',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.aporte-confirmado',
            text: 'emails.texto',
            with: [
                'titulo' => '¡Gracias por tu apoyo!',
                'saludo' => 'Hola ' . $this->nombrePatrocinador . ',',
                'mensaje' => 'Tu ' . $this->tipoAporte . ' se completó correctamente.',
                'detalles' => 'Deportista: ' . $this->nombreDeportista
                    . ' | Monto: Bs ' . number_format($this->monto, 2, ',', '.')
                    . ' | Fecha: ' . $this->fecha,
            ],
        );
    }
}
