<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('titulo') - Apoyo Deportivo</title>
</head>
<body style="margin:0;padding:0;background-color:#f2f5fa;font-family:Arial,Helvetica,sans-serif;color:#26364b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f2f5fa;padding:32px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;">
                    <tr>
                        <td style="padding:25px 34px;background-color:#172b4d;">
                            <table role="presentation" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td style="width:46px;height:46px;border-radius:12px;background-color:#f3c64e;text-align:center;vertical-align:middle;font-size:26px;line-height:46px;">
                                        &#127942;
                                    </td>
                                    <td style="padding-left:13px;color:#ffffff;font-size:20px;font-weight:bold;">
                                        Apoyo Deportivo
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:36px 34px;">
                            <h1 style="margin:0 0 20px;color:#172b4d;font-size:26px;line-height:1.3;">
                                @yield('titulo')
                            </h1>
                            <p style="margin:0 0 16px;color:#34445a;font-size:16px;line-height:1.6;">
                                @yield('saludo')
                            </p>
                            <p style="margin:0 0 18px;color:#526174;font-size:15px;line-height:1.7;">
                                @yield('mensaje')
                            </p>
                            <div style="padding:16px 18px;border-left:4px solid #f3c64e;background-color:#f7f9fc;color:#34445a;font-size:15px;line-height:1.7;">
                                @yield('detalles')
                            </div>
                            @yield('accion')
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:18px 34px;background-color:#f7f9fc;border-top:1px solid #e8edf4;color:#758196;font-size:12px;line-height:1.6;">
                            Apoyo Deportivo · Impulsando el talento deportivo.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
