import type { ZoneTheme } from '../types/game';

interface IndoorPalette {
  floor: string;
  tile2: string;
  wall: string;
  wallTop: string;
  deco: string;
  accent: string;
}

const INDOOR_PALETTES: Record<Exclude<ZoneTheme, 'lago'>, IndoorPalette> = {
  fcnm: {
    floor: '#183059',
    tile2: '#1f3d70',
    wall: '#0c1b36',
    wallTop: '#3b82f6',
    deco: '#234a87',
    accent: '#60a5fa',
  },
  fimcp: {
    floor: '#262f40',
    tile2: '#2f3b52',
    wall: '#171d29',
    wallTop: '#f59e0b',
    deco: '#3d3326',
    accent: '#fbbf24',
  },
  fiec: {
    floor: '#121833',
    tile2: '#1a234a',
    wall: '#080c1f',
    wallTop: '#a855f7',
    deco: '#1b2b4d',
    accent: '#22d3ee',
  },
};

export function isLakeWaterTile(
  theme: ZoneTheme,
  code: number,
  row: number,
  col: number
): boolean {
  return (
    theme === 'lago' &&
    code === 1 &&
    row >= 1 &&
    row <= 3 &&
    col >= 2 &&
    col <= 9
  );
}

/**
 * Genera el SVG pixel-art (16x16) para cada celda de la matriz 12x8.
 * Códigos de matriz: 0 = piso, 1 = muro/obstáculo/agua, 2 = decoración caminable, 3 = puerta/portal.
 */
export function getTileSvg(
  theme: ZoneTheme,
  code: number,
  row: number,
  col: number
): string {
  if (code === 3) {
    return `
      <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
        <rect width="16" height="16" fill="#0f2547"/>
        <rect x="2" y="1" width="12" height="14" fill="#f5b700"/>
        <rect x="4" y="3" width="8" height="12" fill="#1e3a8a"/>
        <rect x="5" y="5" width="6" height="6" fill="#38bdf8"/>
        <rect x="10" y="9" width="2" height="2" fill="#fef08a"/>
      </svg>`;
  }

  if (theme === 'lago') {
    if (code === 1) {
      if (isLakeWaterTile(theme, code, row, col)) {
        return `
          <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
            <rect width="16" height="16" fill="#0284c7"/>
            <rect x="2" y="4" width="5" height="2" fill="#38bdf8"/>
            <rect x="9" y="10" width="5" height="2" fill="#7dd3fc"/>
            <rect x="4" y="12" width="3" height="1" fill="#0369a1"/>
          </svg>`;
      }
      return `
        <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
          <rect width="16" height="16" fill="#1b4332"/>
          <rect x="3" y="2" width="10" height="8" fill="#2d6a4f"/>
          <rect x="5" y="1" width="6" height="5" fill="#40916c"/>
          <rect x="6" y="10" width="4" height="5" fill="#6c4328"/>
        </svg>`;
    }
    if (code === 2) {
      return `
        <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
          <rect width="16" height="16" fill="#2d6a4f"/>
          <rect x="2" y="3" width="2" height="2" fill="#40916c"/>
          <rect x="10" y="9" width="2" height="2" fill="#40916c"/>
          <rect x="5" y="11" width="2" height="2" fill="#f5b700"/>
          <rect x="11" y="4" width="2" height="2" fill="#bae6fd"/>
        </svg>`;
    }
    return `
      <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
        <rect width="16" height="16" fill="#475569"/>
        <rect x="1" y="1" width="6" height="6" fill="#64748b"/>
        <rect x="9" y="1" width="6" height="6" fill="#526074"/>
        <rect x="1" y="9" width="6" height="6" fill="#526074"/>
        <rect x="9" y="9" width="6" height="6" fill="#64748b"/>
      </svg>`;
  }

  const p = INDOOR_PALETTES[theme] ?? INDOOR_PALETTES.fcnm;

  if (code === 1) {
    if (row > 0 && row < 7 && col > 0 && col < 11) {
      return `
        <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
          <rect width="16" height="16" fill="${p.floor}"/>
          <rect x="1" y="4" width="14" height="10" fill="#475569"/>
          <rect x="2" y="5" width="12" height="8" fill="#334155"/>
          <rect x="4" y="2" width="8" height="6" fill="#0f172a"/>
          <rect x="5" y="3" width="6" height="4" fill="${p.accent}"/>
          <rect x="6" y="9" width="4" height="2" fill="#cbd5e1"/>
        </svg>`;
    }
    return `
      <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
        <rect width="16" height="16" fill="${p.wall}"/>
        <rect x="0" y="0" width="16" height="4" fill="${p.wallTop}"/>
        <rect x="2" y="7" width="5" height="3" fill="#1e293b"/>
        <rect x="9" y="11" width="5" height="3" fill="#1e293b"/>
      </svg>`;
  }

  if (code === 2) {
    return `
      <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
        <rect width="16" height="16" fill="${p.deco}"/>
        <rect x="2" y="2" width="12" height="12" fill="none" stroke="${p.accent}" stroke-width="1" opacity="0.55"/>
        <rect x="7" y="7" width="2" height="2" fill="${p.accent}" opacity="0.7"/>
      </svg>`;
  }

  return `
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <rect width="16" height="16" fill="${p.floor}"/>
      <rect x="1" y="1" width="14" height="14" fill="${p.tile2}"/>
      <rect x="2" y="2" width="12" height="12" fill="${p.floor}"/>
    </svg>`;
}
