// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import type {
  BuyUpgradeResponse,
  ClaimFacultyResponse,
  ProfileAndRankingResponse,
  ToggleUpgradeResponse,
} from '../../types/game';
import { ProfileScreen } from './ProfileScreen';

vi.mock('../../api/client', () => ({
  ApiError: class ApiError extends Error {},
  apiClient: {
    getProfileAndRanking: vi.fn(),
    buyUpgrade: vi.fn(),
    toggleUpgrade: vi.fn(),
    claimFacultyReward: vi.fn(),
  },
}));

vi.mock('../../components/SpriteIcon', () => ({
  SpriteIcon: ({ sprite }: { sprite: string }) => (
    <span data-testid={`sprite-${sprite}`} />
  ),
}));

vi.mock('../../audio/soundEngine', () => ({
  soundEngine: {
    play: vi.fn(),
  },
}));

function buildMockResponse(
  overrides?: Partial<ProfileAndRankingResponse>
): ProfileAndRankingResponse {
  return {
    ok: true,
    profile: {
      id: 5,
      alias: 'JosueTest',
      rank: 'Aprendiz de Código',
      level: 2,
      currentLevelXp: 20,
      nextLevelXp: 140,
      xp: 120,
      coins: 95,
      accuracy: 85,
      answeredCount: 7,
      correctCount: 6,
      battlesWon: 1,
      facultiesCompleted: 1,
      totalFaculties: 3,
      levelData: { level: 2, currentLevelXp: 20, nextLevelXp: 140 },
      derivedStats: {
        maxHp: 100,
        maxMp: 50,
        baseDamage: 20,
        critDamage: 40,
        mpRegen: 10,
      },
      faculties: [
        {
          id: 'fcnm',
          name: 'FCNM — Ciencias Naturales y Matemáticas',
          shortName: 'FCNM',
          topic: 'Variables, Tipos y Condicionales',
          unlocked: true,
          completed: true,
          rewardClaimed: true,
          rewardXp: 120,
          rewardCoins: 75,
        },
        {
          id: 'fimcp',
          name: 'FIMCP — Mecánica y Ciencias de la Producción',
          shortName: 'FIMCP',
          topic: 'Lazos for y while',
          unlocked: true,
          completed: false,
          rewardClaimed: false,
          rewardXp: 160,
          rewardCoins: 95,
        },
        {
          id: 'fiec',
          name: 'FIEC — Electricidad y Computación',
          shortName: 'FIEC',
          topic: 'Listas, Funciones y Depuración',
          unlocked: false,
          completed: false,
          rewardClaimed: false,
          rewardXp: 220,
          rewardCoins: 130,
        },
      ],
    },
    upgrades: [
      {
        id: 'upg_hp',
        name: 'Café del Comedor',
        description: '+15 HP Máximo permanente en todos los combates.',
        cost: 60,
        effect: { maxHp: 15 },
        owned: false,
        equipped: false,
        affordable: true,
      },
      {
        id: 'upg_crit',
        name: 'Apuntes de Ayudantía',
        description: '+8 Daño extra en golpes Críticos de Caza de Bugs.',
        cost: 90,
        effect: { bonusCrit: 8 },
        owned: false,
        equipped: false,
        affordable: true,
      },
    ],
    ranking: [
      {
        alias: 'AnaPython_FIEC',
        level: 4,
        xp: 480,
        accuracy: 92,
        facultiesCompleted: 3,
        isCurrentPlayer: false,
        position: 1,
      },
      {
        alias: 'JosueTest',
        level: 2,
        xp: 120,
        accuracy: 85,
        facultiesCompleted: 1,
        isCurrentPlayer: true,
        position: 2,
      },
    ],
    ...overrides,
  };
}

