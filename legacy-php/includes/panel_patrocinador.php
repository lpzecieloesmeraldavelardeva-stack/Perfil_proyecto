<?php
// Variables que llegan desde panel.php: $db, $uid, $rol

$st = $db->prepare("SELECT empresa FROM patrocinadores WHERE usuario_id = ?");
$st->execute([$uid]);
$empresa = $st->fetchColumn() ?: 'Un patrocinador';

/* ---------- Acciones ---------- */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $accion = $_POST['accion'] ?? '';
    if ($accion === 'oferta_nueva') {
        $dep   = (int)($_POST['deportista_id'] ?? 0);
        $monto = (float)str_replace(',', '.', $_POST['monto'] ?? '0');
        $st = $db->prepare("SELECT 1 FROM deportistas d JOIN usuarios u ON u.id = d.usuario_id WHERE d.usuario_id = ? AND u.estado = 'activo'");
        $st->execute([$dep]);
        if ($st->fetchColumn() && $monto > 0 && $monto < 9999999999) {
            $db->beginTransaction();
            $st = $db->prepare("INSERT INTO ofertas_patrocinio (patrocinador_id, deportista_id, monto, condiciones) VALUES (?,?,?,?) RETURNING id");
            $st->execute([$uid, $dep, $monto, trim($_POST['condiciones'] ?? '')]);
            $ofertaId = $st->fetchColumn();
            $db->prepare("INSERT INTO notificaciones (usuario_id, oferta_id, mensaje) VALUES (?,?,?)")
               ->execute([$dep, $ofertaId, $empresa . ' te envió una oferta de Bs ' . number_format($monto, 2)]);
            $db->commit();
        }
    } elseif ($accion === 'oferta_retirar') {
        $db->prepare("DELETE FROM ofertas_patrocinio WHERE id = ? AND patrocinador_id = ? AND estado = 'pendiente'")
           ->execute([(int)($_POST['id'] ?? 0), $uid]);
    }
    header('Location: /panel.php#ofertas');
    exit;
}

require __DIR__ . '/header.php';

