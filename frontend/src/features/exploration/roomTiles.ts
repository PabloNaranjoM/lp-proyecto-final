
import { getTileSvg } from '../../assets/tiles';
import type { ZoneTheme } from '../../types/game';

// Colores de los interiores según cada facultad.
const palettes = {
  fcnm: {
    floor: '#332949',
    alternate: '#41365c',
    wall: '#514268',
    accent: '#a78bfa',
    path: '#59437e',
  },
  fimcp: {
    floor: '#344654',
    alternate: '#415766',
    wall: '#647986',
    accent: '#38bdf8',
    path: '#253b49',
  },
  fiec: {
    floor: '#374151',
    alternate: '#4b5563',
    wall: '#9ca3af',
    accent: '#cbd5e1',
    path: '#253c40',
  },
};

function tileSvg(content: string): string {
  return `
    <svg viewBox="0 0 16 16"
         xmlns="http://www.w3.org/2000/svg"
         shape-rendering="crispEdges">
      ${content}
    </svg>
  `;
}

// Decoración de los obstáculos interiores.
function getFurniture(theme: ZoneTheme): string {
  switch (theme) {
    case 'fcnm':
      return `
        <rect x="1" y="6" width="14" height="8" fill="#80654e"/>
        <rect x="2" y="13" width="2" height="3" fill="#493829"/>
        <rect x="12" y="13" width="2" height="3" fill="#493829"/>

        <rect x="3" y="1" width="10" height="9" fill="#c4b5fd"/>
        <rect x="4" y="2" width="8" height="7" fill="#172e32"/>

        <path d="M5 4H8 M6 3V5 M9 6H11 M5 7H7"
              stroke="#d1fae5" stroke-width="1"/>

        <rect x="6" y="10" width="4" height="2" fill="#ddd6fe"/>
      `;

    case 'fimcp':
      return `
        <rect x="1" y="2" width="14" height="13" fill="#849ba6"/>
        <rect x="2" y="3" width="12" height="11" fill="#455b69"/>

        <rect x="5" y="3" width="6" height="10" fill="#b6cad3"/>
        <rect x="3" y="5" width="10" height="6" fill="#b6cad3"/>

        <rect x="5" y="5" width="6" height="6" fill="#263b49"/>
        <rect x="7" y="7" width="2" height="2" fill="#38bdf8"/>

        <rect x="12" y="12" width="2" height="2" fill="#4ade80"/>
      `;

    case 'fiec':
      return `
        <rect x="2" y="1" width="12" height="14" fill="#aeb7bf"/>
        <rect x="3" y="2" width="10" height="12" fill="#111827"/>

        <rect x="4" y="3" width="8" height="3" fill="#334155"/>
        <rect x="4" y="7" width="8" height="3" fill="#334155"/>
        <rect x="4" y="11" width="8" height="2" fill="#334155"/>

        <rect x="5" y="4" width="2" height="1" fill="#5eead4"/>
        <rect x="5" y="8" width="2" height="1" fill="#38bdf8"/>
        <rect x="5" y="11" width="2" height="1" fill="#4ade80"/>
      `;

    default:
      return '';
  }
}

export function getRoomTileSvg(
  theme: ZoneTheme,
  code: number,
  row: number,
  col: number
): string {
  // Se conservan El Lago y los portales originales.
  if (theme === 'lago' || code === 3) {
    return getTileSvg(theme, code, row, col);
  }

  const p = palettes[theme];

  // Muros y obstáculos.
  if (code === 1) {
    const isInterior =
      row > 0 && row < 7 && col > 0 && col < 11;

    if (isInterior) {
      return tileSvg(`
        <rect width="16" height="16" fill="${p.floor}"/>
        ${getFurniture(theme)}
      `);
    }

    return tileSvg(`
      <rect width="16" height="16" fill="${p.wall}"/>
      <rect width="16" height="3" fill="${p.accent}"/>
      <rect x="1" y="5" width="14" height="9"
            fill="${p.alternate}"/>
      <rect x="2" y="6" width="12" height="1"
            fill="${p.accent}" opacity=".3"/>
    `);
  }

  // Caminos decorativos; permiten caminar.
  if (code === 2) {
    let decoration = '';

    if (theme === 'fcnm') {
      decoration = `
        <rect x="1" y="1" width="14" height="14"
              fill="none" stroke="${p.accent}" opacity=".5"/>
        <path d="M6 8H10 M8 6V10"
              stroke="#c4b5fd" stroke-width="1"/>
      `;
    } else if (theme === 'fimcp') {
      decoration = `
        <rect x="1" y="1" width="2" height="14" fill="#38bdf8"/>
        <rect x="13" y="1" width="2" height="14" fill="#38bdf8"/>
        <path d="M4 4H12 M4 8H12 M4 12H12"
              stroke="#73909f" stroke-width="1"/>
      `;
    } else {
      decoration = `
        <path d="M0 8H8V0 M8 8V16 M8 8H16"
              stroke="#5eead4" opacity=".6" fill="none"/>
        <rect x="7" y="7" width="2" height="2" fill="#a7f3d0"/>
      `;
    }

    return tileSvg(`
      <rect width="16" height="16" fill="${p.path}"/>
      ${decoration}
    `);
  }

  // Piso normal con pequeñas variaciones de color.
  const floorColor =
    (row + col) % 2 === 0 ? p.floor : p.alternate;

  return tileSvg(`
    <rect width="16" height="16" fill="${floorColor}"/>
    <path d="M0 15H16 M15 0V16"
          stroke="#000000" opacity=".15"/>
  `);
}
