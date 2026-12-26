<?php

declare(strict_types=1);

namespace App\Models;

use App\Config\Database;
use PDO;

// Persistencia SQLite y coordinación de RF01 / RF02 (delega reglas a CombatEngine)
final class CombatModel
{
    private PDO $pdo;
    private PlayerModel $playerModel;
    private CombatEngine $engine;

    public function __construct(?PDO $pdo = null, ?CombatEngine $engine = null)
    {
        $this->pdo = $pdo ?? Database::getConnection();
        $this->playerModel = new PlayerModel($this->pdo);
        $this->engine = $engine ?? new CombatEngine();
    }

    public function startBattle(string $alias, string $zoneId): array
    {
        $player = $this->playerModel->findByAlias($alias);
        if ($player === null) {
            return ['ok' => false, 'status' => 404, 'error' => 'Jugador no encontrado. Inicia sesión primero en POST /api/jugadores/login.'];
        }

        $zone = $this->findZone($zoneId);
        if ($zone === null) {
            return ['ok' => false, 'status' => 404, 'error' => 'Zona no encontrada.'];
        }

        $boss = $this->decodeBoss($zone);
        if ($boss === null) {
            return ['ok' => false, 'status' => 400, 'error' => 'Esta zona no tiene un jefe para combatir.'];
        }

        if (!$this->isZoneUnlocked((int) $player['id'], $zoneId)) {
            return ['ok' => false, 'status' => 403, 'error' => 'Zona bloqueada. Debes superar la facultad anterior primero.'];
        }

        $closeStale = $this->pdo->prepare(
            "UPDATE battles
             SET status = 'defeat', updated_at = CURRENT_TIMESTAMP
             WHERE player_id = :player_id AND status = 'ongoing'"
        );
        $closeStale->execute([':player_id' => (int) $player['id']]);

        $stats = $this->playerModel->computeDerivedStats((int) $player['id']);
        $intent = $this->engine->computeNextBossIntent($boss, 1, false);

        $stmt = $this->pdo->prepare(
            'INSERT INTO battles (
                player_id, zone_id, status, turn_number,
                player_hp, player_max_hp, player_mp, player_max_mp,
                base_damage, crit_damage, mp_regen,
                shield_active, infinite_loop, debugger_ready, streak,
                boss_hp, boss_max_hp, boss_intent_json,
                pending_challenge_id, used_challenges_json
            ) VALUES (
                :player_id, :zone_id, :status, 1,
                :player_hp, :player_max_hp, :player_mp, :player_max_mp,
                :base_damage, :crit_damage, :mp_regen,
                0, 0, 0, 0,
                :boss_hp, :boss_max_hp, :boss_intent_json,
                NULL, :used_challenges_json
            )'
        );
        $stmt->execute([
            ':player_id' => (int) $player['id'],
            ':zone_id' => $zoneId,
            ':status' => 'ongoing',
            ':player_hp' => $stats['maxHp'],
            ':player_max_hp' => $stats['maxHp'],
            ':player_mp' => $stats['maxMp'],
            ':player_max_mp' => $stats['maxMp'],
            ':base_damage' => $stats['baseDamage'],
            ':crit_damage' => $stats['critDamage'],
            ':mp_regen' => $stats['mpRegen'],
            ':boss_hp' => (int) $boss['maxHp'],
            ':boss_max_hp' => (int) $boss['maxHp'],
            ':boss_intent_json' => json_encode($intent, JSON_UNESCAPED_UNICODE),
            ':used_challenges_json' => '[]',
        ]);

        $battle = $this->findBattle((int) $this->pdo->lastInsertId());

