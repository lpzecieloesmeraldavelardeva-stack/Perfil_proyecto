<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BienvenidaMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public readonly string $nombre)
    {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: '¡Te damos la bienvenida a Apoyo Deportivo!',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.bienvenida',
            text: 'emails.bienvenida-text',
            with: ['nombre' => $this->nombre],
        );
    }
}
