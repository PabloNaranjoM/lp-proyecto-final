import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from './client';

describe('apiClient (base compartida)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('envía alias en POST /api/jugadores/login y devuelve el resumen del jugador', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          existed: false,
          player: {
            id: 5,
            alias: 'Polito',
            xp: 0,
            coins: 20,
            level: 1,
            currentLevelXp: 0,
            nextLevelXp: 100,
            currentZoneId: 'lago',
            unlockedZones: ['lago', 'fcnm'],
            completedZones: [],
            derivedStats: {
              maxHp: 100,
              maxMp: 50,
              baseDamage: 20,
              critDamage: 40,
              mpRegen: 10,
            },
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const res = await apiClient.loginPlayer('Polito');

    expect(res.ok).toBe(true);
    expect(res.player.alias).toBe('Polito');
    expect(res.player.unlockedZones).toEqual(['lago', 'fcnm']);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/jugadores/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ alias: 'Polito' }),
      })
    );
  });

  it('lanza ApiError con código HTTP cuando la API responde ok: false', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: false,
          error: 'Zona bloqueada. Debes superar la facultad anterior primero.',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await expect(apiClient.startBattle('Polito', 'fimcp')).rejects.toMatchObject({
      name: 'ApiError',
      status: 403,
      message: 'Zona bloqueada. Debes superar la facultad anterior primero.',
    } satisfies Partial<ApiError>);
  });

  it('construye los query params correctos para GET /api/combate/retos', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          tipo: 'mcq',
          boss: {
            id: 'boss_fcnm',
            name: 'Dr. Var-Null',
            sprite: 'boss_fcnm',
            maxHp: 100,
            attackName: 'SyntaxError',
            baseDamage: 16,
          },
          challenge: {
            id: 'fcnm_m1',
            question: 'Pregunta de prueba',
            options: ['A', 'B', 'C', 'D'],
            eliminatedIndices: [],
          },
          battle: {},
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await apiClient.drawBattleChallenge(7, 'mcq');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/combate/retos?battleId=7&tipo=mcq',
      expect.any(Object)
    );
  });
});
