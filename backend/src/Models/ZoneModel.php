<?php

declare(strict_types=1);

namespace App\Models;

use App\Config\Database;
use PDO;

/**
 * Modelo de Zonas y Exploración 2D (RF03 y RF04 — Responsable: Hivor Araujo).
 * Gestiona catálogo de zonas, matrices 12x8, NPCs/jefes, viaje rápido y desbloqueo secuencial.
 */
final class ZoneModel
{
    private PDO $pdo;

    public function __construct(?PDO $pdo = null)
    {
        $this->pdo = $pdo ?? Database::getConnection();
    }

    public function getConnection(): PDO
    {
        return $this->pdo;
    }
}
