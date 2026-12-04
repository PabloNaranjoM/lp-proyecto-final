<?php

declare(strict_types=1);

namespace App\Models;

use App\Config\Database;
use PDO;

/**
 * Modelo de Perfil, Ranking, Recompensas y Mejoras (RF05 y RF06 — Responsable: Josué Pacheco).
 */
final class ProfileModel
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
