
// @vitest-environment jsdom

import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';

import { describe, expect, it, vi } from 'vitest';
import { CampusMapScreen } from './CampusMapScreen';
import { createCampusZones } from './explorationFixtures';

function renderMap(zones = createCampusZones()) {
  const props = {
    alias: 'HivorTest',
    zones,
    currentZoneId: 'lago',
    onZoneSelected: vi.fn().mockResolvedValue(undefined),
    onBackToRoom: vi.fn(),
    onToast: vi.fn(),
  };

  render(<CampusMapScreen {...props} />);

  return props;
}

describe('CampusMapScreen - RF03 y RF04', () => {
  it('muestra las cuatro zonas y el progreso del jugador', () => {
    const zones = createCampusZones();

    zones[1].completed = true;

    renderMap(zones);

    const sidebar = within(
      screen.getByRole('complementary')
    );

    expect(
      sidebar.getByRole('button', { name: /El Lago/i })
    ).toBeInTheDocument();

    expect(
      sidebar.getByRole('button', { name: /FCNM/i })
    ).toBeInTheDocument();

    expect(
      sidebar.getByRole('button', { name: /FIMCP/i })
    ).toBeInTheDocument();

    expect(
      sidebar.getByRole('button', { name: /FIEC/i })
    ).toBeInTheDocument();

    const progress = screen.getByRole('progressbar', {
      name: 'Progreso de facultades',
    });

    expect(progress).toHaveAttribute('value', '1');
    expect(progress).toHaveAttribute('max', '3');
  });

  it('impide viajar a una facultad bloqueada', () => {
    const props = renderMap();

    const sidebar = within(
      screen.getByRole('complementary')
    );

    fireEvent.click(
      sidebar.getByRole('button', { name: /FIMCP/i })
    );

    const travelButton = screen.getByRole('button', {
      name: 'Destino bloqueado',
    });

    expect(travelButton).toBeDisabled();

    fireEvent.click(travelButton);

    expect(props.onZoneSelected).not.toHaveBeenCalled();
  });

  it('permite viajar a una facultad disponible', async () => {
    const props = renderMap();

    const sidebar = within(
      screen.getByRole('complementary')
    );

    fireEvent.click(
      sidebar.getByRole('button', { name: /FCNM/i })
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Viajar a FCNM',
      })
    );

    await waitFor(() => {
      expect(props.onZoneSelected)
        .toHaveBeenCalledWith('fcnm');
    });
  });

  it('permite regresar a la sala actual', () => {
    const props = renderMap();

    fireEvent.click(
      screen.getByRole('button', {
        name: /Volver a la sala actual/i,
      })
    );

    expect(props.onBackToRoom)
      .toHaveBeenCalledTimes(1);
  });
});
