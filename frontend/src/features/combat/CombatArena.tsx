import { SpriteIcon } from '../../components/SpriteIcon';
import type { BattleState } from '../../types/game';

export interface FloatingPopup {
  id: number;
  target: 'player' | 'boss';
  kind: 'dmg' | 'crit' | 'heal' | 'info';
  text: string;
}

export interface SpriteAnimState {
  cls: string;
  key: number;
}

interface CombatArenaProps {
  alias: string;
  playerLevel: number;
  battle: BattleState;
  playerAnim: SpriteAnimState;
  bossAnim: SpriteAnimState;
  popups: FloatingPopup[];
}

function hpBarClass(hp: number, maxHp: number): string {
  const pct = maxHp > 0 ? (hp / maxHp) * 100 : 0;
  if (pct <= 25) return 'bar-fill bar-hp danger';
  if (pct <= 50) return 'bar-fill bar-hp warn';
  return 'bar-fill bar-hp';
}

function intentStyleClass(type: BattleState['intent']['type']): string {
  if (type === 'loop') return 'boss-intent-pill intent-loop';
  if (type === 'heavy') return 'boss-intent-pill intent-heavy';
  return 'boss-intent-pill';
}

function intentPrefix(type: BattleState['intent']['type']): string {
  if (type === 'loop') return '🌀 Próxima intención:';
  if (type === 'heavy') return '💥 PRÓXIMA INTENCIÓN:';
  return '⚠️ Próxima intención:';
}

function streakBonusPreview(streak: number): number {
  if (streak >= 3) return 10;
  if (streak === 2) return 5;
  return 0;
}

export function CombatArena({
  alias,
  playerLevel,
  battle,
  playerAnim,
  bossAnim,
  popups,
}: CombatArenaProps) {
  const { player, boss, intent } = battle;
  const playerHpPct = Math.max(0, Math.round((player.hp / player.maxHp) * 100));
  const playerMpPct = Math.max(0, Math.round((player.mp / player.maxMp) * 100));
  const bossHpPct = Math.max(0, Math.round((boss.hp / boss.maxHp) * 100));

  const playerPopups = popups.filter((p) => p.target === 'player');
  const bossPopups = popups.filter((p) => p.target === 'boss');
  const currentStreakBonus = streakBonusPreview(player.streak);

  return (
    <div className="combat-arena">
      {/* Lado Jugador */}
      <div className="combatant-side">
        <div className="combat-hud-card">
          <div className="combat-name-row">
            <span>{alias}</span>
            <span className="player-lvl-tag">Nv.{playerLevel}</span>
          </div>

          <div className="bar-label">
            <span>HP</span>
            <span data-testid="combat-player-hp">
              {player.hp} / {player.maxHp}
            </span>
          </div>
          <div className="bar-track">
            <div
              className={hpBarClass(player.hp, player.maxHp)}
              style={{ width: `${playerHpPct}%` }}
            />
          </div>

          <div className="bar-label">
            <span>MP (+{player.mpRegen}/turno)</span>
            <span data-testid="combat-player-mp">
              {player.mp} / {player.maxMp}
            </span>
          </div>
          <div className="bar-track">
            <div
              className="bar-fill bar-mp"
              style={{ width: `${playerMpPct}%` }}
            />
          </div>

          <div className="status-badges" data-testid="combat-player-statuses">
            {player.infiniteLoop && (
              <span className="status-chip chip-loop">
                🌀 Bucle Infinito (-5 HP/turno)
              </span>
            )}
            {player.shieldActive && (
              <span className="status-chip chip-shield">
                🛡️ Try-Except (-60% daño)
              </span>
            )}
            {player.debuggerReady && (
              <span className="status-chip chip-debug">
                🔍 Debugger Listo (-2 opc.)
              </span>
            )}
            {player.streak >= 1 && (
              <span className="status-chip chip-streak">
                🔥 Racha x{player.streak}
                {currentStreakBonus > 0 ? ` (+${currentStreakBonus} daño)` : ''}
              </span>
            )}
          </div>
        </div>

        <div className="combat-sprite-stage">
          <div
            key={playerAnim.key}
            className={`combat-sprite ${playerAnim.cls}`.trim()}
          >
            <SpriteIcon sprite="player" label={alias} />
          </div>
          {playerPopups.map((popup) => (
            <div key={popup.id} className={`floating-num ${popup.kind}`}>
              {popup.text}
            </div>
          ))}
        </div>
      </div>

      {/* Lado Jefe */}
      <div className="combatant-side">
        <div
          className={intentStyleClass(intent.type)}
          data-testid="boss-intent-pill"
        >
          {intentPrefix(intent.type)} {intent.label}
          <span className="boss-intent-sub">
            🛡️ Con Escudo Try-Except: {intent.shieldedDamage} daño
          </span>
        </div>

        <div className="combat-hud-card">
          <div className="combat-name-row">
            <span className="boss-name-text" data-testid="combat-boss-name">
              {boss.name}
            </span>
            <span className="boss-fac-tag">{boss.fac}</span>
          </div>

          <div className="bar-label">
            <span>INTEGRIDAD</span>
            <span data-testid="combat-boss-hp">
              {boss.hp} / {boss.maxHp}
            </span>
          </div>
          <div className="bar-track">
            <div
              className={hpBarClass(boss.hp, boss.maxHp)}
              style={{ width: `${bossHpPct}%` }}
            />
          </div>
        </div>

        <div className="combat-sprite-stage">
          <div
            key={bossAnim.key}
            className={`combat-sprite ${bossAnim.cls}`.trim()}
          >
            <SpriteIcon sprite={boss.sprite} label={boss.name} />
          </div>
          {bossPopups.map((popup) => (
            <div key={popup.id} className={`floating-num ${popup.kind}`}>
              {popup.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
