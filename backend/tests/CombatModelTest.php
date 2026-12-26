<?php

declare(strict_types=1);

namespace Tests;

use App\Config\Database;
use App\Models\CombatModel;
use App\Models\PlayerModel;
use PDO;
use PHPUnit\Framework\TestCase;

final class CombatModelTest extends TestCase
{
    private PDO $pdo;
    private PlayerModel $playerModel;
    private CombatModel $combatModel;

    protected function setUp(): void
    {
        $this->pdo = Database::getConnection(':memory:');
        $this->pdo->exec((string) file_get_contents(__DIR__ . '/../database/schema.sql'));
        $this->pdo->exec((string) file_get_contents(__DIR__ . '/../database/seed.sql'));

        $this->playerModel = new PlayerModel($this->pdo);
        $this->combatModel = new CombatModel($this->pdo);
        $this->playerModel->loginOrCreate('PabloTest');
    }

    public function testRf01ReturnsBossAndChallengesWithoutLeakingAnswers(): void
    {
        $res = $this->combatModel->getBossAndChallengesByZone('fcnm');

        $this->assertTrue($res['ok']);
        $this->assertSame('Dr. Var-Null', $res['boss']['name']);
        $this->assertSame('attack', $res['initialIntent']['type']);
        $this->assertCount(4, $res['challenges']['mcq']);
        $this->assertCount(3, $res['challenges']['bughunt']);

        foreach ($res['challenges']['mcq'] as $mcq) {
            $this->assertArrayNotHasKey('correct_answer', $mcq);
            $this->assertArrayNotHasKey('correctIndex', $mcq);
            $this->assertArrayNotHasKey('explanation', $mcq);
        }

        // El Hub (lago) no tiene jefe
        $lagoRes = $this->combatModel->getBossAndChallengesByZone('lago');
        $this->assertFalse($lagoRes['ok']);
        $this->assertSame(400, $lagoRes['status']);
    }

    public function testCannotStartBattleInLockedZone(): void
    {
        $res = $this->combatModel->startBattle('PabloTest', 'fimcp');

        $this->assertFalse($res['ok']);
        $this->assertSame(403, $res['status']);
    }

    public function testRf02CorrectAndWrongAnswersUpdateBossHpAccuracyAndAttempts(): void
    {
        $start = $this->combatModel->startBattle('PabloTest', 'fcnm');
        $this->assertTrue($start['ok']);
        $battleId = (int) $start['battle']['battleId'];

        // 1. Pedir reto MCQ y responder correctamente
        $draw = $this->combatModel->drawChallengeForBattle($battleId, 'mcq');
        $this->assertTrue($draw['ok']);
        $correctIdx = $this->getCorrectAnswer((string) $draw['challenge']['id']);

        $turn1 = $this->combatModel->executeTurn($battleId, 'answer_challenge', $correctIdx);
        $this->assertTrue($turn1['ok']);
        $this->assertTrue($turn1['correct']);
        $this->assertSame(20, $turn1['damageDealt']);
        $this->assertSame(100, $turn1['battle']['boss']['hp']); // 120 - 20
        $this->assertSame(16, $turn1['damageTaken']);          // Turno 1: SyntaxError 16 daño
        $this->assertSame(84, $turn1['battle']['player']['hp']);
        $this->assertSame(2, $turn1['battle']['turn']);

        // 2. Turno 2: responder mal un Caza de Bugs (contraataque x1.35 + aplica Bucle Infinito)
        $draw2 = $this->combatModel->drawChallengeForBattle($battleId, 'bughunt');
        $this->assertTrue($draw2['ok']);
        $correctBugLine = $this->getCorrectAnswer((string) $draw2['challenge']['id']);
        $wrongBugLine = ($correctBugLine + 1) % count($draw2['challenge']['lines']);

        $turn2 = $this->combatModel->executeTurn($battleId, 'answer_challenge', $wrongBugLine);
        $this->assertTrue($turn2['ok']);
        $this->assertFalse($turn2['correct']);
        $this->assertSame(0, $turn2['damageDealt']);
        $this->assertTrue($turn2['battle']['player']['infiniteLoop']);

        // Verificar registro persistido en combat_attempts y precisión del jugador
        $attemptsCount = (int) $this->pdo
            ->query("SELECT COUNT(*) FROM combat_attempts WHERE battle_id = {$battleId}")
            ->fetchColumn();
        $this->assertSame(2, $attemptsCount);

        $player = $this->playerModel->findByAlias('PabloTest');
        $this->assertSame(2, (int) $player['answered_count']);
        $this->assertSame(1, (int) $player['correct_count']);
    }

