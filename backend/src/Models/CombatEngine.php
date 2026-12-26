<?php

declare(strict_types=1);

namespace App\Models;

// Reglas puras del combate por turnos (sin acceso a base de datos)
final class CombatEngine
{
    public const SKILL_MP_COST = 15;
    public const OVERLOAD_MP_COST = 25;
    private const SHIELD_HEAL_AMOUNT = 15;
    private const SHIELD_DAMAGE_FACTOR = 0.4; // Reduce 60% el próximo ataque
    private const HEAVY_ATTACK_MULTIPLIER = 1.5;
    private const INFINITE_LOOP_TICK_DAMAGE = 5;

    public function computeNextBossIntent(array $boss, int $turnNumber, bool $playerHasLoop): array
    {
        $baseDamage = (int) $boss['baseDamage'];
        $attackName = (string) $boss['attackName'];

        if ($turnNumber % 3 === 0) {
            $heavyDmg = (int) round($baseDamage * self::HEAVY_ATTACK_MULTIPLIER);
            return [
                'type' => 'heavy',
                'damage' => $heavyDmg,
                'shieldedDamage' => (int) round($heavyDmg * self::SHIELD_DAMAGE_FACTOR),
                'label' => "Ataque Cargado — {$attackName}: {$heavyDmg} daño",
            ];
        }

        if ($turnNumber % 2 === 0 && !$playerHasLoop) {
            $loopDmg = (int) round($baseDamage * 0.55);
            return [
                'type' => 'loop',
                'damage' => $loopDmg,
                'shieldedDamage' => (int) round($loopDmg * self::SHIELD_DAMAGE_FACTOR),
                'label' => "Aplicar Bucle Infinito ({$loopDmg} daño + -5 HP/turno)",
            ];
        }

        return [
            'type' => 'attack',
            'damage' => $baseDamage,
            'shieldedDamage' => (int) round($baseDamage * self::SHIELD_DAMAGE_FACTOR),
            'label' => "{$attackName}: {$baseDamage} daño",
        ];
    }

    public function applyDebuggerSkill(array &$battle): array
    {
        if ((int) $battle['player_mp'] < self::SKILL_MP_COST) {
            return ['ok' => false, 'status' => 400, 'error' => 'MP insuficiente (necesitas 15 MP).'];
        }

        if ((int) $battle['infinite_loop'] === 1) {
            $battle['player_mp'] = (int) $battle['player_mp'] - self::SKILL_MP_COST;
            $battle['infinite_loop'] = 0;

            return [
                'ok' => true,
                'instant' => true,
                'message' => 'Debugger limpió el estado "Bucle Infinito". ¡Aún puedes atacar este turno!',
                'events' => [['target' => 'player', 'kind' => 'info', 'text' => '¡BUCLE LIMPIADO!']],
            ];
        }

        if ((int) $battle['debugger_ready'] === 1) {
            return ['ok' => false, 'status' => 400, 'error' => 'El Debugger ya está listo para tu próxima pregunta.'];
        }

        $battle['player_mp'] = (int) $battle['player_mp'] - self::SKILL_MP_COST;
        $battle['debugger_ready'] = 1;

        return [
            'ok' => true,
            'instant' => true,
            'message' => 'Debugger activado: tu próximo Ataque Básico descartará 2 opciones incorrectas.',
            'events' => [['target' => 'player', 'kind' => 'info', 'text' => 'DEBUGGER LISTO']],
        ];
    }

    public function applyShieldTurn(array &$battle, array $boss): array
    {
        if ((int) $battle['player_mp'] < self::SKILL_MP_COST) {
            return ['ok' => false, 'status' => 400, 'error' => 'MP insuficiente (necesitas 15 MP).'];
        }

        $events = [];
        $battle['player_mp'] = (int) $battle['player_mp'] - self::SKILL_MP_COST;
        $battle['shield_active'] = 1;

        $healed = min(self::SHIELD_HEAL_AMOUNT, (int) $battle['player_max_hp'] - (int) $battle['player_hp']);
        $battle['player_hp'] = (int) $battle['player_hp'] + $healed;
        $events[] = ['target' => 'player', 'kind' => 'heal', 'text' => '+' . $healed . ' HP'];

        $bossOutcome = $this->executeBossTurn($battle, $boss, $events, 1.0);
        $outcome = $this->finalizeTurn($battle, $boss, $events);

        return [
            'ok' => true,
            'correct' => true,
            'healed' => $healed,
            'damageDealt' => 0,
            'damageTaken' => $bossOutcome['damageTaken'],
            'feedbackTitle' => 'Escudo Try-Except Activado',
            'feedbackText' => "Recuperaste +{$healed} HP y bloqueaste el 60% del ataque enemigo. {$bossOutcome['log']}",
            'events' => $events,
            'outcome' => $outcome,
        ];
    }

