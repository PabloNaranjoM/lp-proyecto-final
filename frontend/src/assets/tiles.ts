import type { ZoneTheme } from '../types/game';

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
 * Genera el SVG pixel-art (16x16) para los portales y el entorno de El Lago.
 * Los interiores de facultades (FCNM, FIMCP, FIEC) se gestionan en roomTiles.ts.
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
