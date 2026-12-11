import type { ZoneData } from '../../types/game';

/**
 * Contrato de props del Mapa General del Campus (RF03 y RF04 — Responsable: Hivor Araujo).
 *
 * IMPORTANTE: Mantener esta interfaz estable para no generar conflictos en App.tsx.
 */
export interface CampusMapScreenProps {
  alias: string;
  zones: ZoneData[];
  currentZoneId: string;
  onZoneSelected: (zoneId: string) => Promise<void>;
  onBackToRoom: () => void;
  onToast: (msg: string) => void;
}

/**
 * PLACEHOLDER TEMPORAL DE REFERENCIA — Pantalla 2: Mapa del Campus ESPOL (RF03 / RF04).
 *
 * Hivor: reemplaza el contenido visual de este archivo por el plano interactivo SVG
 * del Campus Gustavo Galindo + lista lateral de zonas y botón "Volver a la sala actual",
 * reutilizando las props `zones`, `currentZoneId`, `onZoneSelected` y `onBackToRoom`.
 * Consulta docs/GUIA_AVANCE2.md para los detalles exactos.
 */
export function CampusMapScreen({
  zones,
  currentZoneId,
  onZoneSelected,
  onBackToRoom,
}: CampusMapScreenProps) {
  return (
    <section className="screen" aria-label="Mapa del Campus ESPOL">
      <div className="stub-screen">
        <div className="rpg-box stub-card">
          <div className="stub-header">
            <h2>🗺️ Mapa del Campus (Referencia temporal — RF03/RF04)</h2>
            <span className="status-tag tag-warn">Responsable: Hivor Araujo</span>
          </div>

          <div className="info-block">
            <h4>Qué reemplazar aquí</h4>
            <p>
              Reemplazar esta vista temporal por el mapa ilustrado SVG del Campus
              ESPOL con nodos clicables (<code>lago</code>, <code>fcnm</code>,{' '}
              <code>fimcp</code>, <code>fiec</code>) y el panel lateral con el
              estado de desbloqueo/completado. Los botones de abajo ya llaman a{' '}
              <code>POST /api/zonas/avance (travel)</code> para que el equipo
              pueda navegar mientras se implementa el mapa.
            </p>
          </div>

          <div className="stub-grid">
            {zones.map((zone) => {
              const isCurrent = zone.id === currentZoneId;
              return (
                <div
                  key={zone.id}
                  className={`stub-zone-tile ${isCurrent ? 'current' : ''} ${
                    !zone.unlocked ? 'locked' : ''
                  }`}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <strong>{zone.shortName}</strong>
                    <span
                      className={`status-tag ${
                        zone.completed
                          ? 'tag-done'
                          : zone.unlocked
                            ? 'tag-open'
                            : 'tag-lock'
                      }`}
                    >
                      {zone.completed
                        ? '★ Completada'
                        : zone.unlocked
                          ? isCurrent
                            ? 'Actual'
                            : 'Abierta'
                          : '🔒 Bloqueada'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    {zone.topic}
                  </p>
                  <button
                    type="button"
                    className="btn btn-cyan btn-sm"
                    disabled={!zone.unlocked}
                    onClick={() => void onZoneSelected(zone.id)}
                  >
                    {isCurrent ? 'Entrar a esta sala' : `Viajar a ${zone.shortName}`}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="stub-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onBackToRoom}
            >
              ↩ Volver a la sala actual
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
