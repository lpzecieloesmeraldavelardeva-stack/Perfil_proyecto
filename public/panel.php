<?php
session_start();
require __DIR__ . '/../config/db.php';
if (empty($_SESSION['usuario'])) { header('Location: /login.php'); exit; }
$db  = conectar();
$uid = (int)$_SESSION['usuario']['id'];
$rol = $_SESSION['usuario']['rol'];
if ($rol === 'patrocinador') { require __DIR__ . '/../includes/panel_patrocinador.php'; exit; }

/* ---------- Acciones del deportista ---------- */
if ($rol === 'deportista' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $accion = $_POST['accion'] ?? '';
    if ($accion === 'perfil') {
        $db->prepare("UPDATE deportistas SET categoria=?, departamento=?, trayectoria=? WHERE usuario_id=?")
           ->execute([$_POST['categoria'] ?? null, $_POST['departamento'] ?? null, trim($_POST['trayectoria'] ?? ''), $uid]);
        $db->prepare("UPDATE perfiles_deportivos SET biografia=?, objetivos=? WHERE deportista_id=?")
           ->execute([trim($_POST['biografia'] ?? ''), trim($_POST['objetivos'] ?? ''), $uid]);
    } elseif ($accion === 'logro_nuevo' && trim($_POST['competencia'] ?? '') !== '') {
        $db->prepare("INSERT INTO logros (deportista_id, competencia, medalla, anio) VALUES (?,?,?,?)")
           ->execute([$uid, trim($_POST['competencia']), $_POST['medalla'] ?? null, (int)($_POST['anio'] ?? 0) ?: null]);
    } elseif ($accion === 'logro_borrar') {
        $db->prepare("DELETE FROM logros WHERE id=? AND deportista_id=?")->execute([(int)$_POST['id'], $uid]);
    } elseif ($accion === 'solicitud_nueva' && trim($_POST['tipo_apoyo'] ?? '') !== '') {
        $db->prepare("INSERT INTO solicitudes_apoyo (deportista_id, tipo_apoyo, descripcion) VALUES (?,?,?)")
           ->execute([$uid, trim($_POST['tipo_apoyo']), trim($_POST['descripcion'] ?? '')]);
    } elseif ($accion === 'solicitud_cancelar') {
        $db->prepare("UPDATE solicitudes_apoyo SET estado='cancelada' WHERE id=? AND deportista_id=?")
           ->execute([(int)$_POST['id'], $uid]);
    } elseif ($accion === 'oferta_responder') {
        $nuevo = ($_POST['respuesta'] ?? '') === 'aceptar' ? 'aceptada' : 'rechazada';
        $st = $db->prepare("UPDATE ofertas_patrocinio SET estado=? WHERE id=? AND deportista_id=? AND estado='pendiente' RETURNING id, patrocinador_id, monto");
        $st->execute([$nuevo, (int)$_POST['id'], $uid]);
        if ($o = $st->fetch()) {
            $db->prepare("INSERT INTO notificaciones (usuario_id, oferta_id, mensaje) VALUES (?,?,?)")
               ->execute([$o['patrocinador_id'], $o['id'], $_SESSION['usuario']['nombre'] . ($nuevo === 'aceptada' ? ' aceptó' : ' rechazó') . ' tu oferta de Bs ' . number_format((float)$o['monto'], 2)]);
        }
    }
    header('Location: /panel.php#' . ($_POST['volver'] ?? 'perfil'));
    exit;
}

require __DIR__ . '/../includes/header.php';

