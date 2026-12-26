<?php

declare(strict_types=1);

namespace App\Models;

use App\Config\Database;
use PDO;

/**
 * Modelo base compartido para gestión de jugadores por alias y cálculo de nivel/stats.
 */
final class PlayerModel
{
    private PDO $pdo;

    public function __construct(?PDO $pdo = null)
    {
        $this->pdo = $pdo ?? Database::getConnection();
    }

    /**
     * Busca un jugador por alias.
     *
     * @return array<string, mixed>|null
     */
    public function findByAlias(string $alias): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM players WHERE LOWER(alias) = LOWER(:alias) LIMIT 1');
        $stmt->execute([':alias' => trim($alias)]);
        $row = $stmt->fetch();

        return $row !== false ? $row : null;
    }

    /**
     * Busca un jugador por ID.
     *
     * @return array<string, mixed>|null
     */
    public function findById(int $playerId): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM players WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $playerId]);
        $row = $stmt->fetch();

        return $row !== false ? $row : null;
    }

    /**
     * Inicia sesión por alias o crea un jugador nuevo con sus zonas iniciales (lago y fcnm abiertas).
     *
     * @return array{player: array<string, mixed>, existed: bool}
     */
    public function loginOrCreate(string $rawAlias): array
    {
        $alias = mb_substr(trim($rawAlias), 0, 24);
        $existing = $this->findByAlias($alias);

        if ($existing !== null) {
            return [
                'player' => $this->formatPlayerSummary($existing),
                'existed' => true,
            ];
        }

        $this->pdo->beginTransaction();
        try {
            $insertPlayer = $this->pdo->prepare(
                'INSERT INTO players (alias, xp, coins, current_zone_id) VALUES (:alias, 0, 20, :zone)'
            );
            $insertPlayer->execute([
                ':alias' => $alias,
                ':zone' => 'lago',
            ]);
            $playerId = (int) $this->pdo->lastInsertId();

            // Desbloqueo inicial: El Lago (Hub) y FCNM (Facultad 1)
            $zones = $this->pdo->query('SELECT id FROM zones ORDER BY order_index ASC')->fetchAll();
            $insertZone = $this->pdo->prepare(
                'INSERT INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed)
                 VALUES (:player_id, :zone_id, :unlocked, 0, 0)'
            );

            foreach ($zones as $z) {
                $zoneId = (string) $z['id'];
                $unlocked = in_array($zoneId, ['lago', 'fcnm'], true) ? 1 : 0;
                $insertZone->execute([
                    ':player_id' => $playerId,
                    ':zone_id' => $zoneId,
                    ':unlocked' => $unlocked,
                ]);
            }

            $this->pdo->commit();
        } catch (\Throwable $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $e;
        }

        $created = $this->findById($playerId);

        return [
            'player' => $this->formatPlayerSummary($created ?? ['id' => $playerId, 'alias' => $alias]),
            'existed' => false,
        ];
    }

    /**
     * Calcula nivel y progreso de XP según la fórmula del proyecto.
     *
     * @return array{level: int, currentLevelXp: int, nextLevelXp: int}
     */
    public function computeLevelData(int $xp): array
    {
        $level = 1;
        $remaining = max(0, $xp);
        $needed = 100;

        while ($remaining >= $needed) {
            $remaining -= $needed;
            $level++;
            $needed = 100 + ($level - 1) * 40;
        }

        return [
            'level' => $level,
            'currentLevelXp' => $remaining,
            'nextLevelXp' => $needed,
        ];
    }

    /**
     * Calcula atributos derivados de combate aplicando las mejoras pasivas equipadas.
     *
     * @return array{maxHp: int, maxMp: int, baseDamage: int, critDamage: int, mpRegen: int}
     */
    public function computeDerivedStats(int $playerId): array
    {
        $stats = [
            'maxHp' => 100,
            'maxMp' => 50,
            'baseDamage' => 20,
            'critDamage' => 40,
            'mpRegen' => 10,
        ];

        $xpStmt = $this->pdo->prepare('SELECT xp FROM players WHERE id = :player_id LIMIT 1');
        $xpStmt->execute([':player_id' => $playerId]);
        $xpRow = $xpStmt->fetchColumn();
        $level = $this->computeLevelData($xpRow !== false ? (int) $xpRow : 0)['level'];
        $levelBonus = max(0, $level - 1);

        $stats['maxHp'] += $levelBonus * 5;
        $stats['baseDamage'] += $levelBonus;
        $stats['critDamage'] += $levelBonus;

        $stmt = $this->pdo->prepare(
            'SELECT u.effect_json
             FROM player_upgrades pu
             INNER JOIN upgrades u ON u.id = pu.upgrade_id
             WHERE pu.player_id = :player_id AND pu.equipped = 1'
        );
        $stmt->execute([':player_id' => $playerId]);

        foreach ($stmt->fetchAll() as $row) {
            $effect = json_decode((string) $row['effect_json'], true);
            if (!is_array($effect)) {
                continue;
            }
            if (isset($effect['maxHp'])) {
                $stats['maxHp'] += (int) $effect['maxHp'];
            }
            if (isset($effect['maxMp'])) {
                $stats['maxMp'] += (int) $effect['maxMp'];
            }
            if (isset($effect['bonusDamage'])) {
                $stats['baseDamage'] += (int) $effect['bonusDamage'];
                $stats['critDamage'] += (int) $effect['bonusDamage'];
            }
            if (isset($effect['bonusCrit'])) {
                $stats['critDamage'] += (int) $effect['bonusCrit'];
            }
            if (isset($effect['bonusMpRegen'])) {
                $stats['mpRegen'] += (int) $effect['bonusMpRegen'];
            }
        }

        return $stats;
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function formatPlayerSummary(array $row): array
    {
        $playerId = (int) $row['id'];
        $xp = (int) ($row['xp'] ?? 0);
        $levelData = $this->computeLevelData($xp);

        $stmt = $this->pdo->prepare(
            'SELECT pz.zone_id, pz.unlocked, pz.completed
             FROM player_zones pz
             INNER JOIN zones z ON z.id = pz.zone_id
             WHERE pz.player_id = :player_id
             ORDER BY z.order_index ASC'
        );
        $stmt->execute([':player_id' => $playerId]);

        $unlockedZones = [];
        $completedZones = [];
        foreach ($stmt->fetchAll() as $pz) {
            if ((int) $pz['unlocked'] === 1) {
                $unlockedZones[] = (string) $pz['zone_id'];
            }
            if ((int) $pz['completed'] === 1) {
                $completedZones[] = (string) $pz['zone_id'];
            }
        }

        return [
            'id' => $playerId,
            'alias' => (string) $row['alias'],
            'xp' => $xp,
            'coins' => (int) ($row['coins'] ?? 20),
            'level' => $levelData['level'],
            'currentLevelXp' => $levelData['currentLevelXp'],
            'nextLevelXp' => $levelData['nextLevelXp'],
            'currentZoneId' => (string) ($row['current_zone_id'] ?? 'lago'),
            'unlockedZones' => $unlockedZones,
            'completedZones' => $completedZones,
            'derivedStats' => $this->computeDerivedStats($playerId),
        ];
    }
}
