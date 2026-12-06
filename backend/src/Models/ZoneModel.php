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
             WHERE alias = :alias'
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
                'npcsTalked' => $npcsTalked
            ];
        }

        $npcsTalked[] = $npcId;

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

        return [
            'ok' => true,
            'duplicated' => false,
            'message' => 'Interacción registrada correctamente.',
            'npcsTalked' => $npcsTalked
        ];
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
