<?php
require __DIR__ . '/../config/db.php';
if (session_status() === PHP_SESSION_NONE) session_start();
$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $db = conectar();
    $st = $db->prepare("SELECT id, nombre, contrasena, rol, estado FROM usuarios WHERE correo = ?");
    $st->execute([strtolower(trim($_POST['correo'] ?? ''))]);
    $u = $st->fetch();
    if ($u && $u['estado'] === 'activo' && password_verify($_POST['contrasena'] ?? '', $u['contrasena'])) {
        session_regenerate_id(true);
        $_SESSION['usuario'] = ['id' => $u['id'], 'nombre' => $u['nombre'], 'rol' => $u['rol']];
        header('Location: /panel.php');
        exit;
    }
    $error = 'Correo o contraseña incorrectos.';
}
require __DIR__ . '/../includes/header.php';
?>
<div class="caja">
  <h2>Bienvenido de vuelta 👋</h2>
  <?php if ($error): ?><div class="error"><?= h($error) ?></div><?php endif; ?>
  <form method="post">
    <label>Correo</label>
    <input type="email" name="correo" required>
    <label>Contraseña</label>
    <input type="password" name="contrasena" required>
    <button class="btn" type="submit">Ingresar</button>
  </form>
  <p class="aviso">¿No tienes cuenta? <a href="/registro.php">Regístrate</a></p>
</div>
<?php require __DIR__ . '/../includes/footer.php'; ?>