if ($rol === 'deportista') {
    $st = $db->prepare("SELECT d.categoria, d.departamento, d.trayectoria, p.biografia, p.objetivos
                        FROM deportistas d LEFT JOIN perfiles_deportivos p ON p.deportista_id = d.usuario_id
                        WHERE d.usuario_id = ?");
    $st->execute([$uid]);
    $perfil = $st->fetch() ?: [];

    $st = $db->prepare("SELECT di.nombre FROM deportista_disciplina dd JOIN disciplinas di ON di.id = dd.disciplina_id WHERE dd.deportista_id = ?");
    $st->execute([$uid]);
    $misDisciplinas = $st->fetchAll(PDO::FETCH_COLUMN);

    $st = $db->prepare("SELECT * FROM logros WHERE deportista_id = ? ORDER BY anio DESC NULLS LAST, id DESC");
    $st->execute([$uid]);
    $logros = $st->fetchAll();

    $st = $db->prepare("SELECT * FROM solicitudes_apoyo WHERE deportista_id = ? ORDER BY id DESC");
    $st->execute([$uid]);
    $solicitudes = $st->fetchAll();

    $st = $db->prepare("SELECT o.*, p.empresa FROM ofertas_patrocinio o JOIN patrocinadores p ON p.usuario_id = o.patrocinador_id
                        WHERE o.deportista_id = ? ORDER BY o.id DESC");
    $st->execute([$uid]);
    $ofertas = $st->fetchAll();

    $iconos = ['Oro' => '🥇', 'Plata' => '🥈', 'Bronce' => '🥉'];
    $departamentos = ['La Paz','Cochabamba','Santa Cruz','Oruro','Potosí','Chuquisaca','Tarija','Beni','Pando'];
    $categorias = ['Infantil','Juvenil','Adulto','Máster'];
    $abiertas   = count(array_filter($solicitudes, fn($s) => $s['estado'] === 'abierta'));
    $pendientes = count(array_filter($ofertas, fn($o) => $o['estado'] === 'pendiente'));
?>
<div class="panel">
  <h1>¡Hola, <?= h($usuario['nombre']) ?>! 🏃</h1>
  <p><?= h(implode(' · ', $misDisciplinas)) ?></p>

  <div class="resumen">
    <div class="tarjeta"><div class="icono">🏆</div><div class="numero" data-meta="<?= count($logros) ?>">0</div><p>Logros</p></div>
    <div class="tarjeta"><div class="icono">📣</div><div class="numero" data-meta="<?= $abiertas ?>">0</div><p>Solicitudes abiertas</p></div>
    <div class="tarjeta"><div class="icono">💌</div><div class="numero" data-meta="<?= $pendientes ?>">0</div><p>Ofertas nuevas</p></div>
  </div>

  <div class="tabs">
    <button class="tab-btn activo" data-tab="perfil">👤 Mi perfil</button>
    <button class="tab-btn" data-tab="logros">🏅 Logros</button>
    <button class="tab-btn" data-tab="solicitudes">📣 Solicitudes</button>
    <button class="tab-btn" data-tab="ofertas">💌 Ofertas</button>
  </div>

  <!-- PERFIL -->
  <div class="tab-panel activo" id="tab-perfil">
    <form method="post">
      <input type="hidden" name="accion" value="perfil">
      <input type="hidden" name="volver" value="perfil">
      <label>Biografía</label>
      <textarea name="biografia" rows="4" placeholder="Cuéntanos tu historia deportiva..."><?= h($perfil['biografia'] ?? '') ?></textarea>
      <label>Objetivos</label>
      <textarea name="objetivos" rows="3" placeholder="¿Qué quieres lograr?"><?= h($perfil['objetivos'] ?? '') ?></textarea>
      <label>Trayectoria</label>
      <textarea name="trayectoria" rows="3"><?= h($perfil['trayectoria'] ?? '') ?></textarea>
      <label>Departamento</label>
      <select name="departamento">
        <?php foreach ($departamentos as $d): ?><option <?= ($perfil['departamento'] ?? '') === $d ? 'selected' : '' ?>><?= h($d) ?></option><?php endforeach; ?>
      </select>
      <label>Categoría</label>
      <select name="categoria">
        <?php foreach ($categorias as $c): ?><option <?= ($perfil['categoria'] ?? '') === $c ? 'selected' : '' ?>><?= h($c) ?></option><?php endforeach; ?>
      </select>
      <button class="btn" type="submit">Guardar perfil</button>
    </form>
  </div>

  <!-- LOGROS -->
  <div class="tab-panel" id="tab-logros">
    <?php if (!$logros): ?><p class="vacio">Aún no registras logros. ¡Agrega el primero! 🌟</p><?php endif; ?>
    <?php foreach ($logros as $l): ?>
      <div class="item">
        <div><span class="medalla"><?= $iconos[$l['medalla']] ?? '🏅' ?></span><strong><?= h($l['competencia']) ?></strong>
          <small> · <?= h($l['medalla']) ?> <?= h($l['anio']) ?></small></div>
        <form method="post" onsubmit="return confirm('¿Eliminar este logro?')">
          <input type="hidden" name="accion" value="logro_borrar"><input type="hidden" name="volver" value="logros">
          <input type="hidden" name="id" value="<?= (int)$l['id'] ?>">
          <button class="btn btn-chico" type="submit">Eliminar</button>
        </form>
      </div>
    <?php endforeach; ?>
    <form method="post" class="mini-form">
      <input type="hidden" name="accion" value="logro_nuevo"><input type="hidden" name="volver" value="logros">
      <label>Competencia</label><input type="text" name="competencia" required>
      <label>Medalla</label>
      <select name="medalla"><option>Oro</option><option>Plata</option><option>Bronce</option><option>Participación</option></select>
      <label>Año</label><input type="number" name="anio" min="1950" max="2100" value="<?= date('Y') ?>">
      <button class="btn" type="submit">Agregar logro</button>
    </form>
  </div>

  <!-- SOLICITUDES -->
  <div class="tab-panel" id="tab-solicitudes">
    <?php if (!$solicitudes): ?><p class="vacio">No has publicado solicitudes de apoyo.</p><?php endif; ?>
    <?php foreach ($solicitudes as $s): ?>
      <div class="item">
        <div><strong><?= h($s['tipo_apoyo']) ?></strong> <span class="insignia <?= h($s['estado']) ?>"><?= h($s['estado']) ?></span>
          <br><small><?= h($s['descripcion']) ?></small></div>
        <?php if ($s['estado'] === 'abierta'): ?>
        <form method="post">
          <input type="hidden" name="accion" value="solicitud_cancelar"><input type="hidden" name="volver" value="solicitudes">
          <input type="hidden" name="id" value="<?= (int)$s['id'] ?>">
          <button class="btn btn-chico" type="submit">Cancelar</button>
        </form>
        <?php endif; ?>
      </div>
    <?php endforeach; ?>
    <form method="post" class="mini-form">
      <input type="hidden" name="accion" value="solicitud_nueva"><input type="hidden" name="volver" value="solicitudes">
      <label>¿Qué tipo de apoyo necesitas?</label>
      <select name="tipo_apoyo"><option>Económico</option><option>Equipamiento</option><option>Entrenamiento</option><option>Viajes y competencias</option><option>Salud y nutrición</option></select>
      <label>Descripción</label><textarea name="descripcion" rows="3" placeholder="Explica para qué lo necesitas"></textarea>
      <button class="btn" type="submit">Publicar solicitud</button>
    </form>
  </div>

  <!-- OFERTAS -->
  <div class="tab-panel" id="tab-ofertas">
    <?php if (!$ofertas): ?><p class="vacio">Todavía no recibes ofertas. Completa tu perfil para llamar la atención 💪</p><?php endif; ?>
    <?php foreach ($ofertas as $o): ?>
      <div class="item">
        <div><strong><?= h($o['empresa']) ?></strong> ofrece <strong>Bs <?= number_format((float)$o['monto'], 2) ?></strong>
          <span class="insignia <?= h($o['estado']) ?>"><?= h($o['estado']) ?></span>
          <br><small><?= h($o['condiciones']) ?></small></div>
        <?php if ($o['estado'] === 'pendiente'): ?>
        <form method="post" style="display:flex;gap:.4rem">
          <input type="hidden" name="accion" value="oferta_responder"><input type="hidden" name="volver" value="ofertas">
          <input type="hidden" name="id" value="<?= (int)$o['id'] ?>">
          <button class="btn btn-chico" name="respuesta" value="aceptar">Aceptar</button>
          <button class="btn btn-chico" name="respuesta" value="rechazar">Rechazar</button>
        </form>
        <?php endif; ?>
      </div>
    <?php endforeach; ?>
  </div>
</div>

<?php } else { ?>
<div class="bienvenida">
  <div class="tarjeta">
    <h2>¡Hola, <?= h($usuario['nombre']) ?>! 🎉</h2>
    <p>Has ingresado como <strong><?= h($rol) ?></strong>.</p>
    <?php if ($rol === 'patrocinador'): ?><p>Aquí verás a los deportistas que puedes apoyar (siguiente paso).</p>
    <?php else: ?><p>Aquí gestionarás disciplinas y reportes.</p><?php endif; ?>
  </div>
</div>
<?php } ?>
<?php require __DIR__ . '/../includes/footer.php'; ?>
