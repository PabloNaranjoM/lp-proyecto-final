<?php

declare(strict_types=1);

namespace Tests;

use App\Config\Database;
use App\Models\PlayerModel;
use PDO;
use PHPUnit\Framework\TestCase;

final class PlayerModelTest extends TestCase
{
    private PDO $pdo;

    protected function setUp(): void
    {
        $this->pdo = Database::getConnection(':memory:');
        $this->pdo->exec((string) file_get_contents(__DIR__ . '/../database/schema.sql'));
        $this->pdo->exec((string) file_get_contents(__DIR__ . '/../database/seed.sql'));
    }

    public function testLoginCreatesNewPlayerWithInitialZonesUnlocked(): void
    {
        $model = new PlayerModel($this->pdo);
        $first = $model->loginOrCreate('PolitoTest');

        $this->assertFalse($first['existed']);
        $this->assertSame('PolitoTest', $first['player']['alias']);
        $this->assertSame(0, $first['player']['xp']);
        $this->assertSame(20, $first['player']['coins']);
        $this->assertSame(['lago', 'fcnm'], $first['player']['unlockedZones']);
        $this->assertSame([], $first['player']['completedZones']);

        // Segundo ingreso con el mismo alias debe retornar el jugador existente sin duplicar
        $second = $model->loginOrCreate('PolitoTest');
        $this->assertTrue($second['existed']);
        $this->assertSame($first['player']['id'], $second['player']['id']);
    }

    public function testComputeLevelScalesCorrectly(): void
    {
        $model = new PlayerModel($this->pdo);

        $lvl1 = $model->computeLevelData(0);
        $this->assertSame(1, $lvl1['level']);
        $this->assertSame(100, $lvl1['nextLevelXp']);

        $lvl2 = $model->computeLevelData(120);
        $this->assertSame(2, $lvl2['level']);
        $this->assertSame(20, $lvl2['currentLevelXp']);
        $this->assertSame(140, $lvl2['nextLevelXp']);
    }

    public function testLoginIsCaseInsensitiveAndDerivedStatsScaleWithLevel(): void
    {
        $model = new PlayerModel($this->pdo);
        $created = $model->loginOrCreate('PolitoCase');
        $relogin = $model->loginOrCreate('politocase');

        $this->assertTrue($relogin['existed']);
        $this->assertSame($created['player']['id'], $relogin['player']['id']);
        $this->assertSame('PolitoCase', $relogin['player']['alias']);

        $playerId = (int) $created['player']['id'];
        $this->pdo->exec("UPDATE players SET xp = 120 WHERE id = {$playerId}");

        $stats = $model->computeDerivedStats($playerId);
        $this->assertSame(105, $stats['maxHp']);
        $this->assertSame(21, $stats['baseDamage']);
        $this->assertSame(41, $stats['critDamage']);
    }
}
