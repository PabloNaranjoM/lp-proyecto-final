import { type FormEvent, useEffect, useState } from 'react';
import { apiClient, ApiError } from '../../api/client';
import { soundEngine } from '../../audio/soundEngine';
import { SpriteIcon } from '../../components/SpriteIcon';
import type { HealthResponse } from '../../types/game';

const LAST_ALIAS_KEY = 'espol_quest_last_alias';

export interface MenuScreenProps {
  muted: boolean;
  onToggleAudio: () => void;
  onOpenControls: () => void;
  onLoginSuccess: (alias: string) => Promise<void>;
}

export function MenuScreen({
  muted,
  onToggleAudio,
  onOpenControls,
  onLoginSuccess,
}: MenuScreenProps) {
  const [alias, setAlias] = useState<string>(() => {
    try {
      return localStorage.getItem(LAST_ALIAS_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthOffline, setHealthOffline] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .checkHealth()
      .then((res) => {
        if (!active) return;
        setHealth(res);
        setHealthOffline(false);
      })
      .catch(() => {
        if (!active) return;
        setHealth(null);
        setHealthOffline(true);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = alias.trim();
    if (!cleaned) {
      soundEngine.play('bump');
      setError('Ingresa un alias politécnico para iniciar o continuar tu partida.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onLoginSuccess(cleaned);
      try {
        localStorage.setItem(LAST_ALIAS_KEY, cleaned);
      } catch {
        // Ignorar si localStorage está restringido
      }
      soundEngine.play('correct');
    } catch (err) {
      soundEngine.play('wrong');
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error inesperado al iniciar sesión.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="screen screen-menu" aria-label="Menú principal">
      <div className="menu-top-bar">
        <div
          className={`api-status-badge ${
            health ? 'online' : healthOffline ? 'offline' : ''
          }`}
          data-testid="api-status-badge"
        >
          {health
            ? `🟢 API PHP conectada (${health.database.zones} zonas · ${health.database.challenges} retos)`
            : healthOffline
              ? '🔴 API PHP sin conexión (ejecuta "composer start" en backend/)'
              : '⏳ Verificando conexión con API PHP...'}
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onToggleAudio}
        >
          {muted ? '🔇 Audio: OFF' : '🔊 Audio: ON'}
        </button>
      </div>

      <div className="rpg-box menu-card">
        <div className="menu-sprites-row">
          <SpriteIcon sprite="player" className="sprite-slot" label="Estudiante ESPOL" />
          <SpriteIcon sprite="boss_fcnm" className="sprite-slot" label="Dr. Var-Null" />
          <SpriteIcon sprite="boss_fimcp" className="sprite-slot" label="Kronos-Loop" />
          <SpriteIcon sprite="boss_fiec" className="sprite-slot" label="Hydra-Bug Core" />
        </div>

        <h1 className="menu-title">ESPOL QUEST</h1>
        <p className="menu-subtitle">
          Aventura Interactiva RPG para el Aprendizaje de Fundamentos de
          Programación en Python. Recorre el Campus Gustavo Galindo y derrota a
          los jefes de cada facultad.
        </p>

        <form className="menu-form" onSubmit={handleSubmit} noValidate>
          <label className="input-label" htmlFor="input-alias">
            INGRESA TU ALIAS POLITÉCNICO:
          </label>
          <input
            type="text"
            id="input-alias"
            className="pixel-input"
            maxLength={24}
            placeholder="Ej: Polito"
            autoComplete="off"
            value={alias}
            disabled={loading}
            onChange={(e) => {
              setAlias(e.target.value);
              if (error) setError(null);
            }}
          />

          <div className="menu-hint">
            Tu progreso se persiste en el servidor PHP + SQLite asociado a tu alias.
          </div>

          {error && (
            <div className="menu-error" role="alert">
              {error}
            </div>
          )}

          <div className="menu-actions">
            <button type="submit" className="btn btn-gold" disabled={loading}>
              {loading ? '⏳ Conectando...' : '▶ Iniciar / Continuar Aventura'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                soundEngine.play('click');
                onOpenControls();
              }}
            >
              🎮 Controles
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