describe('ProfileScreen (RF05 y RF06)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza el perfil del estudiante, estadísticas, medallas y ranking resaltando al jugador actual', async () => {
    vi.mocked(apiClient.getProfileAndRanking).mockResolvedValueOnce(
      buildMockResponse()
    );

    render(
      <ProfileScreen
        alias="JosueTest"
        onBack={vi.fn()}
        onPlayerDataChanged={vi.fn().mockResolvedValue(undefined)}
        onToast={vi.fn()}
      />
    );

    expect(await screen.findByText('JosueTest')).toBeTruthy();
    expect(screen.getByText('Aprendiz de Código')).toBeTruthy();
    expect(screen.getByText('95')).toBeTruthy();
    expect(screen.getAllByText('85%')).toHaveLength(2);
    expect(screen.getByText('JosueTest (Tú)')).toBeTruthy();
    expect(screen.getByText('AnaPython_FIEC')).toBeTruthy();
  });

  it('permite comprar una mejora pasiva y actualiza el HUD y las estadísticas', async () => {
    const initial = buildMockResponse();
    const afterBuy = buildMockResponse({
      profile: {
        ...initial.profile,
        coins: 35,
        derivedStats: { ...initial.profile.derivedStats, maxHp: 115 },
      },
      upgrades: [
        { ...initial.upgrades[0], owned: true, equipped: true, affordable: false },
        initial.upgrades[1],
      ],
    });

    const buyResponse: BuyUpgradeResponse = {
      ok: true,
      message: 'Mejora "Café del Comedor" adquirida y equipada.',
      upgrade: {
        id: 'upg_hp',
        name: 'Café del Comedor',
        cost: 60,
        owned: true,
        equipped: true,
      },
      coins: 35,
      derivedStats: afterBuy.profile.derivedStats,
    };

    vi.mocked(apiClient.getProfileAndRanking)
      .mockResolvedValueOnce(initial)
      .mockResolvedValueOnce(afterBuy);
    vi.mocked(apiClient.buyUpgrade).mockResolvedValueOnce(buyResponse);

    const onPlayerDataChanged = vi.fn().mockResolvedValue(undefined);
    const onToast = vi.fn();

    render(
      <ProfileScreen
        alias="JosueTest"
        onBack={vi.fn()}
        onPlayerDataChanged={onPlayerDataChanged}
        onToast={onToast}
      />
    );

    const buyButton = await screen.findByRole('button', {
      name: /Comprar \(60/i,
    });
    fireEvent.click(buyButton);

    await waitFor(() => {
      expect(apiClient.buyUpgrade).toHaveBeenCalledWith('JosueTest', 'upg_hp');
      expect(onPlayerDataChanged).toHaveBeenCalledTimes(1);
      expect(onToast).toHaveBeenCalledWith(
        'Mejora "Café del Comedor" adquirida y equipada.'
      );
    });

    expect(await screen.findByText('115')).toBeTruthy();
  });

  it('permite desequipar una mejora adquirida con toggleUpgrade', async () => {
    const base = buildMockResponse();
    const ownedState = buildMockResponse({
      profile: {
        ...base.profile,
        coins: 35,
        derivedStats: { ...base.profile.derivedStats, maxHp: 115 },
      },
      upgrades: [
        { ...base.upgrades[0], owned: true, equipped: true, affordable: false },
      ],
    });

    const unequippedState = buildMockResponse({
      profile: {
        ...base.profile,
        coins: 35,
        derivedStats: { ...base.profile.derivedStats, maxHp: 100 },
      },
      upgrades: [
        { ...base.upgrades[0], owned: true, equipped: false, affordable: false },
      ],
    });

    const toggleResponse: ToggleUpgradeResponse = {
      ok: true,
      message: 'Mejora "Café del Comedor" desequipada.',
      upgradeId: 'upg_hp',
      equipped: false,
      derivedStats: unequippedState.profile.derivedStats,
    };

    vi.mocked(apiClient.getProfileAndRanking)
      .mockResolvedValueOnce(ownedState)
      .mockResolvedValueOnce(unequippedState);
    vi.mocked(apiClient.toggleUpgrade).mockResolvedValueOnce(toggleResponse);

    render(
      <ProfileScreen
        alias="JosueTest"
        onBack={vi.fn()}
        onPlayerDataChanged={vi.fn().mockResolvedValue(undefined)}
        onToast={vi.fn()}
      />
    );

    const toggleBtn = await screen.findByRole('button', {
      name: /Equipada \(Desequipar\)/i,
    });
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(apiClient.toggleUpgrade).toHaveBeenCalledWith(
        'JosueTest',
        'upg_hp',
        false
      );
    });

    expect(await screen.findByText('100')).toBeTruthy();
  });

  it('permite reclamar la recompensa pendiente de una facultad completada', async () => {
    const base = buildMockResponse();
    const pendingClaim = buildMockResponse({
      profile: {
        ...base.profile,
        faculties: [
          { ...base.profile.faculties[0], completed: true, rewardClaimed: false },
          base.profile.faculties[1],
          base.profile.faculties[2],
        ],
      },
    });

    const claimResponse: ClaimFacultyResponse = {
      ok: true,
      duplicated: false,
      message: 'Recompensa reclamada correctamente.',
      zoneId: 'fcnm',
      xpGained: 120,
      coinsGained: 75,
    };

    vi.mocked(apiClient.getProfileAndRanking)
      .mockResolvedValueOnce(pendingClaim)
      .mockResolvedValueOnce(base);
    vi.mocked(apiClient.claimFacultyReward).mockResolvedValueOnce(claimResponse);

    render(
      <ProfileScreen
        alias="JosueTest"
        onBack={vi.fn()}
        onPlayerDataChanged={vi.fn().mockResolvedValue(undefined)}
        onToast={vi.fn()}
      />
    );

    const claimBtn = await screen.findByRole('button', {
      name: /\+120 XP \/ \+75/i,
    });
    fireEvent.click(claimBtn);

    await waitFor(() => {
      expect(apiClient.claimFacultyReward).toHaveBeenCalledWith(
        'JosueTest',
        'fcnm'
      );
    });
  });

  it('muestra el contador de ranuras 2/2 y deshabilita equipar una tercera mejora', async () => {
    const base = buildMockResponse();
    const fullSlots = buildMockResponse({
      profile: {
        ...base.profile,
        equippedCount: 2,
        maxEquipped: 2,
      },
      upgrades: [
        { ...base.upgrades[0], owned: true, equipped: true, affordable: false },
        { ...base.upgrades[1], owned: true, equipped: true, affordable: false },
        {
          id: 'upg_mp',
          name: 'Compilador Turbo',
          description: '+10 MP Máximo y +3 MP extra al final de cada turno.',
          cost: 70,
          effect: { maxMp: 10, bonusMpRegen: 3 },
          owned: true,
          equipped: false,
          affordable: false,
        },
      ],
    });

    vi.mocked(apiClient.getProfileAndRanking).mockResolvedValueOnce(fullSlots);

    render(
      <ProfileScreen
        alias="JosueTest"
        onBack={vi.fn()}
        onPlayerDataChanged={vi.fn().mockResolvedValue(undefined)}
        onToast={vi.fn()}
      />
    );

    expect(await screen.findByText(/Ranuras: 2\/2/i)).toBeTruthy();
    const fullBtn = screen.getByRole('button', { name: /Ranuras llenas \(2\/2\)/i });
    expect(fullBtn).toBeDisabled();
  });
});