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
