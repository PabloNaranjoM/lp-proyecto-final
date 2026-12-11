import type { ZoneData } from '../../types/game';

/**
 * Contrato de props del módulo de Combate (RF01 y RF02 — Responsable: Pablo Naranjo).
 *
 * IMPORTANTE: Mantener esta interfaz estable para evitar conflictos en App.tsx.
 */
export interface CombatScreenProps {
  alias: string;
  playerLevel: number;
  zoneId: string;
  zones: ZoneData[];
  onToast: (msg: string) => void;
  onPlayerDataChanged: () => Promise<void>;
  onGoToMap: () => void;
  onGoToProfile: () => void;
  onReturnToZone: (zoneId: string) => void;
}

/**
 * PLACEHOLDER TEMPORAL DE REFERENCIA — Módulo Combate (RF01 y RF02).
 * Será reemplazado por la implementación completa en la rama feat/front-combate.
 */
export function CombatScreen({
  alias,
  zoneId,
  zones,
  onReturnToZone,
  onGoToMap,
}: CombatScreenProps) {
  const zone = zones.find((z) => z.id === zoneId);

  return (
    <section className="screen" aria-label="Combate táctico">
      <div className="stub-screen">
        <div className="rpg-box stub-card">
          <div className="stub-header">
            <h2>⚔️ Módulo de Combate — RF01 y RF02 (Pendiente)</h2>
            <span className="status-tag tag-warn">Responsable: Pablo Naranjo</span>
          </div>

          <div className="info-block">
            <h4>Contexto recibido desde App.tsx</h4>
            <p>
              Jugador: <strong>{alias}</strong> · Facultad seleccionada:{' '}
              <strong>{zone ? zone.name : zoneId}</strong>
            </p>
          </div>

          <div className="info-block">
            <h4>Qué debe implementar este módulo</h4>
            <p>
              Arena de combate por turnos conectada a{' '}
              <code>POST /api/combate/iniciar</code>,{' '}
              <code>GET /api/combate/retos</code> y{' '}
              <code>POST /api/combate/turno</code>: barras HP/MP, intención del
              jefe (ataque normal, Bucle Infinito y Ataque Cargado ×1.5), chips
              de estado y racha, 4 habilidades tácticas, MCQ con Debugger inline,
              Caza de Bugs por línea, retroalimentación educativa y modal de
              victoria/derrota.
            </p>
          </div>

          <div className="stub-actions">
            <button
              type="button"
              className="btn btn-cyan btn-sm"
              onClick={onGoToMap}
            >
              🗺️ Volver al Mapa
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onReturnToZone(zoneId)}
            >
              ↩ Volver a la sala
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
