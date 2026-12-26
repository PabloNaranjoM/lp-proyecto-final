<?php

declare(strict_types=1);

use App\Models\PlayerModel;
use App\Models\ProfileModel;
use PHPUnit\Framework\TestCase;

final class ProfileModelTest extends TestCase
{
    private PDO $db;
    private PlayerModel $playerModel;
    private ProfileModel $profileModel;

    protected function setUp(): void
    {
        $this->db = new PDO('sqlite::memory:');
        $this->db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $this->db->exec('PRAGMA foreign_keys = ON;');

        $schema = file_get_contents(__DIR__ . '/../database/schema.sql');
        $seed = file_get_contents(__DIR__ . '/../database/seed.sql');
        $this->db->exec((string) $schema);
        $this->db->exec((string) $seed);

        $this->playerModel = new PlayerModel($this->db);
        $this->profileModel = new ProfileModel($this->db);
    }

    public function testGetProfileAndRankingReturnsCompleteDataAndOrder(): void
    {
        $this->playerModel->loginOrCreate('JosueTest');

        $result = $this->profileModel->getProfileAndRanking('JosueTest');

        $this->assertTrue($result['ok']);
        $this->assertSame('JosueTest', $result['profile']['alias']);
        $this->assertSame('Novato Politécnico', $result['profile']['rank']);
        $this->assertSame(1, $result['profile']['level']);
        $this->assertSame(20, $result['profile']['coins']);
        $this->assertCount(4, $result['upgrades']);
        $this->assertGreaterThanOrEqual(5, count($result['ranking']));
        $this->assertSame('AnaPython_FIEC', $result['ranking'][0]['alias']);
        $this->assertSame(1, $result['ranking'][0]['position']);
    }

    public function testGetProfileThrowsNotFoundForUnknownAlias(): void
    {
        $this->expectException(RuntimeException::class);
        $this->expectExceptionCode(404);

        $this->profileModel->getProfileAndRanking('AliasInexistente999');
    }

    public function testClaimFacultyRewardPreventsIncompleteAndDuplicates(): void
    {
        $created = $this->playerModel->loginOrCreate('JosueReward');
        $playerId = (int) $created['player']['id'];

        // 1. Intentar reclamar sin completar FCNM debe fallar con 400
        try {
            $this->profileModel->claimFacultyReward('JosueReward', 'fcnm');
            $this->fail('Debió lanzar RuntimeException al reclamar una facultad incompleta.');
        } catch (RuntimeException $e) {
            $this->assertSame(400, $e->getCode());
        }

        // 2. Completar FCNM y reclamar recompensa (120 XP y 75 monedas según seed.sql)
        $this->db->exec("UPDATE player_zones SET completed = 1 WHERE player_id = {$playerId} AND zone_id = 'fcnm'");
        $first = $this->profileModel->claimFacultyReward('JosueReward', 'fcnm');

        $this->assertTrue($first['ok']);
        $this->assertFalse($first['duplicated']);
        $this->assertSame(120, $first['xpGained']);
        $this->assertSame(75, $first['coinsGained']);
        $this->assertSame(95, $first['coins']);

        // 3. Segundo reclamo debe bloquear duplicados (duplicated = true, 0 XP, 0 monedas)
        $second = $this->profileModel->claimFacultyReward('JosueReward', 'fcnm');

        $this->assertTrue($second['ok']);
        $this->assertTrue($second['duplicated']);
        $this->assertSame(0, $second['xpGained']);
        $this->assertSame(0, $second['coinsGained']);
    }

    public function testBuyUpgradeValidatesCoinsAndPreventsDuplicatePurchase(): void
    {
        $created = $this->playerModel->loginOrCreate('JosueShop');
        $playerId = (int) $created['player']['id'];

        // Con 20 monedas iniciales no alcanza para upg_hp (cuesta 60)
        try {
            $this->profileModel->buyUpgrade('JosueShop', 'upg_hp');
            $this->fail('Debió rechazar compra por saldo insuficiente.');
        } catch (RuntimeException $e) {
            $this->assertSame(400, $e->getCode());
        }

        // Asignar saldo suficiente y comprar upg_hp
        $this->db->exec("UPDATE players SET coins = 100 WHERE id = {$playerId}");
        $buy = $this->profileModel->buyUpgrade('JosueShop', 'upg_hp');

        $this->assertTrue($buy['ok']);
        $this->assertSame(40, $buy['coins']);
        $this->assertSame(115, $buy['derivedStats']['maxHp']);

        // Intentar comprarla otra vez debe devolver 409
        $this->expectException(RuntimeException::class);
        $this->expectExceptionCode(409);
        $this->profileModel->buyUpgrade('JosueShop', 'upg_hp');
    }

    public function testToggleUpgradeRecalculatesDerivedStats(): void
    {
        $created = $this->playerModel->loginOrCreate('JosueToggle');
        $playerId = (int) $created['player']['id'];
        $this->db->exec("UPDATE players SET coins = 100 WHERE id = {$playerId}");

        $this->profileModel->buyUpgrade('JosueToggle', 'upg_hp');

        // Desequipar: maxHp vuelve a 100
        $unequipped = $this->profileModel->toggleUpgrade('JosueToggle', 'upg_hp', false);
        $this->assertTrue($unequipped['ok']);
        $this->assertFalse($unequipped['equipped']);
        $this->assertSame(100, $unequipped['derivedStats']['maxHp']);

        // Re-equipar: maxHp sube a 115
        $equipped = $this->profileModel->toggleUpgrade('JosueToggle', 'upg_hp', true);
        $this->assertTrue($equipped['ok']);
        $this->assertTrue($equipped['equipped']);
        $this->assertSame(115, $equipped['derivedStats']['maxHp']);
    }

    public function testUpgradeEquippedSlotsLimitOfTwo(): void
    {
        $created = $this->playerModel->loginOrCreate('JosueSlots');
        $playerId = (int) $created['player']['id'];
        $this->db->exec("UPDATE players SET coins = 300 WHERE id = {$playerId}");

        $first = $this->profileModel->buyUpgrade('JosueSlots', 'upg_hp');
        $second = $this->profileModel->buyUpgrade('JosueSlots', 'upg_atk');
        $third = $this->profileModel->buyUpgrade('JosueSlots', 'upg_mp');

        $this->assertTrue($first['upgrade']['equipped']);
        $this->assertTrue($second['upgrade']['equipped']);
        $this->assertFalse($third['upgrade']['equipped']);

        // Intentar equipar una tercera mejora sin liberar una ranura debe devolver 400
        try {
            $this->profileModel->toggleUpgrade('JosueSlots', 'upg_mp', true);
            $this->fail('Debió rechazar equipar una tercera mejora simultánea.');
        } catch (RuntimeException $e) {
            $this->assertSame(400, $e->getCode());
        }

        // Al desequipar una activa, sí permite equipar la tercera
        $this->profileModel->toggleUpgrade('JosueSlots', 'upg_hp', false);
        $equippedThird = $this->profileModel->toggleUpgrade('JosueSlots', 'upg_mp', true);
        $this->assertTrue($equippedThird['ok']);
        $this->assertTrue($equippedThird['equipped']);
        $this->assertSame(60, $equippedThird['derivedStats']['maxMp']);
    }
}