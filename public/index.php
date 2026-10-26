<?php
require __DIR__ . '/../config/db.php';
$db = conectar();

$totDep   = (int)$db->query("SELECT COUNT(*) FROM deportistas")->fetchColumn();
$totPat   = (int)$db->query("SELECT COUNT(*) FROM patrocinadores")->fetchColumn();
$totOfer  = (int)$db->query("SELECT COUNT(*) FROM ofertas_patrocinio")->fetchColumn();
$totSol   = (int)$db->query("SELECT COUNT(*) FROM solicitudes_apoyo WHERE estado='abierta'")->fetchColumn();
$totLogro = (int)$db->query("SELECT COUNT(*) FROM logros")->fetchColumn();

$disciplinas = $db->query("
  SELECT di.id, di.nombre, di.tipo, COUNT(dd.deportista_id) AS total
  FROM disciplinas di LEFT JOIN deportista_disciplina dd ON dd.disciplina_id = di.id
  GROUP BY di.id ORDER BY di.nombre")->fetchAll();

$destacados = $db->query("
  SELECT u.nombre, d.departamento, d.categoria,
         string_agg(di.nombre, ', ') AS disciplinas,
         (SELECT COUNT(*) FROM logros l WHERE l.deportista_id = u.id) AS logros
  FROM usuarios u
  JOIN deportistas d ON d.usuario_id = u.id
  LEFT JOIN deportista_disciplina dd ON dd.deportista_id = u.id
  LEFT JOIN disciplinas di ON di.id = dd.disciplina_id
  WHERE u.estado = 'activo'
  GROUP BY u.id, d.usuario_id
  ORDER BY u.id DESC LIMIT 6")->fetchAll();

$emojis = ['Atletismo' => '🏃', 'Natación' => '🏊', 'Fútbol' => '⚽', 'Ciclismo' => '🚴', 'Taekwondo' => '🥋'];
function iniciales($nombre) {
    $partes = preg_split('/\s+/', trim($nombre));
    $r = mb_strtoupper(mb_substr($partes[0], 0, 1));
    if (count($partes) > 1) $r .= mb_strtoupper(mb_substr($partes[1], 0, 1));
    return $r;
}
require __DIR__ . '/../includes/header.php';
?>
<header class="portada">
  <div class="fondo-palabra">BOLIVIA</div>
  <div class="contenido">
    <span class="etiqueta">🇧🇴 Plataforma de apoyo deportivo</span>
    <h1>Impulsa el<span>talento boliviano</span></h1>
    <p class="sub">Conectamos deportistas con patrocinadores para que ningún talento se quede sin apoyo.</p>
    <div class="acciones">
      <a href="/registro.php?rol=deportista" class="btn lima">Soy deportista</a>
      <a href="/registro.php?rol=patrocinador" class="btn borde">Soy patrocinador</a>
    </div>
    <div class="pildora">
      <div><b data-meta="<?= $totDep ?>">0</b><small>Deportistas</small></div>
      <div><b data-meta="<?= $totPat ?>">0</b><small>Patrocinadores</small></div>
      <div><b data-meta="<?= count($disciplinas) ?>">0</b><small>Disciplinas</small></div>
    </div>
  </div>
</header>

<section class="bloque oculto">
  <h2 class="titulo-grande">Elige tu disciplina</h2>
  <p class="intro">Cada deporte tiene su lugar. Descubre cuántos deportistas compiten en cada disciplina.</p>
  <p class="pista">← Arrastra las tarjetas →</p>
</section>
<div class="carrusel">
  <?php foreach ($disciplinas as $d): ?>
    <div class="disc">
      <span class="emoji"><?= $emojis[$d['nombre']] ?? '🏅' ?></span>
      <?php if ($d['tipo']): ?><span class="tipo"><?= htmlspecialchars($d['tipo']) ?></span><?php endif; ?>
      <h3><?= htmlspecialchars($d['nombre']) ?></h3>
      <small><?= (int)$d['total'] ?> deportista<?= $d['total'] == 1 ? '' : 's' ?></small>
    </div>
  <?php endforeach; ?>
</div>

<section class="bloque oculto">
  <h2 class="titulo-grande">¿Cómo funciona?</h2>
  <div class="pasos">
    <div class="paso"><div class="n">01</div><h3>Crea tu perfil</h3><p>El deportista cuenta su historia, sus logros y sus objetivos.</p></div>
    <div class="paso"><div class="n">02</div><h3>Publica lo que necesitas</h3><p>Equipamiento, viajes, entrenamiento: pide el apoyo que te falta.</p></div>
    <div class="paso"><div class="n">03</div><h3>Recibe ofertas</h3><p>Los patrocinadores te encuentran y te envían su propuesta.</p></div>
  </div>
</section>

<section class="escenario oculto">
  <div class="texto">
    <h2>El deporte boliviano necesita aliados</h2>
    <p>Mira cómo crece nuestra comunidad día a día.</p>
    <a href="/registro.php" class="btn lima">Unirme ahora</a>
  </div>
  <div class="stats">
    <div><b data-meta="<?= $totLogro ?>">0</b>Logros registrados</div>
    <div><b data-meta="<?= $totSol ?>">0</b>Solicitudes abiertas</div>
    <div><b data-meta="<?= $totOfer ?>">0</b>Ofertas enviadas</div>
  </div>
</section>

<?php if ($destacados): ?>
<section class="bloque oculto">
  <h2 class="titulo-grande">Deportistas destacados</h2>
  <p class="intro">Los últimos talentos que se unieron a la plataforma.</p>
  <div class="atletas">
    <?php foreach ($destacados as $a): ?>
      <div class="atleta">
        <div class="foto"><?= htmlspecialchars(iniciales($a['nombre'])) ?>
          <?php if ($a['categoria']): ?><span class="etq"><?= htmlspecialchars($a['categoria']) ?></span><?php endif; ?>
        </div>
        <div class="info">
          <h3><?= htmlspecialchars($a['nombre']) ?></h3>
          <p><?= htmlspecialchars($a['disciplinas'] ?? '') ?> · <?= htmlspecialchars($a['departamento'] ?? '') ?></p>
          <p>🏆 <?= (int)$a['logros'] ?> logro<?= $a['logros'] == 1 ? '' : 's' ?></p>
        </div>
      </div>
    <?php endforeach; ?>
  </div>
</section>
<?php endif; ?>

<?php require __DIR__ . '/../includes/footer.php'; ?>
