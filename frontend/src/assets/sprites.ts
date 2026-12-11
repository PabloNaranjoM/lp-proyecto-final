import type { SpriteId } from '../types/game';

export const SPRITE_SVGS: Record<SpriteId, string> = {
  player: `
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="1" width="8" height="2" fill="#003366"/>
      <rect x="3" y="3" width="10" height="2" fill="#22b8cf"/>
      <rect x="4" y="5" width="8" height="4" fill="#ffdbac"/>
      <rect x="5" y="6" width="2" height="2" fill="#0b132b"/>
      <rect x="9" y="6" width="2" height="2" fill="#0b132b"/>
      <rect x="3" y="9" width="10" height="4" fill="#1c54b2"/>
      <rect x="6" y="9" width="4" height="4" fill="#f5b700"/>
      <rect x="2" y="9" width="1" height="3" fill="#ffdbac"/>
      <rect x="13" y="9" width="1" height="3" fill="#ffdbac"/>
      <rect x="4" y="13" width="3" height="2" fill="#1e293b"/>
      <rect x="9" y="13" width="3" height="2" fill="#1e293b"/>
      <rect x="4" y="15" width="3" height="1" fill="#e2e8f0"/>
      <rect x="9" y="15" width="3" height="1" fill="#e2e8f0"/>
    </svg>`,
  npc_lago: `
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="1" width="8" height="3" fill="#5c3a21"/>
      <rect x="3" y="3" width="2" height="4" fill="#5c3a21"/>
      <rect x="11" y="3" width="2" height="4" fill="#5c3a21"/>
      <rect x="5" y="4" width="6" height="4" fill="#ffd8b1"/>
      <rect x="5" y="5" width="2" height="2" fill="#0f172a"/>
      <rect x="9" y="5" width="2" height="2" fill="#0f172a"/>
      <rect x="7" y="5" width="2" height="1" fill="#38bdf8"/>
      <rect x="4" y="8" width="8" height="5" fill="#0ea5e9"/>
      <rect x="6" y="9" width="4" height="2" fill="#fef08a"/>
      <rect x="5" y="13" width="2" height="3" fill="#1e293b"/>
      <rect x="9" y="13" width="2" height="3" fill="#1e293b"/>
    </svg>`,
  npc_fcnm: `
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="1" width="8" height="3" fill="#cbd5e1"/>
      <rect x="4" y="4" width="8" height="4" fill="#ffdbac"/>
      <rect x="5" y="5" width="2" height="2" fill="#0284c7"/>
      <rect x="9" y="5" width="2" height="2" fill="#0284c7"/>
      <rect x="3" y="8" width="10" height="5" fill="#f8fafc"/>
      <rect x="7" y="8" width="2" height="5" fill="#1d4ed8"/>
      <rect x="5" y="13" width="2" height="3" fill="#334155"/>
      <rect x="9" y="13" width="2" height="3" fill="#334155"/>
    </svg>`,
  npc_fimcp: `
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="1" width="10" height="3" fill="#f59e0b"/>
      <rect x="2" y="3" width="12" height="1" fill="#d97706"/>
      <rect x="4" y="4" width="8" height="4" fill="#f1c27d"/>
      <rect x="5" y="5" width="2" height="2" fill="#111827"/>
      <rect x="9" y="5" width="2" height="2" fill="#111827"/>
      <rect x="3" y="8" width="10" height="5" fill="#334155"/>
      <rect x="5" y="9" width="6" height="3" fill="#f59e0b"/>
      <rect x="4" y="13" width="3" height="3" fill="#0f172a"/>
      <rect x="9" y="13" width="3" height="3" fill="#0f172a"/>
    </svg>`,
  npc_fiec: `
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="1" width="8" height="3" fill="#1e1b4b"/>
      <rect x="2" y="3" width="2" height="4" fill="#22d3ee"/>
      <rect x="12" y="3" width="2" height="4" fill="#22d3ee"/>
      <rect x="4" y="4" width="8" height="4" fill="#ffdbac"/>
      <rect x="5" y="5" width="2" height="2" fill="#0f172a"/>
      <rect x="9" y="5" width="2" height="2" fill="#0f172a"/>
      <rect x="3" y="8" width="10" height="5" fill="#0f172a"/>
      <rect x="5" y="9" width="6" height="3" fill="#10b981"/>
      <rect x="5" y="13" width="2" height="3" fill="#1e293b"/>
      <rect x="9" y="13" width="2" height="3" fill="#1e293b"/>
    </svg>`,
  boss_fcnm: `
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="0" width="4" height="2" fill="#38bdf8"/>
      <rect x="3" y="2" width="10" height="5" fill="#1e3a8a"/>
      <rect x="4" y="3" width="8" height="3" fill="#0f172a"/>
      <rect x="5" y="4" width="2" height="2" fill="#f43f5e"/>
      <rect x="9" y="4" width="2" height="2" fill="#f43f5e"/>
      <rect x="2" y="7" width="12" height="5" fill="#1d4ed8"/>
      <rect x="5" y="8" width="6" height="3" fill="#f5b700"/>
      <rect x="6" y="9" width="4" height="1" fill="#0f172a"/>
      <rect x="1" y="8" width="2" height="4" fill="#60a5fa"/>
      <rect x="13" y="8" width="2" height="4" fill="#60a5fa"/>
      <rect x="4" y="12" width="3" height="3" fill="#0f172a"/>
      <rect x="9" y="12" width="3" height="3" fill="#0f172a"/>
    </svg>`,
  boss_fimcp: `
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="0" width="2" height="2" fill="#f59e0b"/>
      <rect x="9" y="0" width="2" height="2" fill="#f59e0b"/>
      <rect x="3" y="2" width="10" height="5" fill="#475569"/>
      <rect x="4" y="3" width="8" height="3" fill="#0f172a"/>
      <rect x="5" y="4" width="6" height="1" fill="#fb923c"/>
      <rect x="2" y="7" width="12" height="6" fill="#64748b"/>
      <rect x="5" y="8" width="6" height="4" fill="#ea580c"/>
      <rect x="7" y="9" width="2" height="2" fill="#fef08a"/>
      <rect x="0" y="7" width="2" height="5" fill="#f59e0b"/>
      <rect x="14" y="7" width="2" height="5" fill="#f59e0b"/>
      <rect x="3" y="13" width="4" height="3" fill="#1e293b"/>
      <rect x="9" y="13" width="4" height="3" fill="#1e293b"/>
    </svg>`,
  boss_fiec: `
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="1" width="3" height="3" fill="#c026d3"/>
      <rect x="11" y="1" width="3" height="3" fill="#c026d3"/>
      <rect x="4" y="2" width="8" height="5" fill="#312e81"/>
      <rect x="5" y="4" width="2" height="2" fill="#22d3ee"/>
      <rect x="9" y="4" width="2" height="2" fill="#22d3ee"/>
      <rect x="2" y="7" width="12" height="5" fill="#581c87"/>
      <rect x="4" y="8" width="8" height="3" fill="#0f172a"/>
      <rect x="5" y="9" width="2" height="1" fill="#4ade80"/>
      <rect x="9" y="9" width="2" height="1" fill="#f43f5e"/>
      <rect x="1" y="9" width="2" height="4" fill="#a855f7"/>
      <rect x="13" y="9" width="2" height="4" fill="#a855f7"/>
      <rect x="4" y="12" width="2" height="4" fill="#38bdf8"/>
      <rect x="7" y="12" width="2" height="3" fill="#c026d3"/>
      <rect x="10" y="12" width="2" height="4" fill="#38bdf8"/>
    </svg>`,
};

export function getSpriteSvg(sprite: string): string {
  if (sprite in SPRITE_SVGS) {
    return SPRITE_SVGS[sprite as SpriteId];
  }
  return SPRITE_SVGS.player;
}