        return [
            'ok' => true,
            'status' => 201,
            'battle' => $this->engine->formatBattle($battle ?? [], $zone, $boss),
        ];
    }

    // RF01: consulta jefe, intención inicial y banco de retos sin exponer respuestas
    public function getBossAndChallengesByZone(string $zoneId): array
    {
        $zone = $this->findZone($zoneId);
        if ($zone === null) {
            return ['ok' => false, 'status' => 404, 'error' => 'Zona no encontrada.'];
        }

        $boss = $this->decodeBoss($zone);
        if ($boss === null) {
            return ['ok' => false, 'status' => 400, 'error' => 'Esta zona no tiene jefe ni retos de combate.'];
        }

        $stmt = $this->pdo->prepare(
            'SELECT id, type, prompt, payload_json FROM challenges WHERE zone_id = :zone_id ORDER BY id ASC'
        );
        $stmt->execute([':zone_id' => $zoneId]);

        $mcq = [];
        $bughunt = [];
        foreach ($stmt->fetchAll() as $row) {
            $payload = json_decode((string) $row['payload_json'], true);
            $items = is_array($payload) ? $payload : [];

            if ($row['type'] === 'mcq') {
                $mcq[] = ['id' => (string) $row['id'], 'question' => (string) $row['prompt'], 'options' => $items];
            } else {
                $bughunt[] = ['id' => (string) $row['id'], 'prompt' => (string) $row['prompt'], 'lines' => $items];
            }
        }

        return [
            'ok' => true,
            'status' => 200,
            'zone' => [
                'id' => (string) $zone['id'],
                'name' => (string) $zone['name'],
                'shortName' => (string) $zone['short_name'],
                'topic' => (string) $zone['topic'],
            ],
            'boss' => $boss,
            'initialIntent' => $this->engine->computeNextBossIntent($boss, 1, false),
            'challenges' => ['mcq' => $mcq, 'bughunt' => $bughunt],
        ];
    }

    // RF01: sortea el siguiente reto del combate activo evitando repetir
    public function drawChallengeForBattle(int $battleId, string $tipo): array
    {
        if (!in_array($tipo, ['mcq', 'bughunt'], true)) {
            return ['ok' => false, 'status' => 400, 'error' => 'Tipo de reto inválido. Usa "mcq" o "bughunt".'];
        }

        $context = $this->loadOngoingBattleContext($battleId);
        if (!$context['ok']) {
            return $context;
        }
        ['battle' => $battle, 'zone' => $zone, 'boss' => $boss] = $context;

        if ($battle['pending_challenge_id'] !== null) {
            return ['ok' => false, 'status' => 400, 'error' => 'Ya tienes un reto pendiente en este turno. Respóndelo antes de solicitar otro.'];
        }

        if ($tipo === 'bughunt' && (int) $battle['player_mp'] < CombatEngine::OVERLOAD_MP_COST) {
            return ['ok' => false, 'status' => 400, 'error' => 'MP insuficiente (necesitas 25 MP para Sobrecarga / Caza de Bugs).'];
        }

        $stmt = $this->pdo->prepare(
            'SELECT id, type, prompt, payload_json, correct_answer
             FROM challenges WHERE zone_id = :zone_id AND type = :type ORDER BY id ASC'
        );
        $stmt->execute([':zone_id' => (string) $battle['zone_id'], ':type' => $tipo]);
        $bank = $stmt->fetchAll();

        if ($bank === []) {
            return ['ok' => false, 'status' => 404, 'error' => 'No hay retos disponibles para esta facultad.'];
        }

        $usedIds = $this->decodeStringList((string) $battle['used_challenges_json']);
        $pool = array_values(array_filter(
            $bank,
            static fn (array $c): bool => !in_array((string) $c['id'], $usedIds, true)
        ));

        if ($pool === []) {
            $bankIds = array_map(static fn (array $c): string => (string) $c['id'], $bank);
            $usedIds = array_values(array_diff($usedIds, $bankIds));
            $pool = $bank;
        }

        $picked = $pool[array_rand($pool)];
        $usedIds[] = (string) $picked['id'];

        $eliminatedIndices = [];
        $debuggerReady = (int) $battle['debugger_ready'];
        $payload = json_decode((string) $picked['payload_json'], true);
        $items = is_array($payload) ? $payload : [];

        if ($tipo === 'mcq' && $debuggerReady === 1) {
            $debuggerReady = 0;
            $eliminatedIndices = $this->engine->pickWrongIndices((int) $picked['correct_answer'], count($items));
        }

        $update = $this->pdo->prepare(
            'UPDATE battles
             SET pending_challenge_id = :challenge_id,
                 used_challenges_json = :used_json,
                 debugger_ready = :debugger_ready,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = :id'
        );
        $update->execute([
            ':challenge_id' => (string) $picked['id'],
            ':used_json' => json_encode($usedIds, JSON_UNESCAPED_UNICODE),
            ':debugger_ready' => $debuggerReady,
            ':id' => $battleId,
        ]);

        $battle['pending_challenge_id'] = (string) $picked['id'];
        $battle['used_challenges_json'] = json_encode($usedIds, JSON_UNESCAPED_UNICODE);
        $battle['debugger_ready'] = $debuggerReady;

        $challengePayload = $tipo === 'mcq'
            ? ['id' => (string) $picked['id'], 'question' => (string) $picked['prompt'], 'options' => $items, 'eliminatedIndices' => $eliminatedIndices]
            : ['id' => (string) $picked['id'], 'prompt' => (string) $picked['prompt'], 'lines' => $items];

        return [
            'ok' => true,
            'status' => 200,
            'tipo' => $tipo,
            'boss' => $boss,
            'challenge' => $challengePayload,
            'battle' => $this->engine->formatBattle($battle, $zone, $boss),
        ];
    }

    // RF02: ejecuta la acción del turno y persiste el estado e intento en SQLite
    public function executeTurn(int $battleId, string $action, mixed $answer = null): array
    {
        $context = $this->loadOngoingBattleContext($battleId);
        if (!$context['ok']) {
            return $context;
        }
        ['battle' => $battle, 'zone' => $zone, 'boss' => $boss] = $context;

        return match ($action) {
            'debugger_mcq' => $this->runDebuggerMcq($battle, $zone, $boss),
            'debugger_skill' => $this->runDebuggerSkill($battle, $zone, $boss),
            'shield' => $this->runShield($battle, $zone, $boss),
            'answer_challenge' => $this->runAnswerChallenge($battle, $zone, $boss, $answer),
            default => [
                'ok' => false,
                'status' => 400,
                'error' => 'Acción de turno no soportada. Usa: answer_challenge, shield, debugger_skill o debugger_mcq.',
            ],
        };
    }

    private function runDebuggerMcq(array $battle, array $zone, array $boss): array
    {
        if ((int) $battle['player_mp'] < CombatEngine::SKILL_MP_COST) {
            return ['ok' => false, 'status' => 400, 'error' => 'MP insuficiente (necesitas 15 MP).'];
        }

        $challengeId = $battle['pending_challenge_id'];
        $challenge = $challengeId !== null ? $this->findChallenge((string) $challengeId) : null;
        if ($challenge === null || $challenge['type'] !== 'mcq') {
            return ['ok' => false, 'status' => 400, 'error' => 'Solo aplica cuando hay una pregunta MCQ pendiente.'];
        }

        $usedStmt = $this->pdo->prepare(
            "SELECT COUNT(*) FROM combat_attempts
             WHERE battle_id = :bid
               AND action = 'debugger_mcq'
               AND id > COALESCE((
                   SELECT MAX(id) FROM combat_attempts
                   WHERE battle_id = :bid2
                     AND action IN ('answer_mcq', 'answer_bughunt', 'shield')
               ), 0)"
        );
        $usedStmt->execute([':bid' => (int) $battle['id'], ':bid2' => (int) $battle['id']]);
        if ((int) $usedStmt->fetchColumn() > 0) {
            return ['ok' => false, 'status' => 400, 'error' => 'El Debugger ya fue utilizado en esta pregunta.'];
        }

        $options = json_decode((string) $challenge['payload_json'], true);
        $eliminatedIndices = $this->engine->pickWrongIndices(
            (int) $challenge['correct_answer'],
            is_array($options) ? count($options) : 4
        );
        $battle['player_mp'] = (int) $battle['player_mp'] - CombatEngine::SKILL_MP_COST;

        $this->runInTransaction(function () use ($battle, $challenge): void {
            $this->saveBattleState($battle);
            $this->logAttempt((int) $battle['id'], (int) $battle['player_id'], (string) $challenge['id'], 'debugger_mcq', null, null, 0, 0);
        });

        return [
            'ok' => true,
            'status' => 200,
            'eliminatedIndices' => $eliminatedIndices,
            'battle' => $this->engine->formatBattle($battle, $zone, $boss),
        ];
    }

    private function runDebuggerSkill(array $battle, array $zone, array $boss): array
    {
        if ($battle['pending_challenge_id'] !== null) {
            return ['ok' => false, 'status' => 400, 'error' => 'Debes responder el reto pendiente antes de usar otra habilidad.'];
        }

        $res = $this->engine->applyDebuggerSkill($battle);
        if (!$res['ok']) {
            return $res;
        }

        $this->runInTransaction(function () use ($battle): void {
            $this->saveBattleState($battle);
            $this->logAttempt((int) $battle['id'], (int) $battle['player_id'], null, 'debugger_skill', null, null, 0, 0);
        });

        return [
            'ok' => true,
            'status' => 200,
            'instant' => true,
            'message' => $res['message'],
            'events' => $res['events'],
            'battle' => $this->engine->formatBattle($battle, $zone, $boss),
        ];
    }

    private function runShield(array $battle, array $zone, array $boss): array
    {
        if ($battle['pending_challenge_id'] !== null) {
            return ['ok' => false, 'status' => 400, 'error' => 'Debes responder el reto pendiente antes de usar otra habilidad.'];
        }

        $res = $this->engine->applyShieldTurn($battle, $boss);
        if (!$res['ok']) {
            return $res;
        }

        $this->runInTransaction(function () use ($battle, $res): void {
            $this->saveBattleState($battle);
            $this->logAttempt((int) $battle['id'], (int) $battle['player_id'], null, 'shield', null, 1, 0, (int) $res['damageTaken']);
        });

        return array_merge($res, [
            'status' => 200,
            'battle' => $this->engine->formatBattle($battle, $zone, $boss),
        ]);
    }

    private function runAnswerChallenge(array $battle, array $zone, array $boss, mixed $answer): array
    {
        $challengeId = $battle['pending_challenge_id'];
        if ($challengeId === null) {
            return ['ok' => false, 'status' => 400, 'error' => 'No hay reto pendiente. Solicita primero un reto en GET /api/combate/retos.'];
        }

        if (!is_int($answer) && !(is_string($answer) && ctype_digit($answer))) {
            return ['ok' => false, 'status' => 400, 'error' => 'El campo "answer" es obligatorio y debe ser un índice numérico entero.'];
        }
        $submittedAnswer = (int) $answer;

        $challenge = $this->findChallenge((string) $challengeId);
        if ($challenge === null) {
            return ['ok' => false, 'status' => 404, 'error' => 'Reto pendiente no encontrado en la base de datos.'];
        }

        $res = $this->engine->applyAnswerTurn($battle, $boss, $challenge, $submittedAnswer);
        if (!$res['ok']) {
            return $res;
        }

        $this->runInTransaction(function () use ($battle, $challenge, $submittedAnswer, $res): void {
            $updPlayer = $this->pdo->prepare(
                'UPDATE players
                 SET answered_count = answered_count + 1,
                     correct_count = correct_count + :correct_inc
                 WHERE id = :player_id'
            );
            $updPlayer->execute([
                ':correct_inc' => $res['correct'] ? 1 : 0,
                ':player_id' => (int) $battle['player_id'],
            ]);

            $this->saveBattleState($battle);
            $this->logAttempt(
                (int) $battle['id'],
                (int) $battle['player_id'],
                (string) $challenge['id'],
                $res['isBugHunt'] ? 'answer_bughunt' : 'answer_mcq',
                $submittedAnswer,
                $res['correct'] ? 1 : 0,
                (int) $res['damageDealt'],
                (int) $res['damageTaken']
            );
        });

        unset($res['isBugHunt']);

        return array_merge($res, [
            'status' => 200,
            'battle' => $this->engine->formatBattle($battle, $zone, $boss),
        ]);
    }

    private function loadOngoingBattleContext(int $battleId): array
    {
        $battle = $this->findBattle($battleId);
        if ($battle === null) {
            return ['ok' => false, 'status' => 404, 'error' => 'Combate no encontrado.'];
        }
        if ($battle['status'] !== 'ongoing') {
            return ['ok' => false, 'status' => 400, 'error' => 'Este combate ya finalizó.'];
        }

        $zone = $this->findZone((string) $battle['zone_id']);
        $boss = $zone !== null ? $this->decodeBoss($zone) : null;
        if ($zone === null || $boss === null) {
            return ['ok' => false, 'status' => 404, 'error' => 'Datos de zona o jefe no encontrados.'];
        }

        return ['ok' => true, 'battle' => $battle, 'zone' => $zone, 'boss' => $boss];
    }

    private function runInTransaction(callable $callback): void
    {
        $this->pdo->beginTransaction();
        try {
            $callback();
            $this->pdo->commit();
        } catch (\Throwable $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $e;
        }
    }

    private function saveBattleState(array $battle): void
    {
        $stmt = $this->pdo->prepare(
            'UPDATE battles
             SET status = :status, turn_number = :turn_number,
                 player_hp = :player_hp, player_mp = :player_mp,
                 shield_active = :shield_active, infinite_loop = :infinite_loop,
                 debugger_ready = :debugger_ready, streak = :streak, boss_hp = :boss_hp,
                 boss_intent_json = :boss_intent_json, pending_challenge_id = :pending_challenge_id,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = :id'
        );
        $stmt->execute([
            ':status' => (string) $battle['status'],
            ':turn_number' => (int) $battle['turn_number'],
            ':player_hp' => (int) $battle['player_hp'],
            ':player_mp' => (int) $battle['player_mp'],
            ':shield_active' => (int) $battle['shield_active'],
            ':infinite_loop' => (int) $battle['infinite_loop'],
            ':debugger_ready' => (int) $battle['debugger_ready'],
            ':streak' => (int) ($battle['streak'] ?? 0),
            ':boss_hp' => (int) $battle['boss_hp'],
            ':boss_intent_json' => (string) $battle['boss_intent_json'],
            ':pending_challenge_id' => $battle['pending_challenge_id'],
            ':id' => (int) $battle['id'],
        ]);
    }

    private function logAttempt(
        int $battleId,
        int $playerId,
        ?string $challengeId,
        string $action,
        ?int $submittedAnswer,
        ?int $isCorrect,
        int $damageDealt,
        int $damageTaken
    ): void {
        $stmt = $this->pdo->prepare(
            'INSERT INTO combat_attempts (
                battle_id, player_id, challenge_id, action,
                submitted_answer, is_correct, damage_dealt, damage_taken
            ) VALUES (
                :battle_id, :player_id, :challenge_id, :action,
                :submitted_answer, :is_correct, :damage_dealt, :damage_taken
            )'
        );
        $stmt->execute([
            ':battle_id' => $battleId,
            ':player_id' => $playerId,
            ':challenge_id' => $challengeId,
            ':action' => $action,
            ':submitted_answer' => $submittedAnswer,
            ':is_correct' => $isCorrect,
            ':damage_dealt' => $damageDealt,
            ':damage_taken' => $damageTaken,
        ]);
    }

    private function findZone(string $zoneId): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM zones WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => trim($zoneId)]);
        $row = $stmt->fetch();

        return $row !== false ? $row : null;
    }

    private function findBattle(int $battleId): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM battles WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $battleId]);
        $row = $stmt->fetch();

        return $row !== false ? $row : null;
    }

    private function findChallenge(string $challengeId): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM challenges WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $challengeId]);
        $row = $stmt->fetch();

        return $row !== false ? $row : null;
    }

    private function isZoneUnlocked(int $playerId, string $zoneId): bool
    {
        $stmt = $this->pdo->prepare(
            'SELECT unlocked FROM player_zones WHERE player_id = :player_id AND zone_id = :zone_id LIMIT 1'
        );
        $stmt->execute([':player_id' => $playerId, ':zone_id' => $zoneId]);
        $val = $stmt->fetchColumn();

        return $val !== false && (int) $val === 1;
    }

    private function decodeBoss(array $zone): ?array
    {
        if (empty($zone['boss_json'])) {
            return null;
        }
        $decoded = json_decode((string) $zone['boss_json'], true);
        return is_array($decoded) ? $decoded : null;
    }

    private function decodeStringList(string $json): array
    {
        $decoded = json_decode($json, true);
        if (!is_array($decoded)) {
            return [];
        }
        return array_values(array_map(static fn ($v): string => (string) $v, $decoded));
    }
}
