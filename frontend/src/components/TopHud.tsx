interface TopHudProps {
  zoneLabel: string;
  alias: string;
  level: number;
  coins: number;
  inCombat: boolean;
  muted: boolean;
  onOpenMap: () => void;
  onOpenProfile: () => void;
  onToggleAudio: () => void;
  onBackToMenu: () => void;
}

export function TopHud({
  zoneLabel,
  alias,
  level,
  coins,
  inCombat,
  muted,
  onOpenMap,
  onOpenProfile,
  onToggleAudio,
  onBackToMenu,
}: TopHudProps) {
  return (
    <header className="top-hud">
      <div className="hud-left">
        <span className="hud-brand">⚔️ ESPOL QUEST</span>
        <span className="hud-zone-badge" data-testid="hud-zone-name">
          {zoneLabel}
        </span>
      </div>

      <div className="hud-center">
        <div className="hud-pill">
          👤 <strong data-testid="hud-alias">{alias}</strong>
        </div>
        <div className="hud-pill">
          ⭐ Nv.<strong data-testid="hud-level">{level}</strong>
        </div>
        <div className="hud-pill">
          🪙 <strong data-testid="hud-coins">{coins}</strong>
        </div>
      </div>

      <div className="hud-right">
        <button
          type="button"
          className="btn btn-cyan btn-sm"
          disabled={inCombat}
          onClick={onOpenMap}
          title="Mapa del Campus (Tecla M)"
        >
          🗺️ Mapa
        </button>
        <button
          type="button"
          className="btn btn-gold btn-sm"
          disabled={inCombat}
          onClick={onOpenProfile}
          title="Perfil y Mejoras (Tecla P)"
        >
          📊 Perfil
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onToggleAudio}
          title="Activar/Silenciar audio 8-bit"
          aria-label={muted ? 'Activar audio' : 'Silenciar audio'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={inCombat}
          onClick={onBackToMenu}
          title="Volver al Menú"
          aria-label="Volver al Menú"
        >
          🏠
        </button>
      </div>
    </header>
  );
}
