@extends('emails.layouts.marca')

@section('titulo')
{{ $titulo }}
@endsection

@section('saludo')
{{ $saludo }}
@endsection

@section('mensaje')
{{ $mensaje }}
@endsection

@section('detalles')
{{ $detalles }}
@endsection

@section('accion')
    <p style="margin:25px 0 0;">
        <a href="{{ $urlRestablecimiento }}" style="display:inline-block;padding:13px 22px;border-radius:8px;background-color:#172b4d;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;">
            Crear nueva contraseña
        </a>
    </p>
    <p style="margin:20px 0 0;color:#758196;font-size:13px;line-height:1.6;">
        Si no solicitaste este cambio, puedes ignorar este mensaje. Tu contraseña no cambiará.
    </p>
@endsection
