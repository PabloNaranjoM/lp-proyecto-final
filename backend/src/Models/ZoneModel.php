<?php

declare(strict_types=1);

namespace App\Models;

use App\Config\Database;
use PDO;

/**
 * Modelo de zonas y exploración 2D.
 * RF03 y RF04 - Hivor Araujo.
 */
final class ZoneModel
{
    public const NPC_REWARD_COINS = 20;
    public const NPC_REWARD_XP = 10;

    private PDO $pdo;
    private PlayerModel $playerModel;

    public function __construct(?PDO $pdo = null)
    {
        $this->pdo = $pdo ?? Database::getConnection();
        $this->playerModel = new PlayerModel($this->pdo);
    }

    public function getConnection(): PDO
    {
        return $this->pdo;
    }

    // RF03: consultar todas las zonas de un jugador.
    public function listZones(string $alias): array
    {
        $player = $this->playerModel->findByAlias($alias);

        if ($player === null) {
            return [
                'ok' => false,
                'status' => 404,
                'error' => 'Jugador no encontrado.'
            ];
        }

        $stmt = $this->pdo->prepare(
            'SELECT z.*, pz.unlocked, pz.completed,
                    pz.npcs_talked_json
             FROM zones z
             LEFT JOIN player_zones pz
                 ON z.id = pz.zone_id
                 AND pz.player_id = :player_id
             ORDER BY z.order_index ASC'
        );

        $stmt->execute([
            ':player_id' => $player['id']
        ]);

        $zones = [];

        foreach ($stmt->fetchAll() as $row) {
            $zones[] = $this->formatZone($row);
        }

        return [
            'ok' => true,
            'currentZoneId' => $player['current_zone_id'],
            'zonas' => $zones
        ];
    }

    // RF03: consultar el detalle de una zona.
    public function getZoneDetail(
        string $alias,
        string $zoneId
    ): array {
        $result = $this->listZones($alias);

        if (!$result['ok']) {
            return $result;
        }

        foreach ($result['zonas'] as $zone) {
            if ($zone['id'] === $zoneId) {
                return [
                    'ok' => true,
                    'zona' => $zone
                ];
            }
        }

        return [
            'ok' => false,
            'status' => 404,
            'error' => 'Zona no encontrada.'
        ];
    }

    // RF04: viajar a una zona desbloqueada.
    public function travel(string $alias, string $zoneId): array
    {
        $result = $this->getZoneDetail($alias, $zoneId);

        if (!$result['ok']) {
            return $result;
        }

        if (!$result['zona']['unlocked']) {
            return [
                'ok' => false,
                'status' => 403,
                'error' => 'La zona se encuentra bloqueada.'
            ];
        }

        $stmt = $this->pdo->prepare(
            'UPDATE players
             SET current_zone_id = :zone_id
             WHERE LOWER(alias) = LOWER(:alias)'
        );

        $stmt->execute([
            ':zone_id' => $zoneId,
            ':alias' => $alias
        ]);

        return [
            'ok' => true,
            'message' => 'Viaje realizado correctamente.',
            'currentZoneId' => $zoneId
        ];
    }

    // RF04: registrar la interacción con un NPC.
    public function interactNpc(
        string $alias,
        string $zoneId,
        string $npcId
    ): array {
        $result = $this->getZoneDetail($alias, $zoneId);

        if (!$result['ok']) {
            return $result;
        }

        $zone = $result['zona'];
        $player = $this->playerModel->findByAlias($alias);

        if (!$zone['unlocked']) {
            return [
                'ok' => false,
                'status' => 403,
                'error' => 'La zona se encuentra bloqueada.'
            ];
        }

        if ($player['current_zone_id'] !== $zoneId) {
            return [
                'ok' => false,
                'status' => 403,
                'error' => 'El jugador no se encuentra en esta zona.'
            ];
        }

        $npcExists = false;

        foreach ($zone['entities'] as $entity) {
            if (
                $entity['id'] === $npcId &&
                $entity['type'] === 'npc'
            ) {
                $npcExists = true;
                break;
            }
        }

        if (!$npcExists) {
            return [
                'ok' => false,
                'status' => 404,
                'error' => 'NPC no encontrado en esta zona.'
            ];
        }

        $npcsTalked = $zone['npcsTalked'];

        if (in_array($npcId, $npcsTalked, true)) {
            return [
                'ok' => true,
                'duplicated' => true,
                'message' => 'La interacción ya fue registrada.',
                'npcsTalked' => $npcsTalked,
                'coinsGained' => 0,
                'xpGained' => 0
            ];
        }

        $npcsTalked[] = $npcId;

        $this->pdo->beginTransaction();

        try {
            $stmt = $this->pdo->prepare(
                'UPDATE player_zones
                 SET npcs_talked_json = :npcs
                 WHERE player_id = :player_id
                   AND zone_id = :zone_id'
            );

            $stmt->execute([
                ':npcs' => json_encode($npcsTalked),
                ':player_id' => $player['id'],
                ':zone_id' => $zoneId
            ]);

            $rewardStmt = $this->pdo->prepare(
                'UPDATE players
                 SET coins = coins + :coins,
                     xp = xp + :xp
                 WHERE id = :player_id'
            );

            $rewardStmt->execute([
                ':coins' => self::NPC_REWARD_COINS,
                ':xp' => self::NPC_REWARD_XP,
                ':player_id' => $player['id']
            ]);

            $this->pdo->commit();
        } catch (\Throwable $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }

            throw $e;
        }

