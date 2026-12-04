<?php

declare(strict_types=1);

/**
 * Inicializa (o reinicia con --fresh) la base de datos SQLite de ESPOL Quest.
 * Uso:
 *   php database/init.php
 *   php database/init.php --fresh
 */

$dbPath = __DIR__ . '/espol_quest.sqlite';
$fresh = in_array('--fresh', $argv ?? [], true);

if ($fresh && file_exists($dbPath)) {
    unlink($dbPath);
    echo "Base de datos anterior eliminada.\n";
}

$pdo = new PDO('sqlite:' . $dbPath);
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$pdo->exec('PRAGMA foreign_keys = ON;');

$schema = file_get_contents(__DIR__ . '/schema.sql');
$seed = file_get_contents(__DIR__ . '/seed.sql');

if ($schema === false || $seed === false) {
    fwrite(STDERR, "Error: No se pudieron leer schema.sql o seed.sql.\n");
    exit(1);
}

$pdo->exec($schema);
$pdo->exec($seed);

$zonesCount = (int) $pdo->query('SELECT COUNT(*) FROM zones')->fetchColumn();
$challengesCount = (int) $pdo->query('SELECT COUNT(*) FROM challenges')->fetchColumn();
$upgradesCount = (int) $pdo->query('SELECT COUNT(*) FROM upgrades')->fetchColumn();
$playersCount = (int) $pdo->query('SELECT COUNT(*) FROM players')->fetchColumn();

echo "Base de datos lista en: {$dbPath}\n";
echo "  - Zonas: {$zonesCount}\n";
echo "  - Retos: {$challengesCount}\n";
echo "  - Mejoras: {$upgradesCount}\n";
echo "  - Jugadores seed: {$playersCount}\n";
