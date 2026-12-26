export type ScreenId = 'menu' | 'map' | 'explore' | 'combat' | 'profile';

export type ZoneTheme = 'lago' | 'fcnm' | 'fimcp' | 'fiec';

export type SpriteId =
  | 'player'
  | 'npc_lago'
  | 'npc_fcnm'
  | 'npc_fimcp'
  | 'npc_fiec'
  | 'boss_fcnm'
  | 'boss_fimcp'
  | 'boss_fiec';

// ============================================================================
// BASE COMPARTIDA (GET /api/health, POST /api/jugadores/login)
// ============================================================================

export interface HealthResponse {
  ok: boolean;
  service: string;
  phpVersion: string;
  database: {
    connected: boolean;
    zones: number;
    challenges: number;
  };
}

export interface DerivedStats {
  maxHp: number;
  maxMp: number;
  baseDamage: number;
  critDamage: number;
  mpRegen: number;
}

export interface LevelData {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
}

export interface PlayerSummary {
  id: number;
  alias: string;
  xp: number;
  coins: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  currentZoneId: string;
  unlockedZones: string[];
  completedZones: string[];
  derivedStats: DerivedStats;
}

export interface LoginResponse {
  ok: true;
  existed: boolean;
  player: PlayerSummary;
}

// ============================================================================
// RF01 y RF02 — COMBATE TÁCTICO (Pablo Naranjo)
// ============================================================================

export interface BossData {
  id: string;
  name: string;
  sprite: SpriteId;
  maxHp: number;
  attackName: string;
  baseDamage: number;
}

export interface BossIntent {
  type: 'attack' | 'loop' | 'heavy';
  damage: number;
  shieldedDamage: number;
  label: string;
}

export interface McqChallenge {
  id: string;
  question: string;
  options: string[];
  eliminatedIndices?: number[];
}

export interface BugHuntChallenge {
  id: string;
  prompt: string;
  lines: string[];
}

export interface BattlePlayerState {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  baseDamage: number;
  critDamage: number;
  mpRegen: number;
  shieldActive: boolean;
  infiniteLoop: boolean;
  debuggerReady: boolean;
  streak: number;
}

export interface BattleBossState {
  id: string;
  name: string;
  sprite: SpriteId;
  fac: string;
  hp: number;
  maxHp: number;
  attackName: string;
  baseDamage: number;
}

export interface BattleState {
  battleId: number;
  zoneId: string;
  status: 'ongoing' | 'victory' | 'defeat';
  turn: number;
  player: BattlePlayerState;
  boss: BattleBossState;
  intent: BossIntent;
}

export interface StartBattleResponse {
  ok: true;
  battle: BattleState;
}

export interface ZoneChallengesResponse {
  ok: true;
  zone: {
    id: string;
    name: string;
    shortName: string;
    topic: string;
  };
  boss: BossData;
  initialIntent: BossIntent;
  challenges: {
    mcq: McqChallenge[];
    bughunt: BugHuntChallenge[];
  };
}

export type DrawChallengeResponse =
  | {
      ok: true;
      tipo: 'mcq';
      boss: BossData;
      challenge: McqChallenge & { eliminatedIndices: number[] };
      battle: BattleState;
    }
  | {
      ok: true;
      tipo: 'bughunt';
      boss: BossData;
      challenge: BugHuntChallenge;
      battle: BattleState;
    };

export type CombatAction =
  | 'answer_challenge'
  | 'shield'
  | 'debugger_skill'
  | 'debugger_mcq';

export interface CombatEvent {
  target: 'player' | 'boss';
  anim?: 'lunge-right' | 'lunge-left' | 'hurt';
  kind?: 'dmg' | 'crit' | 'heal' | 'info';
  text?: string;
}

export interface TurnAnswerResponse {
  ok: true;
  correct: boolean;
  correctAnswer: number;
  streak: number;
  streakBonus: number;
  damageDealt: number;
  damageTaken: number;
  explanation: string;
  feedbackTitle: string;
  feedbackText: string;
  events: CombatEvent[];
  outcome: 'ongoing' | 'victory' | 'defeat';
  battle: BattleState;
}

