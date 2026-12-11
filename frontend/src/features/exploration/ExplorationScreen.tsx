import type { ZoneData } from '../../types/game';

/**
 * Contrato de props del Escenario 2D Caminable (RF03 y RF04 — Responsable: Hivor Araujo).
 *
 * IMPORTANTE: Mantener esta interfaz estable para no generar conflictos en App.tsx.
 */
export interface ExplorationScreenProps {
  alias: string;
  zone: ZoneData | null;
  zones: ZoneData[];
  onOpenMap: () => void;
  onOpenProfile: () => void;
  onStartCombat: (zoneId: string) => void;
  onTravelZone: (zoneId: string) => Promise<void>;
  onZonesUpdated: () => Promise<void>;
  onToast: (msg: string) => void;
}

/**
 * PLACEHOLDER TEMPORAL DE REFERENCIA — Pantalla 3: Escenario 2D 12x8 (RF03 / RF04).
 *
 * Hivor: reemplaza esta vista por la cuadrícula 12x8 en CSS Grid usando `zone.matrix`,
 * `getTileSvg` (src/assets/tiles.ts), `SpriteIcon` (src/components/SpriteIcon.tsx),
 * movimiento por teclado (WASD/Flechas) + D-Pad táctil, colisiones O(1),
 * cuadro de diálogo con efecto máquina de escribir (registrando NPCs con
 * `apiClient.interactWithNpc` + `onZonesUpdated`), portal (código 3 -> `onOpenMap`)
 * y reto al jefe (`onStartCombat(zone.id)`).
 *
 * Los botones temporales de abajo permiten a Pablo y Josué probar sus módulos
 * sin depender de que el mapa 2D esté terminado.
 */
export function ExplorationScreen({
  zone,
  zones,
  onOpenMap,
  onOpenProfile,
  onStartCombat,
  onTravelZone,
}: ExplorationScreenProps) {
  const facultyZones = zones.filter((z) => z.hasBoss);

  return (
    <section className="screen" aria-label="Exploración 2D">
      <div className="stub-screen">
        <div className="rpg-box stub-card">
          <div className="stub-header">
            <h2>🧭 Escenario 2D — {zone ? zone.name : 'Cargando zona...'}</h2>
            <span className="status-tag tag-warn">Responsable: Hivor Araujo</span>
          </div>

          {zone && (
            <div className="info-block">
              <h4>Datos ya recibidos del backend (GET /api/zonas)</h4>
              <p>
                <strong>Tema:</strong> {zone.topic}
                <br />
                <strong>Descripción:</strong> {zone.description}
                <br />
                <strong>Objetivo:</strong> {zone.objective}
                <br />
                <strong>Matriz:</strong> {zone.matrix.length}×
                {zone.matrix[0]?.length ?? 0} · <strong>Entidades:</strong>{' '}
                {zone.entities.map((e) => e.name).join(', ') || 'Ninguna'} ·{' '}
                <strong>NPCs hablados:</strong> {zone.npcsTalked.length}
              </p>
            </div>
          )}

          <div className="info-block">
            <h4>Accesos temporales de desarrollo (para no bloquear al equipo)</h4>
            <p style={{ marginBottom: '10px' }}>
              Mientras Hivor implementa la sala caminable 12×8, usa estos
              accesos rápidos para probar Combate (Pablo) o Perfil (Josué):
            </p>
            <div className="stub-actions">
              {facultyZones.map((fac) => (
                <button
                  key={fac.id}
                  type="button"
                  className="btn btn-gold btn-sm"
                  disabled={!fac.unlocked}
                  onClick={() => onStartCombat(fac.id)}
                >
                  ⚔️ Combate {fac.shortName}
                  {!fac.unlocked ? ' (🔒)' : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="stub-actions">
            <button
              type="button"
              className="btn btn-cyan btn-sm"
              onClick={onOpenMap}
            >
              🗺️ Abrir Mapa del Campus
            </button>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={onOpenProfile}
            >
              📊 Abrir Perfil y Mejoras
            </button>
            {zones
              .filter((z) => z.unlocked && z.id !== zone?.id)
              .map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => void onTravelZone(z.id)}
                >
                  Ir a {z.shortName}
                </button>
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}