        return [
            'ok' => true,
            'duplicated' => false,
            'message' => 'Interacción registrada correctamente.',
            'npcsTalked' => $npcsTalked,
            'coinsGained' => self::NPC_REWARD_COINS,
            'xpGained' => self::NPC_REWARD_XP
        ];
    }


    // RF04: completar una facultad y desbloquear la siguiente.
    public function completeZone(
        string $alias,
        string $zoneId
    ): array {
        $result = $this->getZoneDetail($alias, $zoneId);

        if (!$result['ok']) {
            return $result;
        }

        $zone = $result['zona'];
        $player = $this->playerModel->findByAlias($alias);

        if (!$zone['unlocked']) {
            return [
                'ok' => false,
                'status' => 403,
                'error' => 'La zona se encuentra bloqueada.'
            ];
        }

        if (!$zone['hasBoss']) {
            return [
                'ok' => false,
                'status' => 400,
                'error' => 'Esta zona no tiene un jefe.'
            ];
        }

        if ($zone['completed']) {
            return [
                'ok' => true,
                'duplicated' => true,
                'message' => 'La facultad ya fue completada.',
                'completedZoneId' => $zoneId,
                'newlyUnlocked' => null
            ];
        }

        // Verificar que el jugador haya ganado el combate.
        $stmt = $this->pdo->prepare(
            "SELECT COUNT(*) FROM battles
             WHERE player_id = :player_id
               AND zone_id = :zone_id
               AND status = 'victory'"
        );

        $stmt->execute([
            ':player_id' => $player['id'],
            ':zone_id' => $zoneId
        ]);

        if ((int) $stmt->fetchColumn() === 0) {
            return [
                'ok' => false,
                'status' => 409,
                'error' => 'Debes superar al jefe antes de completar la facultad.'
            ];
        }

        // Obtener la siguiente facultad.
        $stmt = $this->pdo->prepare(
            'SELECT next_zone_id FROM zones
             WHERE id = :zone_id'
        );

        $stmt->execute([
            ':zone_id' => $zoneId
        ]);

        $nextZone = $stmt->fetchColumn();

        $this->pdo->beginTransaction();

        try {
            // Marcar la facultad como completada.
            $stmt = $this->pdo->prepare(
                'UPDATE player_zones
                 SET completed = 1
                 WHERE player_id = :player_id
                   AND zone_id = :zone_id
                   AND unlocked = 1
                   AND completed = 0'
            );

            $stmt->execute([
                ':player_id' => $player['id'],
                ':zone_id' => $zoneId
            ]);

            // Evitar contabilizar dos veces la misma facultad.
            if ($stmt->rowCount() === 0) {
                $this->pdo->rollBack();

                return [
                    'ok' => true,
                    'duplicated' => true,
                    'message' => 'La facultad ya fue completada.',
                    'completedZoneId' => $zoneId,
                    'newlyUnlocked' => null
                ];
            }

            // Actualizar el contador de victorias.
            $stmt = $this->pdo->prepare(
                'UPDATE players
                 SET battles_won = battles_won + 1
                 WHERE id = :player_id'
            );

            $stmt->execute([
                ':player_id' => $player['id']
            ]);

            $newlyUnlocked = null;

            // Desbloquear la siguiente facultad si existe.
            if (is_string($nextZone) && $nextZone !== '') {
                $stmt = $this->pdo->prepare(
                    'UPDATE player_zones
                     SET unlocked = 1
                     WHERE player_id = :player_id
                       AND zone_id = :zone_id
                       AND unlocked = 0'
                );

                $stmt->execute([
                    ':player_id' => $player['id'],
                    ':zone_id' => $nextZone
                ]);

                if ($stmt->rowCount() > 0) {
                    $newlyUnlocked = $nextZone;
                }
            }

            $this->pdo->commit();

            return [
                'ok' => true,
                'duplicated' => false,
                'message' => 'Facultad completada correctamente.',
                'completedZoneId' => $zoneId,
                'newlyUnlocked' => $newlyUnlocked
            ];

        } catch (\Throwable $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }

            throw $e;
        }
    }

    // Convierte los datos de SQLite al formato de la API.
    private function formatZone(array $row): array
    {
        return [
            'id' => $row['id'],
            'name' => $row['name'],
            'shortName' => $row['short_name'],
            'theme' => $row['theme'],
            'topic' => $row['topic'],
            'description' => $row['description'],
            'objective' => $row['objective'],
            'unlocked' => (bool) $row['unlocked'],
            'completed' => (bool) $row['completed'],
            'hasBoss' => $row['boss_json'] !== null,
            'spawn' => json_decode(
                $row['spawn_json'], true
            ),
            'matrix' => json_decode(
                $row['matrix_json'], true
            ),
            'entities' => json_decode(
                $row['entities_json'], true
            ),
            'boss' => $row['boss_json'] !== null
                ? json_decode($row['boss_json'], true)
                : null,
            'npcsTalked' => json_decode(
                $row['npcs_talked_json'] ?? '[]', true
            )
        ];
    }
}
