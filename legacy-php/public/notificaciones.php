<?php
session_start();
require __DIR__ . '/../config/db.php';
header('Content-Type: application/json; charset=utf-8');

if (empty($_SESSION['usuario'])) {
    http_response_code(401);
    echo json_encode(['error' => 'no autorizado']);
    exit;
}
$db  = conectar();
$uid = (int)$_SESSION['usuario']['id'];

// Marcar como leídas (solo las propias)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = (int)($_POST['id'] ?? 0);
    if ($id > 0) {
        $db->prepare("UPDATE notificaciones SET leido = TRUE WHERE id = ? AND usuario_id = ?")->execute([$id, $uid]);
    } else {
        $db->prepare("UPDATE notificaciones SET leido = TRUE WHERE usuario_id = ?")->execute([$uid]);
    }
}

$st = $db->prepare("SELECT COUNT(*) FROM notificaciones WHERE usuario_id = ? AND leido = FALSE");
$st->execute([$uid]);
$noLeidas = (int)$st->fetchColumn();

$st = $db->prepare("SELECT id, mensaje, fecha, leido FROM notificaciones WHERE usuario_id = ? ORDER BY id DESC LIMIT 10");
$st->execute([$uid]);
$lista = array_map(fn($n) => [
    'id'      => (int)$n['id'],
    'mensaje' => $n['mensaje'],
    'fecha'   => (new DateTime($n['fecha']))->format('d/m H:i'),
    'leido'   => (bool)$n['leido'],
], $st->fetchAll());

echo json_encode(['no_leidas' => $noLeidas, 'lista' => $lista], JSON_UNESCAPED_UNICODE);
