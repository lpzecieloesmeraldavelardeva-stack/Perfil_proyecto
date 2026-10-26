<?php
require __DIR__ . '/../config/db.php';
$db = conectar();
foreach ($db->query("SELECT nombre FROM disciplinas") as $fila) {
    echo $fila['nombre'] . "\n";
}
