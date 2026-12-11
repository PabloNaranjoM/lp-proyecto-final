import type {
  BuyUpgradeResponse,
  ClaimFacultyResponse,
  CompleteZoneResponse,
  DrawChallengeResponse,
  HealthResponse,
  InteractNpcResponse,
  LoginResponse,
  ProfileAndRankingResponse,
  StartBattleResponse,
  ToggleUpgradeResponse,
  TravelResponse,
  TurnAnswerResponse,
  TurnDebuggerMcqResponse,
  TurnDebuggerSkillResponse,
  TurnShieldResponse,
  ZoneChallengesResponse,
  ZoneDetailResponse,
  ZonesListResponse,
} from '../types/game';

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  details?: string;

  constructor(message: string, status: number, details?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el backend PHP (http://localhost:8080). Verifica que ejecutaste "composer start" en backend/.',
      0
    );
  }

  let data: Record<string, unknown> | null = null;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  if (!response.ok || (data && data.ok === false)) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Error HTTP ${response.status} al consultar ${path}`;
    const details =
      data && typeof data.details === 'string' ? data.details : undefined;
    throw new ApiError(message, response.status, details);
  }

  return data as T;
}

function encodeQuery(params: Record<string, string | number>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    search.set(key, String(value));
  }
  return search.toString();
}

export const apiClient = {
  // =========================================================================
  // BASE COMPARTIDA
  // =========================================================================
  checkHealth(): Promise<HealthResponse> {
    return requestJson<HealthResponse>('/api/health');
  },

  loginPlayer(alias: string): Promise<LoginResponse> {
    return requestJson<LoginResponse>('/api/jugadores/login', {
      method: 'POST',
      body: JSON.stringify({ alias }),
    });
  },

  // =========================================================================
  // RF01 y RF02 — COMBATE (Pablo Naranjo)
  // =========================================================================
  startBattle(alias: string, zoneId: string): Promise<StartBattleResponse> {
    return requestJson<StartBattleResponse>('/api/combate/iniciar', {
      method: 'POST',
      body: JSON.stringify({ alias, zoneId }),
    });
  },

  getZoneBossAndChallenges(zoneId: string): Promise<ZoneChallengesResponse> {
    return requestJson<ZoneChallengesResponse>(
      `/api/combate/retos?${encodeQuery({ zoneId })}`
    );
  },

  drawBattleChallenge(
    battleId: number,
    tipo: 'mcq' | 'bughunt'
  ): Promise<DrawChallengeResponse> {
    return requestJson<DrawChallengeResponse>(
      `/api/combate/retos?${encodeQuery({ battleId, tipo })}`
    );
  },

  submitCombatAnswer(
    battleId: number,
    answer: number
  ): Promise<TurnAnswerResponse> {
    return requestJson<TurnAnswerResponse>('/api/combate/turno', {
      method: 'POST',
      body: JSON.stringify({
        battleId,
        action: 'answer_challenge',
        answer,
      }),
    });
  },

  useCombatShield(battleId: number): Promise<TurnShieldResponse> {
    return requestJson<TurnShieldResponse>('/api/combate/turno', {
      method: 'POST',
      body: JSON.stringify({
        battleId,
        action: 'shield',
      }),
    });
  },

  useDebuggerSkill(battleId: number): Promise<TurnDebuggerSkillResponse> {
    return requestJson<TurnDebuggerSkillResponse>('/api/combate/turno', {
      method: 'POST',
      body: JSON.stringify({
        battleId,
        action: 'debugger_skill',
      }),
    });
  },

  useDebuggerMcq(battleId: number): Promise<TurnDebuggerMcqResponse> {
    return requestJson<TurnDebuggerMcqResponse>('/api/combate/turno', {
      method: 'POST',
      body: JSON.stringify({
        battleId,
        action: 'debugger_mcq',
      }),
    });
  },

  // =========================================================================
  // RF03 y RF04 — ZONAS Y EXPLORACIÓN 2D (Hivor Araujo)
  // =========================================================================
  listZones(alias: string): Promise<ZonesListResponse> {
    return requestJson<ZonesListResponse>(
      `/api/zonas?${encodeQuery({ alias })}`
    );
  },

  getZoneDetail(alias: string, zoneId: string): Promise<ZoneDetailResponse> {
    return requestJson<ZoneDetailResponse>(
      `/api/zonas/${encodeURIComponent(zoneId)}?${encodeQuery({ alias })}`
    );
  },

  travelToZone(alias: string, zoneId: string): Promise<TravelResponse> {
    return requestJson<TravelResponse>('/api/zonas/avance', {
      method: 'POST',
      body: JSON.stringify({ alias, action: 'travel', zoneId }),
    });
  },

  interactWithNpc(
    alias: string,
    zoneId: string,
    npcId: string
  ): Promise<InteractNpcResponse> {
    return requestJson<InteractNpcResponse>('/api/zonas/avance', {
      method: 'POST',
      body: JSON.stringify({ alias, action: 'interact_npc', zoneId, npcId }),
    });
  },

  completeZone(alias: string, zoneId: string): Promise<CompleteZoneResponse> {
    return requestJson<CompleteZoneResponse>('/api/zonas/avance', {
      method: 'POST',
      body: JSON.stringify({ alias, action: 'complete_zone', zoneId }),
    });
  },

  // =========================================================================
  // RF05 y RF06 — PERFIL, RANKING Y RECOMPENSAS (Josué Pacheco)
  // =========================================================================
  getProfileAndRanking(alias: string): Promise<ProfileAndRankingResponse> {
    return requestJson<ProfileAndRankingResponse>(
      `/api/progreso/perfil?${encodeQuery({ alias })}`
    );
  },

  claimFacultyReward(
    alias: string,
    zoneId: string
  ): Promise<ClaimFacultyResponse> {
    return requestJson<ClaimFacultyResponse>('/api/progreso/recompensas', {
      method: 'POST',
      body: JSON.stringify({ alias, action: 'claim_faculty', zoneId }),
    });
  },

  buyUpgrade(alias: string, upgradeId: string): Promise<BuyUpgradeResponse> {
    return requestJson<BuyUpgradeResponse>('/api/progreso/recompensas', {
      method: 'POST',
      body: JSON.stringify({ alias, action: 'buy_upgrade', upgradeId }),
    });
  },

  toggleUpgrade(
    alias: string,
    upgradeId: string,
    equipped: boolean
  ): Promise<ToggleUpgradeResponse> {
    return requestJson<ToggleUpgradeResponse>('/api/progreso/recompensas', {
      method: 'POST',
      body: JSON.stringify({
        alias,
        action: 'toggle_upgrade',
        upgradeId,
        equipped,
      }),
    });
  },
};