    public function applyAnswerTurn(array &$battle, array $boss, array $challenge, int $submittedAnswer): array
    {
        $isBugHunt = $challenge['type'] === 'bughunt';
        if ($isBugHunt && (int) $battle['player_mp'] < self::OVERLOAD_MP_COST) {
            return ['ok' => false, 'status' => 400, 'error' => 'MP insuficiente para ejecutar Sobrecarga (25 MP).'];
        }

        $events = [];
        $battle['pending_challenge_id'] = null;
        if ($isBugHunt) {
            $battle['player_mp'] = max(0, (int) $battle['player_mp'] - self::OVERLOAD_MP_COST);
        }

        $correctAnswer = (int) $challenge['correct_answer'];
        $isCorrect = $submittedAnswer === $correctAnswer;
        $explanation = (string) $challenge['explanation'];
        $damageDealt = 0;
        $damageTaken = 0;
        $streakBonus = 0;

        if ($isCorrect) {
            $newStreak = (int) ($battle['streak'] ?? 0) + 1;
            $battle['streak'] = $newStreak;
            $streakBonus = $this->computeStreakBonus($newStreak);

            $baseHit = $isBugHunt ? (int) $battle['crit_damage'] : (int) $battle['base_damage'];
            $damageDealt = $baseHit + $streakBonus;
            $battle['boss_hp'] = max(0, (int) $battle['boss_hp'] - $damageDealt);

            $events[] = ['target' => 'player', 'anim' => 'lunge-right'];
            if ($streakBonus > 0) {
                $events[] = ['target' => 'player', 'kind' => 'info', 'text' => "RACHA x{$newStreak} (+{$streakBonus})"];
            }
            $events[] = [
                'target' => 'boss',
                'anim' => 'hurt',
                'kind' => $isBugHunt ? 'crit' : 'dmg',
                'text' => $isBugHunt ? "¡CRÍTICO -{$damageDealt}!" : "-{$damageDealt}",
            ];

            $streakTag = $streakBonus > 0 ? " [Racha x{$newStreak}: +{$streakBonus}]" : '';
            $feedbackTitle = $isBugHunt
                ? "¡BUG CAZADO! Golpe Crítico (-{$damageDealt} HP){$streakTag}"
                : "¡Código Correcto! (-{$damageDealt} HP){$streakTag}";

            if ((int) $battle['boss_hp'] <= 0) {
                $battle['status'] = 'victory';
                $outcome = 'victory';
                $feedbackText = "{$explanation} ¡Has derrotado a {$boss['name']}!";
            } else {
                $bossRes = $this->executeBossTurn($battle, $boss, $events, 1.0);
                $damageTaken = $bossRes['damageTaken'];
                $outcome = $this->finalizeTurn($battle, $boss, $events);
                $feedbackText = "{$explanation} — {$bossRes['log']}";
            }
        } else {
            $battle['streak'] = 0;
            $multiplier = $isBugHunt ? 1.35 : 1.0;
            $bossRes = $this->executeBossTurn($battle, $boss, $events, $multiplier);
            $damageTaken = $bossRes['damageTaken'];
            $outcome = $this->finalizeTurn($battle, $boss, $events);

            $feedbackTitle = $isBugHunt
                ? '¡Bug no encontrado! Contraataque Aumentado'
                : '¡Respuesta Incorrecta! Contraataque del Jefe';
            $feedbackText = "{$explanation} — {$bossRes['log']}";
        }

        return [
            'ok' => true,
            'isBugHunt' => $isBugHunt,
            'correct' => $isCorrect,
            'correctAnswer' => $correctAnswer,
            'streak' => (int) ($battle['streak'] ?? 0),
            'streakBonus' => $streakBonus,
            'damageDealt' => $damageDealt,
            'damageTaken' => $damageTaken,
            'explanation' => $explanation,
            'feedbackTitle' => $feedbackTitle,
            'feedbackText' => $feedbackText,
            'events' => $events,
            'outcome' => $outcome,
        ];
    }

    private function computeStreakBonus(int $streak): int
    {
        if ($streak >= 3) {
            return 10;
        }
        if ($streak === 2) {
            return 5;
        }
        return 0;
    }

    public function pickWrongIndices(int $correctIndex, int $totalOptions): array
    {
        $wrong = [];
        for ($i = 0; $i < $totalOptions; $i++) {
            if ($i !== $correctIndex) {
                $wrong[] = $i;
            }
        }
        shuffle($wrong);
        $selected = array_slice($wrong, 0, min(2, count($wrong)));
        sort($selected);

        return $selected;
    }

