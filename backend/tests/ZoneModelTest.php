<?php

declare(strict_types=1);

namespace Tests;

use App\Config\Database;
use App\Models\PlayerModel;
use App\Models\ZoneModel;
use App\Models\CombatModel;
use PDO;
use PHPUnit\Framework\TestCase;

final class ZoneModelTest extends TestCase
{
    private PDO $pdo;
    private ZoneModel $zoneModel;
    private PlayerModel $playerModel;

    protected function setUp(): void
    {
        $this->pdo = Database::getConnection(':memory:');

        $this->pdo->exec((string) file_get_contents(
            __DIR__ . '/../database/schema.sql'
        ));

        $this->pdo->exec((string) file_get_contents(
            __DIR__ . '/../database/seed.sql'
        ));

        $this->playerModel = new PlayerModel($this->pdo);
        $this->zoneModel = new ZoneModel($this->pdo);

        $this->playerModel->loginOrCreate('HivorUnitTest');
    }

    // RF03: verificar las zonas iniciales y sus mapas.
    public function testListZones(): void
    {
        $result = $this->zoneModel->listZones('HivorUnitTest');

        $this->assertTrue($result['ok']);
        $this->assertSame('lago', $result['currentZoneId']);
        $this->assertCount(4, $result['zonas']);

        $this->assertTrue($result['zonas'][0]['unlocked']);
        $this->assertTrue($result['zonas'][1]['unlocked']);
        $this->assertFalse($result['zonas'][2]['unlocked']);
        $this->assertFalse($result['zonas'][3]['unlocked']);

        $this->assertCount(8, $result['zonas'][1]['matrix']);
        $this->assertCount(12, $result['zonas'][1]['matrix'][0]);

        $detail = $this->zoneModel->getZoneDetail(
            'HivorUnitTest', 'fcnm'
        );

        $this->assertTrue($detail['ok']);
        $this->assertSame('fcnm', $detail['zona']['id']);

        $missing = $this->zoneModel->getZoneDetail(
            'HivorUnitTest', 'inventada'
        );

        $this->assertFalse($missing['ok']);
        $this->assertSame(404, $missing['status']);
    }

    // RF04: permitir viajes solo a zonas desbloqueadas.
    public function testTravel(): void
    {
        $result = $this->zoneModel->travel(
            'HivorUnitTest', 'fcnm'
        );

        $this->assertTrue($result['ok']);
        $this->assertSame('fcnm', $result['currentZoneId']);

        $blocked = $this->zoneModel->travel(
            'HivorUnitTest', 'fimcp'
        );

        $this->assertFalse($blocked['ok']);
        $this->assertSame(403, $blocked['status']);

        $player = $this->playerModel->findByAlias('HivorUnitTest');

        $this->assertSame('fcnm', $player['current_zone_id']);
    }

    // RF04: registrar NPC sin duplicar interacciones.
    public function testNpcInteraction(): void
    {
        $this->zoneModel->travel('HivorUnitTest', 'fcnm');

        $first = $this->zoneModel->interactNpc(
            'HivorUnitTest',
            'fcnm',
            'npc_fcnm_guide'
        );

        $this->assertTrue($first['ok']);
        $this->assertFalse($first['duplicated']);
        $this->assertSame(20, $first['coinsGained']);
        $this->assertSame(10, $first['xpGained']);

        $second = $this->zoneModel->interactNpc(
            'HivorUnitTest',
            'fcnm',
            'npc_fcnm_guide'
        );

        $this->assertTrue($second['ok']);
        $this->assertTrue($second['duplicated']);
        $this->assertSame(0, $second['coinsGained']);
        $this->assertSame(0, $second['xpGained']);

        $player = $this->playerModel->findByAlias('HivorUnitTest');
        $this->assertSame(40, (int) $player['coins']);
        $this->assertSame(10, (int) $player['xp']);

        $detail = $this->zoneModel->getZoneDetail(
            'HivorUnitTest', 'fcnm'
        );

        $this->assertSame(
            ['npc_fcnm_guide'],
            $detail['zona']['npcsTalked']
        );
    }

    // RF04: impedir completar una zona sin victoria.
    public function testCannotCompleteWithoutVictory(): void
    {
        $result = $this->zoneModel->completeZone(
            'HivorUnitTest', 'fcnm'
        );

        $this->assertFalse($result['ok']);
        $this->assertSame(409, $result['status']);

        $detail = $this->zoneModel->getZoneDetail(
            'HivorUnitTest', 'fimcp'
        );

        $this->assertFalse($detail['zona']['unlocked']);
    }

    // RF04: desbloquear la siguiente facultad tras una victoria.
    public function testCompleteZoneAndUnlockNext(): void
    {
        $this->zoneModel->travel('HivorUnitTest', 'fcnm');

        $combatModel = new CombatModel($this->pdo);

        $battle = $combatModel->startBattle(
            'HivorUnitTest', 'fcnm'
        );

        $this->assertTrue($battle['ok']);

        $battleId = (int) $battle['battle']['battleId'];

        // Simular una victoria solamente en la BD de pruebas.
        $stmt = $this->pdo->prepare(
            "UPDATE battles
             SET status = 'victory', boss_hp = 0
             WHERE id = :id"
        );

        $stmt->execute([':id' => $battleId]);

        $result = $this->zoneModel->completeZone(
            'HivorUnitTest', 'fcnm'
        );

        $this->assertTrue($result['ok']);
        $this->assertFalse($result['duplicated']);
        $this->assertSame('fimcp', $result['newlyUnlocked']);

        $zones = $this->zoneModel->listZones('HivorUnitTest');

        $this->assertTrue($zones['zonas'][1]['completed']);
        $this->assertTrue($zones['zonas'][2]['unlocked']);
        $this->assertFalse($zones['zonas'][3]['unlocked']);

        // Comprobar que no se contabilice otra victoria.
        $second = $this->zoneModel->completeZone(
            'HivorUnitTest', 'fcnm'
        );

        $this->assertTrue($second['duplicated']);
        $this->assertNull($second['newlyUnlocked']);

        $player = $this->playerModel->findByAlias('HivorUnitTest');

        $this->assertSame(1, (int) $player['battles_won']);
    }
}