    public function testShieldMitigatesDamageAndDebuggerCleansInfiniteLoopAndEliminatesOptions(): void
    {
        $start = $this->combatModel->startBattle('PabloTest', 'fcnm');
        $battleId = (int) $start['battle']['battleId'];

        // Turno 1: usar Escudo Try-Except (mitiga 60% de 16 -> 6 daño)
        $shieldTurn = $this->combatModel->executeTurn($battleId, 'shield');
        $this->assertTrue($shieldTurn['ok']);
        $this->assertSame(6, $shieldTurn['damageTaken']); // round(16 * 0.4) = 6
        $this->assertSame(94, $shieldTurn['battle']['player']['hp']);
        $this->assertSame(45, $shieldTurn['battle']['player']['mp']); // 50 - 15 + 10 regen

        // Turno 2: Jefe aplica Bucle Infinito (intención turno par)
        $draw = $this->combatModel->drawChallengeForBattle($battleId, 'mcq');
        $correctIdx = $this->getCorrectAnswer((string) $draw['challenge']['id']);
        $turn2 = $this->combatModel->executeTurn($battleId, 'answer_challenge', $correctIdx);
        $this->assertTrue($turn2['battle']['player']['infiniteLoop']);

        // Usar Debugger para limpiar Bucle Infinito sin consumir el turno
        $clean = $this->combatModel->executeTurn($battleId, 'debugger_skill');
        $this->assertTrue($clean['ok']);
        $this->assertTrue($clean['instant']);
        $this->assertFalse($clean['battle']['player']['infiniteLoop']);

        // Usar Debugger otra vez (sin Bucle Infinito) -> prepara descarte de 2 opciones incorrectas
        $prep = $this->combatModel->executeTurn($battleId, 'debugger_skill');
        $this->assertTrue($prep['ok']);
        $this->assertTrue($prep['battle']['player']['debuggerReady']);

        $drawWithDebugger = $this->combatModel->drawChallengeForBattle($battleId, 'mcq');
        $this->assertTrue($drawWithDebugger['ok']);
        $this->assertCount(2, $drawWithDebugger['challenge']['eliminatedIndices']);
        $correctForDraw = $this->getCorrectAnswer((string) $drawWithDebugger['challenge']['id']);
        $this->assertNotContains($correctForDraw, $drawWithDebugger['challenge']['eliminatedIndices']);
    }

    public function testCriticalBugHuntDefeatsBossWithVictoryOutcome(): void
    {
        $start = $this->combatModel->startBattle('PabloTest', 'fcnm');
        $battleId = (int) $start['battle']['battleId'];

        // Bajar HP del jefe a 30 para comprobar remate crítico (40 daño)
        $this->pdo->exec("UPDATE battles SET boss_hp = 30 WHERE id = {$battleId}");

        $draw = $this->combatModel->drawChallengeForBattle($battleId, 'bughunt');
        $correctLine = $this->getCorrectAnswer((string) $draw['challenge']['id']);

        $res = $this->combatModel->executeTurn($battleId, 'answer_challenge', $correctLine);
        $this->assertTrue($res['ok']);
        $this->assertTrue($res['correct']);
        $this->assertSame('victory', $res['outcome']);
        $this->assertSame(0, $res['battle']['boss']['hp']);
        $this->assertSame(0, $res['damageTaken']); // El jefe no contraataca tras morir

        // Un combate finalizado no debe aceptar más turnos
        $after = $this->combatModel->executeTurn($battleId, 'shield');
        $this->assertFalse($after['ok']);
        $this->assertSame(400, $after['status']);
    }