    public function formatBattle(array $battle, array $zone, array $boss): array
    {
        $intent = json_decode((string) ($battle['boss_intent_json'] ?? '{}'), true);

        return [
            'battleId' => (int) $battle['id'],
            'zoneId' => (string) $battle['zone_id'],
            'status' => (string) $battle['status'],
            'turn' => (int) $battle['turn_number'],
            'player' => [
                'hp' => (int) $battle['player_hp'],
                'maxHp' => (int) $battle['player_max_hp'],
                'mp' => (int) $battle['player_mp'],
                'maxMp' => (int) $battle['player_max_mp'],
                'baseDamage' => (int) $battle['base_damage'],
                'critDamage' => (int) $battle['crit_damage'],
                'mpRegen' => (int) $battle['mp_regen'],
                'shieldActive' => (int) $battle['shield_active'] === 1,
                'infiniteLoop' => (int) $battle['infinite_loop'] === 1,
                'debuggerReady' => (int) $battle['debugger_ready'] === 1,
                'streak' => (int) ($battle['streak'] ?? 0),
            ],
            'boss' => [
                'id' => (string) $boss['id'],
                'name' => (string) $boss['name'],
                'sprite' => (string) $boss['sprite'],
                'fac' => (string) $zone['short_name'],
                'hp' => (int) $battle['boss_hp'],
                'maxHp' => (int) $battle['boss_max_hp'],
                'attackName' => (string) $boss['attackName'],
                'baseDamage' => (int) $boss['baseDamage'],
            ],
            'intent' => is_array($intent) ? $intent : [],
        ];
    }

    private function executeBossTurn(array &$battle, array $boss, array &$events, float $multiplier): array
    {
        $intent = json_decode((string) $battle['boss_intent_json'], true);
        if (!is_array($intent)) {
            $intent = $this->computeNextBossIntent($boss, (int) $battle['turn_number'], (int) $battle['infinite_loop'] === 1);
        }

        $rawDmg = (int) round(((int) $intent['damage']) * $multiplier);
        $shielded = false;

        if ((int) $battle['shield_active'] === 1) {
            $rawDmg = (int) round($rawDmg * self::SHIELD_DAMAGE_FACTOR);
            $battle['shield_active'] = 0;
            $shielded = true;
        }

        $battle['player_hp'] = max(0, (int) $battle['player_hp'] - $rawDmg);
        $events[] = ['target' => 'boss', 'anim' => 'lunge-left'];
        $events[] = [
            'target' => 'player',
            'anim' => 'hurt',
            'kind' => 'dmg',
            'text' => $shielded ? "Escudo -{$rawDmg}" : "-{$rawDmg}",
        ];

        $log = "{$boss['name']} ejecutó {$boss['attackName']} (-{$rawDmg} HP" . ($shielded ? ', reducido 60%' : '') . ').';

        if (($intent['type'] ?? 'attack') === 'loop' && (int) $battle['player_hp'] > 0) {
            if ($shielded) {
                $events[] = ['target' => 'player', 'kind' => 'info', 'text' => '¡BUCLE BLOQUEADO!'];
                $log = "{$boss['name']} intentó aplicar \"Bucle Infinito\" (-{$rawDmg} HP, reducido 60%), ¡pero Escudo Try-Except capturó la excepción!";
            } else {
                $battle['infinite_loop'] = 1;
                $events[] = ['target' => 'player', 'kind' => 'info', 'text' => 'BUCLE INFINITO'];
                $log = "{$boss['name']} aplicó \"Bucle Infinito\" (-{$rawDmg} HP y -5 HP al inicio de cada turno).";
            }
        }

        return ['damageTaken' => $rawDmg, 'log' => $log];
    }

    private function finalizeTurn(array &$battle, array $boss, array &$events): string
    {
        if ((int) $battle['player_hp'] <= 0) {
            $battle['status'] = 'defeat';
            return 'defeat';
        }
        if ((int) $battle['boss_hp'] <= 0) {
            $battle['status'] = 'victory';
            return 'victory';
        }

        $battle['player_mp'] = min(
            (int) $battle['player_max_mp'],
            (int) $battle['player_mp'] + (int) $battle['mp_regen']
        );
        $battle['turn_number'] = (int) $battle['turn_number'] + 1;

        if ((int) $battle['infinite_loop'] === 1) {
            $battle['player_hp'] = max(0, (int) $battle['player_hp'] - self::INFINITE_LOOP_TICK_DAMAGE);
            $events[] = ['target' => 'player', 'kind' => 'dmg', 'text' => '-5 BUCLE'];
            if ((int) $battle['player_hp'] <= 0) {
                $battle['status'] = 'defeat';
                return 'defeat';
            }
        }

        $nextIntent = $this->computeNextBossIntent(
            $boss,
            (int) $battle['turn_number'],
            (int) $battle['infinite_loop'] === 1
        );
        $battle['boss_intent_json'] = json_encode($nextIntent, JSON_UNESCAPED_UNICODE);

        return 'ongoing';
    }
}
