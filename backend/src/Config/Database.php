<?php

declare(strict_types=1);

namespace App\Config;

use PDO;

/**
 * Conexión PDO ligera a SQLite (fácil de migrar a PostgreSQL/MySQL si se requiere).
 */
final class Database
{
    private static ?PDO $instance = null;

    public static function getConnection(?string $customPath = null): PDO
    {
        if ($customPath !== null) {
            return self::createPdo($customPath);
        }

        if (self::$instance === null) {
            $dbPath = getenv('ESPOL_QUEST_DB') ?: dirname(__DIR__, 2) . '/database/espol_quest.sqlite';
            self::$instance = self::createPdo($dbPath);
        }

        return self::$instance;
    }

    public static function resetInstance(): void
    {
        self::$instance = null;
    }

    private static function createPdo(string $dbPath): PDO
    {
        $pdo = new PDO('sqlite:' . $dbPath);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        $pdo->exec('PRAGMA foreign_keys = ON;');

        return $pdo;
    }
}