    public function testStreakBonusHeavyAttackAndCorrectAnswerReveal(): void
    {
        $start = $this->combatModel->startBattle('PabloTest', 'fcnm');
        $battleId = (int) $start['battle']['battleId'];

        // Turno 1: acierto #1 -> streak 1 (+0 bonus), revela correctAnswer tras responder
        $d1 = $this->combatModel->drawChallengeForBattle($battleId, 'mcq');
        $this->assertArrayNotHasKey('correctAnswer', $d1['challenge']);
        $ans1 = $this->getCorrectAnswer((string) $d1['challenge']['id']);
        $t1 = $this->combatModel->executeTurn($battleId, 'answer_challenge', $ans1);
        $this->assertSame($ans1, $t1['correctAnswer']);
        $this->assertSame(1, $t1['streak']);
        $this->assertSame(0, $t1['streakBonus']);
        $this->assertSame(20, $t1['damageDealt']);

        // Turno 2: acierto #2 -> streak 2 (+5 bonus -> 25 daño) y el siguiente turno (3) anuncia Ataque Cargado
        $d2 = $this->combatModel->drawChallengeForBattle($battleId, 'mcq');
        $ans2 = $this->getCorrectAnswer((string) $d2['challenge']['id']);
        $t2 = $this->combatModel->executeTurn($battleId, 'answer_challenge', $ans2);
        $this->assertSame(2, $t2['streak']);
        $this->assertSame(5, $t2['streakBonus']);
        $this->assertSame(25, $t2['damageDealt']);
        $this->assertSame('heavy', $t2['battle']['intent']['type']);
        $this->assertSame(24, $t2['battle']['intent']['damage']);
        $this->assertSame(10, $t2['battle']['intent']['shieldedDamage']);

        // Turno 3: usar Escudo ante el Ataque Cargado mitiga 24 -> 10 y CONSERVA la racha en 2
        $t3 = $this->combatModel->executeTurn($battleId, 'shield');
        $this->assertSame(10, $t3['damageTaken']);
        $this->assertSame(2, $t3['battle']['player']['streak']);

        // Turno 4: acierto #3 -> streak 3 (+10 bonus -> 30 daño)
        $d4 = $this->combatModel->drawChallengeForBattle($battleId, 'mcq');
        $ans4 = $this->getCorrectAnswer((string) $d4['challenge']['id']);
        $t4 = $this->combatModel->executeTurn($battleId, 'answer_challenge', $ans4);
        $this->assertSame(3, $t4['streak']);
        $this->assertSame(10, $t4['streakBonus']);
        $this->assertSame(30, $t4['damageDealt']);

        // Turno 5: fallo reinicia racha a 0 y devuelve la respuesta correcta para feedback educativo
        $d5 = $this->combatModel->drawChallengeForBattle($battleId, 'mcq');
        $ans5 = $this->getCorrectAnswer((string) $d5['challenge']['id']);
        $wrong5 = ($ans5 + 1) % 4;
        $t5 = $this->combatModel->executeTurn($battleId, 'answer_challenge', $wrong5);
        $this->assertFalse($t5['correct']);
        $this->assertSame($ans5, $t5['correctAnswer']);
        $this->assertSame(0, $t5['streak']);
        $this->assertSame(0, $t5['battle']['player']['streak']);
    }

    public function testOverloadRequires25MpAndPreventsChallengeReroll(): void
    {
        $start = $this->combatModel->startBattle('PabloTest', 'fcnm');
        $battleId = (int) $start['battle']['battleId'];

        // Con 20 MP no debe permitir Sobrecarga (25 MP)
        $this->pdo->exec("UPDATE battles SET player_mp = 20 WHERE id = {$battleId}");
        $deniedOverload = $this->combatModel->drawChallengeForBattle($battleId, 'bughunt');
        $this->assertFalse($deniedOverload['ok']);
        $this->assertSame(400, $deniedOverload['status']);

        // Al sortear un reto MCQ, no debe permitir sortear otro ni usar escudo/debugger_skill hasta responder
        $draw = $this->combatModel->drawChallengeForBattle($battleId, 'mcq');
        $this->assertTrue($draw['ok']);

        $reroll = $this->combatModel->drawChallengeForBattle($battleId, 'mcq');
        $this->assertFalse($reroll['ok']);
        $this->assertSame(400, $reroll['status']);

        $shieldWhilePending = $this->combatModel->executeTurn($battleId, 'shield');
        $this->assertFalse($shieldWhilePending['ok']);
        $this->assertSame(400, $shieldWhilePending['status']);

        // Debugger inline solo puede aplicarse una vez por pregunta
        $dbg1 = $this->combatModel->executeTurn($battleId, 'debugger_mcq');
        $this->assertTrue($dbg1['ok']);
        $this->pdo->exec("UPDATE battles SET player_mp = 30 WHERE id = {$battleId}");
        $dbg2 = $this->combatModel->executeTurn($battleId, 'debugger_mcq');
        $this->assertFalse($dbg2['ok']);
        $this->assertSame(400, $dbg2['status']);
    }

    public function testShieldBlocksInfiniteLoopOnEvenTurn(): void
    {
        $start = $this->combatModel->startBattle('PabloTest', 'fcnm');
        $battleId = (int) $start['battle']['battleId'];

        // Turno 1: ataque normal -> avanza al turno 2 donde el jefe anuncia Bucle Infinito
        $d1 = $this->combatModel->drawChallengeForBattle($battleId, 'mcq');
        $ans1 = $this->getCorrectAnswer((string) $d1['challenge']['id']);
        $t1 = $this->combatModel->executeTurn($battleId, 'answer_challenge', $ans1);
        $this->assertSame('loop', $t1['battle']['intent']['type']);

        // Turno 2: Escudo Try-Except debe mitigar el daño Y evitar que se aplique Bucle Infinito
        $t2 = $this->combatModel->executeTurn($battleId, 'shield');
        $this->assertTrue($t2['ok']);
        $this->assertFalse($t2['battle']['player']['infiniteLoop']);
    }

    private function getCorrectAnswer(string $challengeId): int
    {
        $stmt = $this->pdo->prepare('SELECT correct_answer FROM challenges WHERE id = :id');
        $stmt->execute([':id' => $challengeId]);
        return (int) $stmt->fetchColumn();
    }
}
