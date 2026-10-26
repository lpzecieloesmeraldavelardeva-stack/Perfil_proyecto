<?php
require __DIR__ . '/../config/db.php';
if (session_status() === PHP_SESSION_NONE) session_start();
$db = conectar();
$disciplinas = $db->query("SELECT id, nombre FROM disciplinas ORDER BY nombre")->fetchAll();
$departamentos = ['La Paz','Cochabamba','Santa Cruz','Oruro','Potosí','Chuquisaca','Tarija','Beni','Pando'];
$categorias = ['Infantil','Juvenil','Adulto','Máster'];
$error = '';
$rol = $_POST['rol'] ?? $_GET['rol'] ?? 'deportista';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $nombre = trim($_POST['nombre'] ?? '');
    $correo = strtolower(trim($_POST['correo'] ?? ''));
    $clave  = $_POST['contrasena'] ?? '';

    if ($nombre === '' || !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
        $error = 'Escribe tu nombre y un correo válido.';
    } elseif (strlen($clave) < 6) {
        $error = 'La contraseña debe tener al menos 6 caracteres.';
    } elseif (!in_array($rol, ['deportista','patrocinador'], true)) {
        $error = 'Rol no válido.';
    } elseif ($rol === 'patrocinador' && trim($_POST['empresa'] ?? '') === '') {
        $error = 'Escribe el nombre de tu empresa.';
    } elseif ($rol === 'deportista' && empty($_POST['disciplina_id'])) {
        $error = 'Elige tu disciplina.';
    } else {
        try {
            $db->beginTransaction();
            $st = $db->prepare("INSERT INTO usuarios (nombre, correo, contrasena, rol) VALUES (?,?,?,?) RETURNING id");
            $st->execute([$nombre, $correo, password_hash($clave, PASSWORD_DEFAULT), $rol]);
            $id = $st->fetchColumn();

            if ($rol === 'deportista') {
                $db->prepare("INSERT INTO deportistas (usuario_id, categoria, departamento) VALUES (?,?,?)")
                   ->execute([$id, $_POST['categoria'] ?? null, $_POST['departamento'] ?? null]);
                $db->prepare("INSERT INTO perfiles_deportivos (deportista_id) VALUES (?)")->execute([$id]);
                $db->prepare("INSERT INTO deportista_disciplina (deportista_id, disciplina_id) VALUES (?,?)")
                   ->execute([$id, (int)$_POST['disciplina_id']]);
            } else {
                $db->prepare("INSERT INTO patrocinadores (usuario_id, empresa, actividad) VALUES (?,?,?)")
                   ->execute([$id, trim($_POST['empresa']), trim($_POST['actividad'] ?? '')]);
            }
            $db->commit();

            session_regenerate_id(true);
            $_SESSION['usuario'] = ['id' => $id, 'nombre' => $nombre, 'rol' => $rol];
            header('Location: /panel.php');
            exit;
        } catch (PDOException $e) {
            if ($db->inTransaction()) $db->rollBack();
            $error = ($e->getCode() === '23505') ? 'Ese correo ya está registrado.' : 'No se pudo registrar. Intenta de nuevo.';
        }
    }
}
require __DIR__ . '/../includes/header.php';
?>
<div class="caja">
  <h2>Crea tu cuenta ✨</h2>
  <?php if ($error): ?><div class="error"><?= h($error) ?></div><?php endif; ?>
  <form method="post">
    <div class="roles">
      <label><input type="radio" name="rol" value="deportista" <?= $rol === 'deportista' ? 'checked' : '' ?>>🏃 Deportista</label>
      <label><input type="radio" name="rol" value="patrocinador" <?= $rol === 'patrocinador' ? 'checked' : '' ?>>🤝 Patrocinador</label>
    </div>

    <label>Nombre completo</label>
    <input type="text" name="nombre" value="<?= h($_POST['nombre'] ?? '') ?>" required>
    <label>Correo</label>
    <input type="email" name="correo" value="<?= h($_POST['correo'] ?? '') ?>" required>
    <label>Contraseña</label>
    <input type="password" name="contrasena" minlength="6" required>

    <div class="campos" data-rol="deportista">
      <label>Disciplina</label>
      <select name="disciplina_id">
        <option value="">Elige una...</option>
        <?php foreach ($disciplinas as $d): ?>
          <option value="<?= $d['id'] ?>" <?= ($_POST['disciplina_id'] ?? '') == $d['id'] ? 'selected' : '' ?>><?= h($d['nombre']) ?></option>
        <?php endforeach; ?>
      </select>
      <label>Departamento</label>
      <select name="departamento">
        <?php foreach ($departamentos as $dep): ?><option><?= h($dep) ?></option><?php endforeach; ?>
      </select>
      <label>Categoría</label>
      <select name="categoria">
        <?php foreach ($categorias as $c): ?><option><?= h($c) ?></option><?php endforeach; ?>
      </select>
    </div>

    <div class="campos" data-rol="patrocinador">
      <label>Empresa</label>
      <input type="text" name="empresa" value="<?= h($_POST['empresa'] ?? '') ?>">
      <label>Actividad de la empresa</label>
      <input type="text" name="actividad" value="<?= h($_POST['actividad'] ?? '') ?>">
    </div>

    <button class="btn" type="submit">Crear cuenta</button>
  </form>
  <p class="aviso">¿Ya tienes cuenta? <a href="/login.php">Ingresa aquí</a></p>
</div>
<?php require __DIR__ . '/../includes/footer.php'; ?>
