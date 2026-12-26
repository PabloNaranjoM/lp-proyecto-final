
// @vitest-environment jsdom

import {
  fireEvent,
  render,
  screen,
} from '@testing-library/react';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { apiClient } from '../../api/client';
import { ExplorationScreen } from './ExplorationScreen';
import { createZone } from './explorationFixtures';

// Simulamos la API para no modificar partidas reales.
vi.mock('../../api/client', () => ({
  apiClient: {
    interactWithNpc: vi.fn(),
  },
}));

// No necesitamos reproducir sonidos durante las pruebas.
vi.mock('../../audio/soundEngine', () => ({
  soundEngine: {
    play: vi.fn(),
  },
}));

vi.mock('../../components/SpriteIcon', () => ({
  SpriteIcon: ({ sprite }: { sprite: string }) => (
    <span data-testid={`sprite-${sprite}`} />
  ),
}));

function renderRoom(zone = createZone()) {
  const props = {
    alias: 'HivorTest',
    zone,
    onOpenMap: vi.fn(),
    onStartCombat: vi.fn(),
    onZonesUpdated: vi.fn().mockResolvedValue(undefined),
    onToast: vi.fn(),
  };

  render(<ExplorationScreen {...props} />);

  return props;
}

function expectPosition(x: number, y: number) {
  const player = screen.getByTestId('room-player');

  expect(player).toHaveAttribute('data-x', String(x));
  expect(player).toHaveAttribute('data-y', String(y));
}

describe('ExplorationScreen - RF03 y RF04', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Simulamos la preferencia de movimiento reducido
    // para mostrar el diálogo completo durante los tests.
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
    })));

    vi.mocked(apiClient.interactWithNpc)
      .mockResolvedValue({
        ok: true,
        duplicated: false,
        message: 'Interacción registrada.',
        npcsTalked: ['npc_fcnm_guide'],
        coinsGained: 20,
        xpGained: 10,
      });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renderiza 96 casillas y permite mover al jugador', () => {
    renderRoom();

    const grid = screen.getByTestId('room-grid');

    expect(
      grid.querySelectorAll('.room-cell')
    ).toHaveLength(96);

    expectPosition(5, 6);

    fireEvent.keyDown(document.body, {
      key: 'w',
    });

    expectPosition(5, 5);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Mover izquierda',
      })
    );

    expectPosition(4, 5);
  });

  it('impide atravesar obstáculos y personajes', () => {
    renderRoom();

    // Hay un obstáculo a la izquierda del jugador.
    fireEvent.keyDown(document.body, {
      key: 'ArrowLeft',
    });

    expectPosition(5, 6);

    // Nos desplazamos hacia la derecha.
    fireEvent.keyDown(document.body, {
      key: 'ArrowRight',
    });

    expectPosition(6, 6);

    // El NPC ocupa la casilla superior.
    fireEvent.keyDown(document.body, {
      key: 'ArrowUp',
    });

    expectPosition(6, 6);
  });

  it('no permite hablar con un NPC que está lejos', () => {
    const props = renderRoom();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Interactuar con Ayudante Gauss',
      })
    );

    expect(apiClient.interactWithNpc)
      .not.toHaveBeenCalled();

    expect(props.onToast).toHaveBeenCalledWith(
      'Acércate al personaje para interactuar.'
    );

    expect(
      screen.queryByRole('dialog')
    ).not.toBeInTheDocument();
  });

  it('permite conversar con un NPC cercano y registrar la interacción', async () => {
    const props = renderRoom();

    fireEvent.keyDown(document.body, {
      key: 'ArrowUp',
    });

    expectPosition(5, 5);

    expect(
      screen.getByRole('button', {
        name: 'Interactuar con Ayudante Gauss',
      })
    ).toHaveClass('entity-nearby');

    expect(
      screen.getByRole('button', {
        name: 'Hablar con Ayudante Gauss',
      })
    ).toBeInTheDocument();

    fireEvent.keyDown(document.body, {
      key: ' ',
    });

    expect(
      await screen.findByRole('dialog', {
        name: 'Diálogo con Ayudante Gauss',
      })
    ).toBeInTheDocument();

    expect(apiClient.interactWithNpc)
      .toHaveBeenCalledWith(
        'HivorTest',
        'fcnm',
        'npc_fcnm_guide'
      );

    expect(props.onZonesUpdated)
      .toHaveBeenCalledTimes(1);

    expect(
      await screen.findByText(
        'Bienvenido al laboratorio.'
      )
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: /Siguiente/i,
      })
    );

    expect(
      await screen.findByText(
        'Recuerda utilizar == para comparar.'
      )
    ).toBeInTheDocument();
  });

  it('abre el mapa cuando el jugador pisa un portal', () => {
    const props = renderRoom();

    fireEvent.keyDown(document.body, {
      key: 'ArrowDown',
    });

    expect(props.onOpenMap)
      .toHaveBeenCalledTimes(1);
  });

  it('permite iniciar el combate después del diálogo con el jefe', async () => {
    const zone = createZone({
      spawn: { x: 5, y: 3 },
    });

    const props = renderRoom(zone);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Desafiar a Dr. Var-Null',
      })
    );

    expect(
      await screen.findByText(
        'Demuestra tus conocimientos.'
      )
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Iniciar combate',
      })
    );

    expect(props.onStartCombat)
      .toHaveBeenCalledWith('fcnm');
  });

  it('permite repetir el combate en modo práctica cuando la facultad está completada', async () => {
    const zone = createZone({
      spawn: { x: 5, y: 3 },
      completed: true,
    });

    const props = renderRoom(zone);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Practicar contra Dr. Var-Null',
      })
    );

    expect(
      await screen.findByText(/Modo práctica/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Practicar combate',
      })
    );

    expect(props.onStartCombat)
      .toHaveBeenCalledWith('fcnm');
  });
});