/* ---------- Datos ---------- */
$deportistas = $db->query("
  SELECT u.id, u.nombre, d.departamento, d.categoria, d.trayectoria, p.biografia, p.objetivos,
         COALESCE(string_agg(DISTINCT di.nombre, '|'), '') AS disciplinas
  FROM usuarios u
  JOIN deportistas d ON d.usuario_id = u.id
  LEFT JOIN perfiles_deportivos p ON p.deportista_id = u.id
  LEFT JOIN deportista_disciplina dd ON dd.deportista_id = u.id
  LEFT JOIN disciplinas di ON di.id = dd.disciplina_id
  WHERE u.estado = 'activo'
  GROUP BY u.id, d.usuario_id, p.id
  ORDER BY u.id DESC")->fetchAll();

$logrosPor = [];
foreach ($db->query("SELECT deportista_id, competencia, medalla, anio FROM logros ORDER BY anio DESC NULLS LAST")->fetchAll() as $l) {
    $logrosPor[$l['deportista_id']][] = $l;
}
$solPor = [];
foreach ($db->query("SELECT deportista_id, tipo_apoyo, descripcion FROM solicitudes_apoyo WHERE estado = 'abierta' ORDER BY id DESC")->fetchAll() as $s) {
    $solPor[$s['deportista_id']][] = $s;
}

$disciplinas   = $db->query("SELECT nombre FROM disciplinas ORDER BY nombre")->fetchAll(PDO::FETCH_COLUMN);
$departamentos = ['La Paz','Cochabamba','Santa Cruz','Oruro','Potosí','Chuquisaca','Tarija','Beni','Pando'];
$iconos = ['Oro' => '🥇', 'Plata' => '🥈', 'Bronce' => '🥉'];

$st = $db->prepare("SELECT o.*, u.nombre AS deportista FROM ofertas_patrocinio o JOIN usuarios u ON u.id = o.deportista_id
                    WHERE o.patrocinador_id = ? ORDER BY o.id DESC");
$st->execute([$uid]);
$ofertas = $st->fetchAll();
$aceptadas = array_filter($ofertas, fn($o) => $o['estado'] === 'aceptada');
$montoAceptado = (int)array_sum(array_column($aceptadas, 'monto'));

function ini($n) {
    $p = preg_split('/\s+/', trim($n));
    $r = mb_strtoupper(mb_substr($p[0], 0, 1));
    if (count($p) > 1) $r .= mb_strtoupper(mb_substr($p[1], 0, 1));
    return $r;
}
?>
<div class="panel">
  <h1>¡Hola, <?= h($empresa) ?>! 🤝</h1>
  <p>Encuentra talentos y ofréceles tu apoyo.</p>

  <div class="resumen">
    <div class="tarjeta"><div class="icono">🏃</div><div class="numero" data-meta="<?= count($deportistas) ?>">0</div><p>Deportistas</p></div>
    <div class="tarjeta"><div class="icono">💌</div><div class="numero" data-meta="<?= count($ofertas) ?>">0</div><p>Ofertas enviadas</p></div>
    <div class="tarjeta"><div class="icono">✅</div><div class="numero" data-meta="<?= count($aceptadas) ?>">0</div><p>Aceptadas</p></div>
    <div class="tarjeta"><div class="icono">💰</div><div class="numero" data-meta="<?= $montoAceptado ?>">0</div><p>Bs comprometidos</p></div>
  </div>

  <div class="tabs">
    <button class="tab-btn activo" data-tab="deportistas">🔎 Descubrir deportistas</button>
    <button class="tab-btn" data-tab="ofertas">💌 Mis ofertas</button>
  </div>

  <!-- DEPORTISTAS -->
  <div class="tab-panel activo" id="tab-deportistas">
    <div class="filtros">
      <div><label>Buscar</label><input type="text" id="buscar" placeholder="Nombre, ciudad o deporte..."></div>
      <div><label>Disciplina</label>
        <select id="f-disc"><option value="">Todas</option>
          <?php foreach ($disciplinas as $d): ?><option value="<?= h(mb_strtolower($d)) ?>"><?= h($d) ?></option><?php endforeach; ?>
        </select></div>
      <div><label>Departamento</label>
        <select id="f-dep"><option value="">Todos</option>
          <?php foreach ($departamentos as $d): ?><option value="<?= h(mb_strtolower($d)) ?>"><?= h($d) ?></option><?php endforeach; ?>
        </select></div>
    </div>
    <label class="check"><input type="checkbox" id="f-sol"> Solo con solicitudes de apoyo abiertas</label>
    <p class="conteo"><span id="conteo"><?= count($deportistas) ?></span> deportista(s) encontrados</p>

    <div class="atletas">
      <?php foreach ($deportistas as $a):
        $discs = $a['disciplinas'] !== '' ? explode('|', $a['disciplinas']) : [];
        $logros = $logrosPor[$a['id']] ?? [];
        $sols = $solPor[$a['id']] ?? [];
      ?>
      <div class="atleta"
           data-texto="<?= h(mb_strtolower($a['nombre'] . ' ' . $a['departamento'] . ' ' . implode(' ', $discs))) ?>"
           data-disc="<?= h(mb_strtolower('|' . implode('|', $discs) . '|')) ?>"
           data-dep="<?= h(mb_strtolower((string)$a['departamento'])) ?>"
           data-sol="<?= $sols ? '1' : '0' ?>">
        <div class="foto"><?= h(ini($a['nombre'])) ?>
          <?php if ($a['categoria']): ?><span class="etq"><?= h($a['categoria']) ?></span><?php endif; ?>
        </div>
        <div class="info">
          <h3><?= h($a['nombre']) ?></h3>
          <p><?= h(implode(', ', $discs)) ?> · <?= h($a['departamento']) ?></p>
          <p>🏆 <?= count($logros) ?> logro(s) · 📣 <?= count($sols) ?> solicitud(es)</p>
          <details>
            <summary>Ver perfil</summary>
            <p><strong>Biografía:</strong> <?= h($a['biografia'] ?: 'Sin completar') ?></p>
            <p><strong>Objetivos:</strong> <?= h($a['objetivos'] ?: 'Sin completar') ?></p>
            <?php if ($logros): ?><p><strong>Logros:</strong></p><ul>
              <?php foreach ($logros as $l): ?><li><?= $iconos[$l['medalla']] ?? '🏅' ?> <?= h($l['competencia']) ?> (<?= h($l['anio']) ?>)</li><?php endforeach; ?></ul><?php endif; ?>
            <?php if ($sols): ?><p><strong>Necesita:</strong></p><ul>
              <?php foreach ($sols as $s): ?><li><?= h($s['tipo_apoyo']) ?>: <?= h($s['descripcion']) ?></li><?php endforeach; ?></ul><?php endif; ?>
          </details>
          <button class="btn btn-ofrecer" type="button" data-id="<?= (int)$a['id'] ?>" data-nombre="<?= h($a['nombre']) ?>">🤝 Ofrecer apoyo</button>
        </div>
      </div>
      <?php endforeach; ?>
    </div>
    <p class="vacio" id="sin-resultados" <?= $deportistas ? 'hidden' : '' ?>>No hay deportistas con esos filtros todavía 🔍</p>
  </div>

  <!-- OFERTAS -->
  <div class="tab-panel" id="tab-ofertas">
    <?php if (!$ofertas): ?><p class="vacio">Aún no has enviado ofertas. ¡Busca un talento y apóyalo! 🌟</p><?php endif; ?>
    <?php foreach ($ofertas as $o): ?>
      <div class="item">
        <div><strong><?= h($o['deportista']) ?></strong> · Bs <?= number_format((float)$o['monto'], 2) ?>
          <span class="insignia <?= h($o['estado']) ?>"><?= h($o['estado']) ?></span>
          <br><small><?= h($o['condiciones']) ?></small></div>
        <?php if ($o['estado'] === 'pendiente'): ?>
        <form method="post" onsubmit="return confirm('¿Retirar esta oferta?')">
          <input type="hidden" name="accion" value="oferta_retirar">
          <input type="hidden" name="id" value="<?= (int)$o['id'] ?>">
          <button class="btn btn-chico" type="submit">Retirar</button>
        </form>
        <?php endif; ?>
      </div>
    <?php endforeach; ?>
  </div>
</div>

<!-- Ventana para enviar la oferta -->
<dialog id="dlg-oferta">
  <form method="post">
    <h3>Ofrecer apoyo a <span id="dlg-nombre"></span></h3>
    <input type="hidden" name="accion" value="oferta_nueva">
    <input type="hidden" name="deportista_id" id="dlg-id">
    <label>Monto (Bs)</label>
    <input type="number" name="monto" min="1" step="0.01" required>
    <label>Condiciones</label>
    <textarea name="condiciones" rows="3" placeholder="Ej: apoyo mensual por 6 meses, logo en la camiseta..."></textarea>
    <div class="fila">
      <button type="button" class="btn claro" id="dlg-cerrar" style="border:2px solid var(--indigo-100)">Cancelar</button>
      <button class="btn" type="submit">Enviar oferta</button>
    </div>
  </form>
</dialog>
<?php require __DIR__ . '/footer.php'; ?>
