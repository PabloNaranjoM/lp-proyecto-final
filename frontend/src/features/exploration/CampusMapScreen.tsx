
import { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import type { ZoneData } from '../../types/game';
import './CampusMapScreen.css';

export interface CampusMapScreenProps {
  alias: string;
  zones: ZoneData[];
  currentZoneId: string;
  onZoneSelected: (zoneId: string) => Promise<void>;
  onBackToRoom: () => void;
  onToast: (msg: string) => void;
}

// Posiciones de las zonas dentro del mapa ilustrado.
const locations: Record<string, { x: number; y: number; color: string }> = {
  lago: { x: 300, y: 240, color: '#22b8cf' },
  fcnm: { x: 120, y: 110, color: '#a78bfa' },
  fimcp: { x: 475, y: 100, color: '#38bdf8' },
  fiec: { x: 480, y: 330, color: '#cbd5e1' },
};

const trees = [
  [35, 40], [85, 45], [220, 55], [300, 45],
  [375, 65], [555, 40], [40, 190], [90, 235],
  [210, 345], [55, 350], [125, 365], [320, 365],
  [390, 220], [550, 215], [565, 365],
];

function getZoneStatus(zone: ZoneData, currentZoneId: string) {
  if (zone.completed) return 'Completada';
  if (zone.id === currentZoneId) return 'Zona actual';
  if (zone.unlocked) return 'Disponible';
  return 'Bloqueada';
}

export function CampusMapScreen({
  alias,
  zones,
  currentZoneId,
  onZoneSelected,
  onBackToRoom,
  onToast,
}: CampusMapScreenProps) {
  const [selectedId, setSelectedId] = useState(currentZoneId);
  const [traveling, setTraveling] = useState(false);

  const selectedZone =
    zones.find((zone) => zone.id === selectedId) ??
    zones.find((zone) => zone.id === currentZoneId) ??
    zones[0];

  const faculties = zones.filter((zone) => zone.hasBoss);

  const completedCount = faculties.filter(
    (zone) => zone.completed
  ).length;

  // El viaje se realiza mediante la API conectada en App.tsx.
  async function handleTravel() {
    if (!selectedZone || traveling) return;

    if (!selectedZone.unlocked) {
      onToast('Esta facultad todavía está bloqueada.');
      return;
    }

    setTraveling(true);

    try {
      await onZoneSelected(selectedZone.id);
    } catch {
      onToast('No se pudo realizar el viaje.');
    } finally {
      setTraveling(false);
    }
  }

  return (
    <section
      className="screen campus-screen"
      aria-label="Mapa del Campus ESPOL"
    >
      <header className="campus-header">
        <div>
          <h2>MAPA DEL CAMPUS</h2>
          <p>Campus Gustavo Galindo · {alias}</p>
        </div>

        <div className="campus-progress">
          <span>Facultades completadas</span>
          <strong>{completedCount}/{faculties.length}</strong>

          <progress
            value={completedCount}
            max={faculties.length || 1}
            aria-label="Progreso de facultades"
          />
        </div>
      </header>

      <div className="campus-layout">
        <div className="rpg-box campus-map-panel">
          <div className="campus-map-heading">
            <span>EXPLORA EL CAMPUS</span>
            <span>Selecciona un destino</span>
          </div>

          <div className="campus-map-canvas">
            <svg
              viewBox="0 0 600 400"
              className="campus-landscape"
              aria-hidden="true"
            >
              <rect width="600" height="400" fill="#183d30" />

              {/* Áreas verdes */}
              <rect x="10" y="10" width="180" height="65" fill="#22533b" />
              <rect x="350" y="10" width="235" height="65" fill="#22533b" />
              <rect x="15" y="280" width="180" height="105" fill="#22533b" />

              {/* Caminos del campus */}
              <path
                d="M120 110 L300 190 L475 100 M300 190 L300 240 L480 330"
                stroke="#12291f"
                strokeWidth="30"
                fill="none"
              />

              <path
                d="M120 110 L300 190 L475 100 M300 190 L300 240 L480 330"
                stroke="#a69673"
                strokeWidth="19"
                fill="none"
              />

              <path
                d="M120 110 L300 190 L475 100 M300 190 L300 240 L480 330"
                stroke="#e5d4ad"
                strokeWidth="2"
                strokeDasharray="7 9"
                fill="none"
              />

              {/* Lago */}
              <path
                d="M205 205 L245 175 H330 L365 210 V265 L330 295 H240 L195 260Z"
                fill="#207ba8"
                stroke="#68c5dc"
                strokeWidth="5"
              />

              {[0, 1, 2, 3, 4].map((line) => (
                <path
                  key={line}
                  className="campus-water"
                  d={`M${225 + line * 24} ${220 + (line % 2) * 24} h18`}
                  stroke="#8ad8ed"
                  strokeWidth="3"
                />
              ))}

              {/* Árboles decorativos */}
              {trees.map(([x, y], index) => (
                <g key={index}>
                  <rect x={x - 3} y={y} width="7" height="18" fill="#795438" />
                  <rect x={x - 13} y={y - 14} width="26" height="23" fill="#276749" />
                  <rect x={x - 8} y={y - 21} width="16" height="20" fill="#40916c" />
                </g>
              ))}

              {/* Edificios de las facultades */}
              
              {/* FCNM - Edificio 9A */}
              <g transform="translate(120, 110)">
                {/* Base y sombra */}
                <rect x="-64" y="13" width="128" height="12" fill="#10291f" />
                <rect x="-60" y="8" width="120" height="12" fill="#9ca3af" />

                {/* Fachada */}
                <rect x="-58" y="-59" width="116" height="70" fill="#e5e3dc" />
                <rect x="-64" y="-66" width="128" height="12" fill="#a8a9ad" />
                <rect x="-64" y="-66" width="128" height="3" fill="#d1d5db" />

                {/* Ventanales */}
                <rect x="-52" y="-48" width="51" height="56" fill="#23465e" />

                {[-52, -35, -18, -1].map((x) => (
                  <path key={x} d={`M${x} -48 V8`} stroke="#dbe3e9" strokeWidth="2" />
                ))}

                {[-48, -30, -12, 8].map((y) => (
                  <path key={y} d={`M-52 ${y} H-1`} stroke="#dbe3e9" strokeWidth="2" />
                ))}

                {/* Reflejos del vidrio */}
                <path d="M-49 -45 L-35 -45 L-49 -31Z" fill="#6699b8" />

                {/* Entrada */}
                <rect x="-36" y="-8" width="20" height="19" fill="#142d40" stroke="#ffffff" />
                <path d="M-26 -8 V11" stroke="#b9c6ce" />

                {/* Identificación de la facultad */}
                <text x="28" y="-21" fontSize="11" textAnchor="middle" fontWeight="bold" fill="#374151">
                  FCNM
                </text>

                <rect x="42" y="-61" width="21" height="18" rx="2" fill="#8055b5" />

                <text x="52" y="-49" fontSize="10" textAnchor="middle" fontWeight="bold" fill="#ffffff">
                  9A
                </text>

                {/* Escaleras */}
                <rect x="-42" y="11" width="38" height="4" fill="#bfc3c5" />
                <rect x="-47" y="15" width="48" height="4" fill="#d1d5db" />
                <rect x="-52" y="19" width="58" height="4" fill="#a8a9ad" />
              </g>

              {/* FIMCP - Edificio 12A */}
              <g transform="translate(475, 100)">
                {/* Base */}
                <rect x="-66" y="13" width="132" height="13" fill="#10291f" />
                <rect x="-62" y="8" width="124" height="13" fill="#9ca3af" />

                {/* Estructura angular */}
                <rect x="-58" y="-52" width="69" height="64" fill="#e8e7e0" />
                <rect x="11" y="-67" width="49" height="79" fill="#d1d5d4" />

                {/* Techos */}
                <rect x="-64" y="-59" width="77" height="9" fill="#a8adaf" />
                <rect x="8" y="-73" width="56" height="10" fill="#b5b9b9" />

                {/* Ventanales frontales */}
                <rect x="-52" y="-43" width="58" height="23" fill="#397da1" />
                <rect x="17" y="-57" width="37" height="37" fill="#28536c" />

                {[-38, -24, -10].map((x) => (
                  <path key={x} d={`M${x} -43 V-20`} stroke="#e2e8f0" strokeWidth="2" />
                ))}

                <path d="M29 -57 V-20 M42 -57 V-20" stroke="#e2e8f0" strokeWidth="2" />

                {/* Franja de la entrada */}
                <rect x="-62" y="-15" width="126" height="14" fill="#f1f1eb" />

                <text x="0" y="-5" fontSize="11" textAnchor="middle" fontWeight="bold" fill="#374151">
                  FIMCP
                </text>

                {/* Identificación 12A */}
                <rect x="-58" y="-55" width="24" height="17" rx="2" fill="#0284c7" />

                <text x="-46" y="-43" fontSize="9" textAnchor="middle" fontWeight="bold" fill="#ffffff">
                  12A
                </text>

                {/* Puerta y rampa */}
                <rect x="22" y="-1" width="30" height="15" fill="#204b59" stroke="#d1d5db" />
                <path d="M37 -1 V14" stroke="#a8c4ce" />
                <path d="M-60 22 L20 8 L20 15 L-60 29Z" fill="#dce0df" />
                <path d="M-60 19 L20 5" stroke="#64748b" strokeWidth="2" />
              </g>

              {/* FIEC - Edificio con mural frontal */}
              <g transform="translate(480, 330)">
                {/* Base */}
                <rect x="-68" y="14" width="136" height="14" fill="#10291f" />
                <rect x="-64" y="10" width="128" height="13" fill="#9ca3af" />

                {/* Alas laterales */}
                <rect x="-64" y="-48" width="128" height="60" fill="#bfc2bc" />
                <rect x="-48" y="-54" width="96" height="65" fill="#d0d2ca" />

                {/* Torre central */}
                <rect x="-23" y="-78" width="46" height="90" fill="#dedfd7" />
                <rect x="18" y="-78" width="5" height="65" fill="#b0b4b0" />

                {/* Ventanas verticales */}
                <rect x="-15" y="-62" width="6" height="23" fill="#81818d" />
                <rect x="-15" y="-34" width="6" height="10" fill="#81818d" />
                <rect x="49" y="-36" width="9" height="12" fill="#7b8790" />

                {/* Mural artístico */}
                <rect x="-64" y="-18" width="128" height="17" fill="#e9dfd0" />

                <path
                  d="M-64 -17 L-43 -3 L-20 -17 L0 -3 L22 -17 L43 -3 L64 -17"
                  fill="none"
                  stroke="#495b86"
                  strokeWidth="5"
                />

                <path
                  d="M-64 -3 L-43 -16 L-20 -3 L0 -16 L22 -3 L43 -16 L64 -3"
                  fill="none"
                  stroke="#d28d62"
                  strokeWidth="3"
                />

                <circle cx="-44" cy="-11" r="4" fill="#dfa748" />
                <circle cx="43" cy="-9" r="4" fill="#417b83" />

                {/* Nombre de la facultad */}
                <rect x="-18" y="-17" width="36" height="14" fill="#e9dfd0" />

                <text x="0" y="-6" fontSize="11" textAnchor="middle" fontWeight="bold" fill="#374151">
                  FIEC
                </text>

                {/* Entrada principal */}
                <rect x="-30" y="-1" width="60" height="15" fill="#293d49" />
                <path d="M-15 -1 V14 M0 -1 V14 M15 -1 V14" stroke="#aab8c0" strokeWidth="2" />

                {/* Escaleras */}
                <rect x="-35" y="14" width="70" height="4" fill="#bfc4c7" />
                <rect x="-40" y="18" width="80" height="4" fill="#e2e5e7" />
                <rect x="-45" y="22" width="90" height="4" fill="#9ca3af" />
              </g>
            </svg>

            {/* Los botones utilizan las zonas recibidas del backend. */}
            {zones.map((zone) => {
              const location = locations[zone.id];

              if (!location) return null;

              const isCurrent = zone.id === currentZoneId;
              const isSelected = zone.id === selectedZone?.id;

              return (
                <button
                  key={zone.id}
                  type="button"
                  className={[
                    'campus-node',
                    zone.unlocked ? 'available' : 'locked',
                    zone.completed ? 'completed' : '',
                    isSelected ? 'selected' : '',
                  ].join(' ')}
                  style={{
                    left: `${(location.x / 600) * 100}%`,
                    top: `${((location.y + (zone.id === 'lago' ? 0 : 37)) / 400) * 100}%`,
                    borderColor: isSelected ? '#f5b700' : location.color,
                  }}
                  aria-pressed={isSelected}
                  disabled={traveling}
                  onClick={() => {
                    soundEngine.play(zone.unlocked ? 'click' : 'bump');
                    setSelectedId(zone.id);
                  }}
                >
                  {zone.completed ? '★ ' : !zone.unlocked ? '🔒 ' : ''}
                  {zone.shortName}
                  {isCurrent && <small>Estás aquí</small>}
                </button>
              );
            })}
          </div>

          <div className="campus-legend">
            <span>Disponible</span>
            <span>🔒 Bloqueada</span>
            <span>★ Completada</span>
            <span>Estás aquí</span>
          </div>
        </div>

        <aside className="rpg-box campus-sidebar">
          <h3>DESTINOS</h3>

          <div className="campus-zone-list">
            {zones.map((zone) => (
              <button
                key={zone.id}
                type="button"
                className={[
                  'campus-zone-option',
                  zone.id === selectedZone?.id ? 'selected' : '',
                ].join(' ')}
                aria-pressed={zone.id === selectedZone?.id}
                disabled={traveling}
                onClick={() => {
                  soundEngine.play(zone.unlocked ? 'click' : 'bump');
                  setSelectedId(zone.id);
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
                  {getZoneStatus(zone, currentZoneId)}
                </span>

                <small>{zone.topic}</small>
              </button>
            ))}
          </div>

          {selectedZone && (
            <div className="info-block campus-detail">
              <h4>{selectedZone.name}</h4>
              <p>{selectedZone.description}</p>
              <p className="campus-objective">
                <strong>Objetivo:</strong> {selectedZone.objective}
              </p>

              {!selectedZone.unlocked && (
                <p className="campus-lock-message">
                  🔒 Completa la facultad anterior para desbloquear este destino.
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            className="btn btn-gold"
            disabled={!selectedZone?.unlocked || traveling}
            onClick={() => void handleTravel()}
          >
            {traveling
              ? 'Viajando...'
              : !selectedZone?.unlocked
                ? 'Destino bloqueado'
                : selectedZone.id === currentZoneId
                  ? 'Entrar a la sala'
                  : `Viajar a ${selectedZone.shortName}`}
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={traveling}
            onClick={onBackToRoom}
          >
            ↩ Volver a la sala actual
          </button>
        </aside>
      </div>
    </section>
  );
}
