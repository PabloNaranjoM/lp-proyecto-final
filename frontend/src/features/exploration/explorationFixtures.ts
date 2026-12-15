
import type { ZoneData } from '../../types/game';

// Datos simulados para las pruebas de exploración.
export function createZone(
  changes: Partial<ZoneData> = {}
): ZoneData {
  return {
    id: 'fcnm',
    name: 'FCNM',
    shortName: 'FCNM',
    theme: 'fcnm',
    topic: 'Variables y condicionales',
    description: 'Laboratorio de lógica.',
    objective: 'Habla con el guía.',
    unlocked: true,
    completed: false,
    hasBoss: true,
    spawn: { x: 5, y: 6 },
    matrix: [
      [1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,2,2,0,0,0,0,1],
      [1,0,0,0,0,2,2,0,0,0,0,1],
      [1,0,0,0,0,2,2,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,1,0,0,0,0,0,0,1],
      [1,1,1,1,1,3,3,1,1,1,1,1],
    ],
    entities: [
      {
        id: 'npc_fcnm_guide',
        type: 'npc',
        name: 'Ayudante Gauss',
        role: 'Guía FCNM',
        sprite: 'npc_fcnm',
        x: 6,
        y: 5,
        dialogues: [
          'Bienvenido al laboratorio.',
          'Recuerda utilizar == para comparar.',
        ],
      },
      {
        id: 'boss_fcnm_entity',
        type: 'boss',
        name: 'Dr. Var-Null',
        role: 'Jefe FCNM',
        sprite: 'boss_fcnm',
        x: 5,
        y: 2,
        dialogues: ['Demuestra tus conocimientos.'],
      },
    ],
    boss: {
      id: 'boss_fcnm',
      name: 'Dr. Var-Null',
      sprite: 'boss_fcnm',
      maxHp: 100,
      attackName: 'SyntaxError',
      baseDamage: 16,
    },
    npcsTalked: [],
    ...changes,
  };
}

// Estados iniciales de los cuatro destinos.
export function createCampusZones(): ZoneData[] {
  return [
    createZone({
      id: 'lago',
      name: 'El Lago ESPOL',
      shortName: 'El Lago',
      theme: 'lago',
      topic: 'Bienvenida',
      hasBoss: false,
      boss: null,
      entities: [],
    }),
    createZone(),
    createZone({
      id: 'fimcp',
      name: 'FIMCP',
      shortName: 'FIMCP',
      theme: 'fimcp',
      topic: 'Lazos for y while',
      unlocked: false,
      entities: [],
      boss: null,
    }),
    createZone({
      id: 'fiec',
      name: 'FIEC',
      shortName: 'FIEC',
      theme: 'fiec',
      topic: 'Listas y funciones',
      unlocked: false,
      entities: [],
      boss: null,
    }),
  ];
}
