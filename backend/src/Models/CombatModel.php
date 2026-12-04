<?php

declare(strict_types=1);

namespace App\Models;

use App\Config\Database;
use PDO;

/**
 * Modelo de Combate (RF01 y RF02 — Responsable: Pablo Naranjo).
 * Gestiona jefes, banco de retos, sesiones de batalla en `battles` y registro en `combat_attempts`.
 */
final class CombatModel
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
