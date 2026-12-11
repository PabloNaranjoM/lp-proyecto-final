import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { MenuScreen } from './MenuScreen';

describe('MenuScreen (Pantalla 1 — Base compartida)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('muestra error de validación si el alias está vacío', async () => {
    vi.spyOn(apiClient, 'checkHealth').mockResolvedValueOnce({
      ok: true,
      service: 'ESPOL Quest Backend API',
      phpVersion: '8.4.28',
      database: { connected: true, zones: 4, challenges: 21 },
    });

    const onLoginSuccess = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <MenuScreen
        muted={false}
        onToggleAudio={vi.fn()}
        onOpenControls={vi.fn()}
        onLoginSuccess={onLoginSuccess}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('api-status-badge')).toHaveTextContent(
        '4 zonas · 21 retos'
      );
    });

    await user.click(
      screen.getByRole('button', { name: /Iniciar \/ Continuar Aventura/i })
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      /Ingresa un alias politécnico/i
    );
    expect(onLoginSuccess).not.toHaveBeenCalled();
  });

  it('envía el alias limpio al iniciar aventura y guarda último alias', async () => {
    vi.spyOn(apiClient, 'checkHealth').mockResolvedValueOnce({
      ok: true,
      service: 'ESPOL Quest Backend API',
      phpVersion: '8.4.28',
      database: { connected: true, zones: 4, challenges: 21 },
    });

    const onLoginSuccess = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <MenuScreen
        muted={false}
        onToggleAudio={vi.fn()}
        onOpenControls={vi.fn()}
        onLoginSuccess={onLoginSuccess}
      />
    );

    await user.type(screen.getByLabelText(/INGRESA TU ALIAS/i), '  Polito  ');
    await user.click(
      screen.getByRole('button', { name: /Iniciar \/ Continuar Aventura/i })
    );

    await waitFor(() => {
      expect(onLoginSuccess).toHaveBeenCalledWith('Polito');
    });
    expect(localStorage.getItem('espol_quest_last_alias')).toBe('Polito');
  });
});
