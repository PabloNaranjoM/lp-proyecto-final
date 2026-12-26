<?php

declare(strict_types=1);

namespace App\Models;

use App\Config\Database;
use PDO;
use RuntimeException;
use Throwable;

/**
 * Modelo de Perfil, Ranking, Recompensas y Mejoras Pasivas (RF05 y RF06 — Responsable: Josué Pacheco).
 */
final class ProfileModel
{
    public const MAX_EQUIPPED_UPGRADES = 2;

    private PDO $db;
    private PlayerModel $playerModel;

    public function __construct(?PDO $db = null)
    {
        $this->db = $db ?? Database::getConnection();
        $this->playerModel = new PlayerModel($this->db);
    }

    /**
     * RF05 (Lectura): Consulta perfil por alias, nivel, XP, precisión, atributos derivados,
     * estado de facultades, catálogo de mejoras y tabla de clasificación general.
     *
     * @return array<string, mixed>
     */
    public function getProfileAndRanking(string $alias): array
    {
        $player = $this->requirePlayer($alias);
        $playerId = (int) $player['id'];
        $xp = (int) $player['xp'];
        $coins = (int) $player['coins'];
        $answered = (int) $player['answered_count'];
        $correct = (int) $player['correct_count'];

        $levelData = $this->playerModel->computeLevelData($xp);
        $derivedStats = $this->playerModel->computeDerivedStats($playerId);
        $accuracy = $answered > 0 ? (int) round(($correct / $answered) * 100) : 0;

        // Estado de las 3 facultades del campus (excluyendo el Hub 'lago')
        $stmtZones = $this->db->prepare("
            SELECT z.id, z.name, z.short_name, z.topic, z.reward_xp, z.reward_coins,
                   COALESCE(pz.unlocked, 0) AS unlocked,
                   COALESCE(pz.completed, 0) AS completed,
                   COALESCE(pz.reward_claimed, 0) AS reward_claimed
            FROM zones z
            LEFT JOIN player_zones pz
                ON pz.zone_id = z.id AND pz.player_id = :player_id
            WHERE z.id != 'lago'
            ORDER BY z.order_index ASC
        ");
        $stmtZones->execute([':player_id' => $playerId]);

        $faculties = [];
        $completedCount = 0;
        foreach ($stmtZones->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $completed = ((int) $row['completed']) === 1;
            if ($completed) {
                $completedCount++;
            }

            $faculties[] = [
                'id' => (string) $row['id'],
                'name' => (string) $row['name'],
                'shortName' => (string) $row['short_name'],
                'topic' => (string) $row['topic'],
                'unlocked' => ((int) $row['unlocked']) === 1,
                'completed' => $completed,
                'rewardClaimed' => ((int) $row['reward_claimed']) === 1,
                'rewardXp' => (int) $row['reward_xp'],
                'rewardCoins' => (int) $row['reward_coins'],
            ];
        }

        // Catálogo completo de mejoras y estado de posesión/equipamiento del jugador
        $stmtUpgrades = $this->db->prepare("
            SELECT u.id, u.name, u.description, u.cost, u.effect_json,
                   pu.equipped AS player_equipped,
                   CASE WHEN pu.upgrade_id IS NOT NULL THEN 1 ELSE 0 END AS owned
            FROM upgrades u
            LEFT JOIN player_upgrades pu
                ON pu.upgrade_id = u.id AND pu.player_id = :player_id
            ORDER BY u.cost ASC, u.id ASC
        ");
        $stmtUpgrades->execute([':player_id' => $playerId]);

        $upgrades = [];
        $equippedCount = 0;
        foreach ($stmtUpgrades->fetchAll(PDO::FETCH_ASSOC) as $u) {
            $owned = ((int) $u['owned']) === 1;
            $equipped = $owned ? (((int) $u['player_equipped']) === 1) : false;
            if ($equipped) {
                $equippedCount++;
            }
            $cost = (int) $u['cost'];
            $effect = json_decode((string) $u['effect_json'], true);

            $upgrades[] = [
                'id' => (string) $u['id'],
                'name' => (string) $u['name'],
                'description' => (string) $u['description'],
                'cost' => $cost,
                'effect' => is_array($effect) ? $effect : [],
                'owned' => $owned,
                'equipped' => $equipped,
                'affordable' => !$owned && ($coins >= $cost),
            ];
        }

        $ranking = $this->buildRanking((string) $player['alias']);

        return [
            'ok' => true,
            'profile' => [
                'id' => $playerId,
                'alias' => (string) $player['alias'],
                'rank' => $this->resolveRankTitle($completedCount),
                'level' => $levelData['level'],
                'currentLevelXp' => $levelData['currentLevelXp'],
                'nextLevelXp' => $levelData['nextLevelXp'],
                'xp' => $xp,
                'coins' => $coins,
                'accuracy' => $accuracy,
                'answeredCount' => $answered,
                'correctCount' => $correct,
                'battlesWon' => (int) $player['battles_won'],
                'facultiesCompleted' => $completedCount,
                'totalFaculties' => count($faculties),
                'equippedCount' => $equippedCount,
                'maxEquipped' => self::MAX_EQUIPPED_UPGRADES,
                'levelData' => $levelData,
                'derivedStats' => $derivedStats,
                'faculties' => $faculties,
            ],
            'upgrades' => $upgrades,
            'ranking' => $ranking,
        ];
    }

    /**
     * RF06 (Escritura - claim_faculty): Asigna XP y monedas por facultad superada
     * con control idempotente anti-duplicados mediante transacción SQLite.
     *
     * @return array<string, mixed>
     */
    public function claimFacultyReward(string $alias, string $zoneId): array
    {
        $player = $this->requirePlayer($alias);
        $zoneId = trim($zoneId);

        if ($zoneId === '') {
            throw new RuntimeException('El campo zoneId es obligatorio.', 400);
        }

        $playerId = (int) $player['id'];

        $stmt = $this->db->prepare("
            SELECT z.id, z.name, z.reward_xp, z.reward_coins,
                   COALESCE(pz.completed, 0) AS completed,
                   COALESCE(pz.reward_claimed, 0) AS reward_claimed
            FROM zones z
            LEFT JOIN player_zones pz
                ON pz.zone_id = z.id AND pz.player_id = :player_id
            WHERE z.id = :zone_id
        ");
        $stmt->execute([
            ':player_id' => $playerId,
            ':zone_id' => $zoneId,
        ]);
        $zone = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$zone) {
            throw new RuntimeException('La facultad especificada no existe.', 404);
        }

        if ($zoneId === 'lago') {
            throw new RuntimeException('El Hub central no otorga recompensas de facultad.', 400);
        }

        if (((int) $zone['completed']) !== 1) {
            throw new RuntimeException('Debes completar la facultad antes de reclamar su recompensa.', 400);
        }

        // Prevención de reclamo duplicado
        if (((int) $zone['reward_claimed']) === 1) {
            return [
                'ok' => true,
                'duplicated' => true,
                'message' => 'La recompensa de esta facultad ya fue reclamada.',
                'zoneId' => $zoneId,
                'xpGained' => 0,
                'coinsGained' => 0,
                'totalXp' => (int) $player['xp'],
                'coins' => (int) $player['coins'],
            ];
        }

        $xpGained = (int) $zone['reward_xp'];
        $coinsGained = (int) $zone['reward_coins'];

        $this->db->beginTransaction();
        try {
            $updZone = $this->db->prepare("
                UPDATE player_zones
                SET reward_claimed = 1
                WHERE player_id = :player_id AND zone_id = :zone_id AND reward_claimed = 0
            ");
            $updZone->execute([
                ':player_id' => $playerId,
                ':zone_id' => $zoneId,
            ]);

            if ($updZone->rowCount() === 0) {
                $this->db->rollBack();
                return [
                    'ok' => true,
                    'duplicated' => true,
                    'message' => 'La recompensa de esta facultad ya fue reclamada.',
                    'zoneId' => $zoneId,
                    'xpGained' => 0,
                    'coinsGained' => 0,
                ];
            }

            $updPlayer = $this->db->prepare("
                UPDATE players
                SET xp = xp + :xp,
                    coins = coins + :coins
                WHERE id = :player_id
            ");
            $updPlayer->execute([
                ':xp' => $xpGained,
                ':coins' => $coinsGained,
                ':player_id' => $playerId,
            ]);

            $this->db->commit();
        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }

        $updatedPlayer = $this->requirePlayer($alias);
        $newXp = (int) $updatedPlayer['xp'];

        return [
            'ok' => true,
            'duplicated' => false,
            'message' => 'Recompensa reclamada correctamente.',
            'zoneId' => $zoneId,
            'xpGained' => $xpGained,
            'coinsGained' => $coinsGained,
            'totalXp' => $newXp,
            'coins' => (int) $updatedPlayer['coins'],
            'levelData' => $this->playerModel->computeLevelData($newXp),
        ];
    }

    /**
     * RF06 (Escritura - buy_upgrade): Compra y equipa una habilidad pasiva descontando monedas.
     *
     * @return array<string, mixed>
     */
    public function buyUpgrade(string $alias, string $upgradeId): array
    {
        $player = $this->requirePlayer($alias);
        $upgradeId = trim($upgradeId);

        if ($upgradeId === '') {
            throw new RuntimeException('El campo upgradeId es obligatorio.', 400);
        }

        $playerId = (int) $player['id'];

        $stmtUpgrade = $this->db->prepare('SELECT * FROM upgrades WHERE id = :id');
        $stmtUpgrade->execute([':id' => $upgradeId]);
        $upgrade = $stmtUpgrade->fetch(PDO::FETCH_ASSOC);

        if (!$upgrade) {
            throw new RuntimeException('La mejora solicitada no existe.', 404);
        }

        $stmtOwned = $this->db->prepare('
            SELECT 1 FROM player_upgrades
            WHERE player_id = :player_id AND upgrade_id = :upgrade_id
        ');
        $stmtOwned->execute([
            ':player_id' => $playerId,
            ':upgrade_id' => $upgradeId,
        ]);

        if ($stmtOwned->fetchColumn() !== false) {
            throw new RuntimeException('Ya posees esta mejora.', 409);
        }

        $cost = (int) $upgrade['cost'];
        $currentCoins = (int) $player['coins'];

        if ($currentCoins < $cost) {
            throw new RuntimeException(
                sprintf('Monedas insuficientes. Necesitas %d monedas y tienes %d.', $cost, $currentCoins),
                400
            );
        }

        $stmtEquippedCount = $this->db->prepare('
            SELECT COUNT(*) FROM player_upgrades
            WHERE player_id = :player_id AND equipped = 1
        ');
        $stmtEquippedCount->execute([':player_id' => $playerId]);
        $autoEquip = ((int) $stmtEquippedCount->fetchColumn()) < self::MAX_EQUIPPED_UPGRADES;

        $this->db->beginTransaction();
        try {
            $updCoins = $this->db->prepare('
                UPDATE players
                SET coins = coins - :cost
                WHERE id = :player_id AND coins >= :cost
            ');
            $updCoins->execute([
                ':cost' => $cost,
                ':player_id' => $playerId,
            ]);

            if ($updCoins->rowCount() === 0) {
                throw new RuntimeException('Saldo insuficiente para completar la compra.', 400);
            }

            $insUpgrade = $this->db->prepare('
                INSERT INTO player_upgrades (player_id, upgrade_id, equipped)
                VALUES (:player_id, :upgrade_id, :equipped)
            ');
            $insUpgrade->execute([
                ':player_id' => $playerId,
                ':upgrade_id' => $upgradeId,
                ':equipped' => $autoEquip ? 1 : 0,
            ]);

            $this->db->commit();
        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }

        return [
            'ok' => true,
            'message' => $autoEquip
                ? sprintf('Mejora "%s" adquirida y equipada.', (string) $upgrade['name'])
                : sprintf(
                    'Mejora "%s" adquirida y guardada (máximo %d mejoras activas).',
                    (string) $upgrade['name'],
                    self::MAX_EQUIPPED_UPGRADES
                ),
            'upgrade' => [
                'id' => (string) $upgrade['id'],
                'name' => (string) $upgrade['name'],
                'cost' => $cost,
                'owned' => true,
                'equipped' => $autoEquip,
            ],
            'coins' => $currentCoins - $cost,
            'derivedStats' => $this->playerModel->computeDerivedStats($playerId),
        ];
    }

    /**
     * RF06 (Escritura - toggle_upgrade): Equipa o desequipa una mejora adquirida y recalcula atributos.
     *
     * @return array<string, mixed>
     */
    public function toggleUpgrade(string $alias, string $upgradeId, bool $equipped): array
    {
        $player = $this->requirePlayer($alias);
        $upgradeId = trim($upgradeId);

        if ($upgradeId === '') {
            throw new RuntimeException('El campo upgradeId es obligatorio.', 400);
        }

        $playerId = (int) $player['id'];

        $stmtOwned = $this->db->prepare('
            SELECT u.name
            FROM player_upgrades pu
            INNER JOIN upgrades u ON u.id = pu.upgrade_id
            WHERE pu.player_id = :player_id AND pu.upgrade_id = :upgrade_id
        ');
        $stmtOwned->execute([
            ':player_id' => $playerId,
            ':upgrade_id' => $upgradeId,
        ]);
        $ownedUpgrade = $stmtOwned->fetch(PDO::FETCH_ASSOC);

        if (!$ownedUpgrade) {
            throw new RuntimeException('No posees esta mejora para equiparla o desequiparla.', 404);
        }

        if ($equipped) {
            $stmtOtherEquipped = $this->db->prepare('
                SELECT COUNT(*) FROM player_upgrades
                WHERE player_id = :player_id
                  AND equipped = 1
                  AND upgrade_id != :upgrade_id
            ');
            $stmtOtherEquipped->execute([
                ':player_id' => $playerId,
                ':upgrade_id' => $upgradeId,
            ]);
            if ((int) $stmtOtherEquipped->fetchColumn() >= self::MAX_EQUIPPED_UPGRADES) {
                throw new RuntimeException(
                    sprintf(
                        'Solo puedes equipar hasta %d mejoras pasivas a la vez. Desequipa una primero.',
                        self::MAX_EQUIPPED_UPGRADES
                    ),
                    400
                );
            }
        }

        $upd = $this->db->prepare('
            UPDATE player_upgrades
            SET equipped = :equipped
            WHERE player_id = :player_id AND upgrade_id = :upgrade_id
        ');
        $upd->execute([
            ':equipped' => $equipped ? 1 : 0,
            ':player_id' => $playerId,
            ':upgrade_id' => $upgradeId,
        ]);

        return [
            'ok' => true,
            'message' => $equipped
                ? sprintf('Mejora "%s" equipada.', (string) $ownedUpgrade['name'])
                : sprintf('Mejora "%s" desequipada.', (string) $ownedUpgrade['name']),
            'upgradeId' => $upgradeId,
            'equipped' => $equipped,
            'derivedStats' => $this->playerModel->computeDerivedStats($playerId),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function requirePlayer(string $alias): array
    {
        $alias = trim($alias);
        if ($alias === '') {
            throw new RuntimeException('El parámetro alias es obligatorio.', 400);
        }

        $player = $this->playerModel->findByAlias($alias);
        if ($player === null) {
            throw new RuntimeException('Jugador no encontrado.', 404);
        }

        return $player;
    }

    private function resolveRankTitle(int $completedFaculties): string
    {
        return match (true) {
            $completedFaculties >= 3 => 'Maestro Python ESPOL',
            $completedFaculties === 2 => 'Ingeniero en Ruta',
            $completedFaculties === 1 => 'Aprendiz de Código',
            default => 'Novato Politécnico',
        };
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function buildRanking(string $currentAlias): array
    {
        $stmt = $this->db->query("
            SELECT p.id, p.alias, p.xp, p.answered_count, p.correct_count,
                   (SELECT COUNT(*)
                    FROM player_zones pz
                    WHERE pz.player_id = p.id
                      AND pz.zone_id != 'lago'
                      AND pz.completed = 1) AS faculties_completed
            FROM players p
        ");

        $entries = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $ans = (int) $row['answered_count'];
            $cor = (int) $row['correct_count'];
            $acc = $ans > 0 ? (int) round(($cor / $ans) * 100) : 0;
            $xp = (int) $row['xp'];
            $lvlData = $this->playerModel->computeLevelData($xp);

            $entries[] = [
                'alias' => (string) $row['alias'],
                'level' => $lvlData['level'],
                'xp' => $xp,
                'accuracy' => $acc,
                'facultiesCompleted' => (int) $row['faculties_completed'],
                'isCurrentPlayer' => strcasecmp((string) $row['alias'], $currentAlias) === 0,
            ];
        }

        usort($entries, static function (array $a, array $b): int {
            if ($b['xp'] !== $a['xp']) {
                return $b['xp'] <=> $a['xp'];
            }
            if ($b['facultiesCompleted'] !== $a['facultiesCompleted']) {
                return $b['facultiesCompleted'] <=> $a['facultiesCompleted'];
            }
            if ($b['accuracy'] !== $a['accuracy']) {
                return $b['accuracy'] <=> $a['accuracy'];
            }
            return strcmp($a['alias'], $b['alias']);
        });

        foreach ($entries as $idx => &$entry) {
            $entry['position'] = $idx + 1;
        }
        unset($entry);

        return $entries;
    }
}