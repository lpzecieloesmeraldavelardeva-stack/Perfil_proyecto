<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class RestablecerContrasenaMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly string $nombre,
        public readonly string $urlRestablecimiento,
        public readonly int $minutosExpiracion,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Restablece tu contraseña | Apoyo Deportivo',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.restablecer-contrasena',
            text: 'emails.texto',
            with: [
                'titulo' => 'Restablece tu contraseña',
                'saludo' => 'Hola ' . $this->nombre . ',',
                'mensaje' => 'Recibimos una solicitud para cambiar la contraseña de tu cuenta.',
                'detalles' => 'Este enlace vence en ' . $this->minutosExpiracion . ' minutos.',
                'urlRestablecimiento' => $this->urlRestablecimiento,
            ],
        );
    }
}
