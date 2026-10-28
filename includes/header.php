<?php
if (session_status() === PHP_SESSION_NONE) session_start();
function h($t) { return htmlspecialchars((string)$t, ENT_QUOTES, 'UTF-8'); }
$usuario = $_SESSION['usuario'] ?? null;
?>
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Apoyo a Deportistas Bolivianos</title>
  <link rel="stylesheet" href="/css/estilos.css">
  <link rel="stylesheet" href="/css/portada.css">
</head>
<body>
<nav class="nav">
  <a href="/" class="logo">🏅 Apoyo Deportivo</a>
  <ul>
    <li><a href="/">Inicio</a></li>
    <?php if ($usuario): ?>
      <li class="campana">
        <button id="btn-campana" type="button" aria-label="Notificaciones">🔔<span id="badge" hidden>0</span></button>
        <div class="caja-notif" id="lista-notif" hidden>
          <div class="notif-cab"><span>Notificaciones</span><button type="button" id="leer-todas">Marcar todas como leídas</button></div>
          <div id="notif-items"></div>
        </div>
      </li>
      <li><a href="/panel.php">Mi panel</a></li>
      <li><a href="/logout.php" class="btn claro">Salir (<?= h($usuario['nombre']) ?>)</a></li>
    <?php else: ?>
      <li><a href="/login.php">Ingresar</a></li>
      <li><a href="/registro.php" class="btn claro">Registrarse</a></li>
    <?php endif; ?>
  </ul>
</nav>