export interface TurnShieldResponse {
  ok: true;
  correct: boolean;
  healed: number;
  damageDealt: number;
  damageTaken: number;
  feedbackTitle: string;
  feedbackText: string;
  events: CombatEvent[];
  outcome: 'ongoing' | 'victory' | 'defeat';
  battle: BattleState;
}

export interface TurnDebuggerSkillResponse {
  ok: true;
  instant: true;
  message: string;
  events: CombatEvent[];
  battle: BattleState;
}

export interface TurnDebuggerMcqResponse {
  ok: true;
  eliminatedIndices: number[];
  battle: BattleState;
}

// ============================================================================
// RF03 y RF04 — ZONAS, MAPA DEL CAMPUS Y EXPLORACIÓN 2D (Hivor Araujo)
// ============================================================================

export interface ZoneEntity {
  id: string;
  type: 'npc' | 'boss';
  name: string;
  role: string;
  sprite: SpriteId;
  x: number;
  y: number;
  dialogues: string[];
}

export interface ZoneData {
  id: string;
  name: string;
  shortName: string;
  theme: ZoneTheme;
  topic: string;
  description: string;
  objective: string;
  unlocked: boolean;
  completed: boolean;
  hasBoss: boolean;
  spawn: { x: number; y: number };
  matrix: number[][];
  entities: ZoneEntity[];
  boss: BossData | null;
  npcsTalked: string[];
}

export interface ZonesListResponse {
  ok: true;
  currentZoneId: string;
  zonas: ZoneData[];
}

export interface ZoneDetailResponse {
  ok: true;
  zona: ZoneData;
}

export interface TravelResponse {
  ok: true;
  message: string;
  currentZoneId: string;
}

export interface InteractNpcResponse {
  ok: true;
  duplicated: boolean;
  message: string;
  npcsTalked: string[];
  coinsGained?: number;
  xpGained?: number;
}

export interface CompleteZoneResponse {
  ok: true;
  duplicated: boolean;
  message: string;
  completedZoneId: string;
  newlyUnlocked: string | null;
}

// ============================================================================
// RF05 y RF06 — PERFIL, RANKING, RECOMPENSAS Y MEJORAS (Josué Pacheco)
// ============================================================================

export interface FacultyProgress {
  id: string;
  name: string;
  shortName: string;
  topic: string;
  unlocked: boolean;
  completed: boolean;
  rewardClaimed: boolean;
  rewardXp: number;
  rewardCoins: number;
}

export interface UpgradeItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  effect: Record<string, number>;
  owned: boolean;
  equipped: boolean;
  affordable: boolean;
}

export interface RankingEntry {
  position: number;
  alias: string;
  level: number;
  xp: number;
  accuracy: number;
  facultiesCompleted: number;
  isCurrentPlayer: boolean;
}

export interface PlayerProfile {
  id: number;
  alias: string;
  rank: string;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  xp: number;
  coins: number;
  accuracy: number;
  answeredCount: number;
  correctCount: number;
  battlesWon: number;
  facultiesCompleted: number;
  totalFaculties: number;
  equippedCount?: number;
  maxEquipped?: number;
  levelData: LevelData;
  derivedStats: DerivedStats;
  faculties: FacultyProgress[];
}

export interface ProfileAndRankingResponse {
  ok: true;
  profile: PlayerProfile;
  upgrades: UpgradeItem[];
  ranking: RankingEntry[];
}

export interface ClaimFacultyResponse {
  ok: true;
  duplicated: boolean;
  message: string;
  zoneId: string;
  xpGained: number;
  coinsGained: number;
  totalXp?: number;
  coins?: number;
  levelData?: LevelData;
}

export interface BuyUpgradeResponse {
  ok: true;
  message: string;
  upgrade: {
    id: string;
    name: string;
    cost: number;
    owned: boolean;
    equipped: boolean;
  };
  coins: number;
  derivedStats: DerivedStats;
}

export interface ToggleUpgradeResponse {
  ok: true;
  message: string;
  upgradeId: string;
  equipped: boolean;
  derivedStats: DerivedStats;
}
