
import { useEffect, useMemo, useRef, useState } from 'react';
import { isLakeWaterTile } from '../../assets/tiles';
import { getRoomTileSvg } from './roomTiles';
import { SpriteIcon } from '../../components/SpriteIcon';
import { apiClient } from '../../api/client';
import { soundEngine } from '../../audio/soundEngine';
import type { ZoneData, ZoneEntity } from '../../types/game';
import './ExplorationScreen.css';

export interface ExplorationScreenProps {
  alias: string;
  zone: ZoneData | null;
  onOpenMap: () => void;
  onStartCombat: (zoneId: string) => void;
  onZonesUpdated: () => Promise<void>;
  onToast: (msg: string) => void;
}

type Position = {
  x: number;
  y: number;
};

type Direction = 'up' | 'down' | 'left' | 'right';

const directions: Record<Direction, Position> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const movementKeys: Partial<Record<string, Direction>> = {
  w: 'up',
  arrowup: 'up',
  s: 'down',
  arrowdown: 'down',
  a: 'left',
  arrowleft: 'left',
  d: 'right',
  arrowright: 'right',
};

type RoomProps = Omit<ExplorationScreenProps, 'zone'> & {
  zone: ZoneData;
};

export function ExplorationScreen(props: ExplorationScreenProps) {
  if (!props.zone) {
    return (
      <section className="screen">
        <p>Cargando escenario...</p>
      </section>
    );
  }

  return (
    <ExplorationRoom
      {...props}
      key={`${props.alias}-${props.zone.id}`}
      zone={props.zone}
    />
  );
}

function ExplorationRoom({
  alias,
  zone,
  onOpenMap,
  onStartCombat,
  onZonesUpdated,
  onToast,
}: RoomProps) {
  const [position, setPosition] = useState<Position>(zone.spawn);
  const [direction, setDirection] = useState<Direction>('up');
  const [dialogue, setDialogue] = useState<ZoneEntity | null>(null);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [visibleText, setVisibleText] = useState('');
  const currentText =
    dialogue?.dialogues[dialogueIndex] ?? '';

  useEffect(() => {
    setVisibleText('');

    if (!currentText) return;

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisibleText(currentText);
      return;
    }

    let index = 0;

    const timer = window.setInterval(() => {
      index++;

      if (index % 3 === 1) {
        soundEngine.play('dialogue');
      }

      setVisibleText((previous) =>
        previous.length >= index
          ? previous
          : currentText.slice(0, index)
      );

      if (index >= currentText.length) {
        window.clearInterval(timer);
      }
    }, 25);

    return () => window.clearInterval(timer);
  }, [currentText]);
  const [interacting, setInteracting] = useState(false);

  const positionRef = useRef(position);
  const busyRef = useRef(false);
  const leavingRef = useRef(false);

  // Permite consultar entidades por coordenadas.
  const entityMap = useMemo(
    () =>
      new Map(
        zone.entities.map((entity) => [
          `${entity.x},${entity.y}`,
          entity,
        ])
      ),
    [zone.entities]
  );

  // Movimiento y comprobación de colisiones.
  function move(nextDirection: Direction) {
    if (dialogue || busyRef.current || leavingRef.current) return;

    setDirection(nextDirection);

    const offset = directions[nextDirection];
    const next = {
      x: positionRef.current.x + offset.x,
      y: positionRef.current.y + offset.y,
    };

    const tile = zone.matrix[next.y]?.[next.x];

    const occupied = entityMap.has(`${next.x},${next.y}`);

    // Código 1: muro, árbol, agua u obstáculo.
    if (tile === undefined || tile === 1 || occupied) {
      soundEngine.play('bump');
      return;
    }

    positionRef.current = next;
    setPosition(next);
    soundEngine.play('step');

    // Código 3: portal hacia el mapa general.
    if (tile === 3) {
      leavingRef.current = true;
      soundEngine.play('door');
      onOpenMap();
    }
  }

  // Comprueba que el jugador esté junto a la entidad.
  async function interactWith(entity: ZoneEntity) {
    if (busyRef.current || dialogue || leavingRef.current) return;

    const current = positionRef.current;

    const distance =
      Math.abs(entity.x - current.x) +
      Math.abs(entity.y - current.y);

    if (distance !== 1) {
      onToast('Acércate al personaje para interactuar.');
      return;
    }

    busyRef.current = true;
    setInteracting(true);

    try {
      if (entity.type === 'npc') {
        const npcRes = await apiClient.interactWithNpc(
          alias,
          zone.id,
          entity.id
        );

        await onZonesUpdated();

        if (!npcRes.duplicated && (npcRes.coinsGained ?? 0) > 0) {
          onToast(
            `+${npcRes.coinsGained} monedas y +${npcRes.xpGained ?? 0} XP por consultar a ${entity.name}.`
          );
        }
      }

      setDialogueIndex(0);
      setDialogue(entity);
      soundEngine.play('click');
    } catch (error) {
      onToast(
        error instanceof Error
          ? error.message
          : 'No se pudo registrar la interacción.'
      );
    } finally {
      busyRef.current = false;
      setInteracting(false);
    }
  }

  function nextDialogue() {
    if (!dialogue || leavingRef.current) return;
    // Permite mostrar el texto completo sin esperar la animación.
    if (visibleText !== currentText) {
      setVisibleText(currentText);
      return;
    }
    if (dialogueIndex < dialogue.dialogues.length - 1) {
      setDialogueIndex(dialogueIndex + 1);
      soundEngine.play('click');
      return;
    }

    if (dialogue.type === 'boss') {
      leavingRef.current = true;
      setDialogue(null);
      onStartCombat(zone.id);
    } else {
      setDialogue(null);
    }
  }

  // Interacción mediante la dirección que mira el jugador.
  function interactAhead() {
  const offset = directions[direction];
  const current = positionRef.current;

  const entityAhead = entityMap.get(
    `${current.x + offset.x},${current.y + offset.y}`
  );

  const adjacentEntity = zone.entities.find((entity) => {
    return (
      Math.abs(entity.x - current.x) +
      Math.abs(entity.y - current.y)
    ) === 1;
  });

  const entity = entityAhead ?? adjacentEntity;

  if (entity) {
    void interactWith(entity);
  } else {
    onToast('Acércate a un personaje para interactuar.');
  }
}

  // Controles por teclado (referencia estable para evitar re-registros cada tick).
  const keyHandlerRef = useRef<(event: KeyboardEvent) => void>(() => {});
  keyHandlerRef.current = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;

    if (
      target?.matches('input, textarea, select') ||
      target?.isContentEditable
    ) {
      return;
    }

    const key = event.key.toLowerCase();
    const nextDirection = movementKeys[key];

    if (nextDirection) {
      event.preventDefault();
      move(nextDirection);
      return;
    }

    if (key === 'escape' && dialogue) {
      setDialogue(null);
      return;
    }

    if (
      (key === ' ' || key === 'enter') &&
      !event.repeat &&
      !target?.closest('button')
    ) {
      event.preventDefault();

      if (dialogue) {
        nextDialogue();
      } else {
        interactAhead();
      }
    }
  };

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      keyHandlerRef.current(event);
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
const nearbyEntity = zone.entities.find((entity) => {
  const distance =
    Math.abs(entity.x - position.x) +
    Math.abs(entity.y - position.y);

  return distance === 1;
});

const interactionLabel = interacting
  ? 'Cargando...'
  : nearbyEntity
    ? nearbyEntity.type === 'boss'
      ? zone.completed
        ? `Practicar contra ${nearbyEntity.name}`
        : `Desafiar a ${nearbyEntity.name}`
      : `Hablar con ${nearbyEntity.name}`
    : 'Interactuar';
  const columns = zone.matrix[0]?.length ?? 12;

  const guide = zone.entities.find(
    (entity) => entity.type === 'npc'
  );

  const talkedToGuide =
    guide && zone.npcsTalked.includes(guide.id);

  return (
    <section
      className={`screen quest-room room-${zone.theme}`}
      aria-label="Exploración 2D"
    >
      <header className="room-header">
        <div>
          <h2>{zone.name}</h2>
          <p>{zone.topic}</p>
        </div>

        <span className="status-tag tag-open">
          {zone.completed ? '★ Completada' : 'Explorando'}
        </span>
      </header>

      <div className="room-layout">
        <div className="rpg-box room-map-panel">
          <div
            className="room-grid"
            data-testid="room-grid"
            style={{
              gridTemplateColumns: `repeat(${columns}, 1fr)`,
            }}
          >
            {zone.matrix.map((row, y) =>
              row.map((tile, x) => {
                const entity = entityMap.get(`${x},${y}`);

                const isPlayer =
                  position.x === x && position.y === y;

                const isWater = isLakeWaterTile(
                  zone.theme, tile, y, x
                );

                return (
                  <div
                    key={`${x}-${y}`}
                    className={[
                      'room-cell',
                      isWater ? 'room-water' : '',
                      tile === 3 ? 'room-portal' : '',
                    ].join(' ')}
                  >
                    <span
                      className="room-tile"
                      aria-hidden="true"
                      dangerouslySetInnerHTML={{
                        __html: getRoomTileSvg(zone.theme, tile, y, x),
                      }}
                    />

                    {tile === 3 && (
                      <span className="portal-light" />
                    )}

                    {entity && (
                      <button
                        type="button"
                        className={`room-entity ${
                          nearbyEntity?.id === entity.id
                          ? 'entity-nearby'
                          : ''
                        }`}
                        aria-label={`Interactuar con ${entity.name}`}
                        title={entity.name}
                        disabled={interacting || !!dialogue}
                        onClick={() => void interactWith(entity)}
                      >
                        <span className="entity-marker">
                          {entity.type === 'boss'
                            ? zone.completed ? '✓' : '!'
                            : zone.npcsTalked.includes(entity.id)
                              ? '✓'
                              : '?'}
                        </span>

                        <SpriteIcon sprite={entity.sprite} />
                        {nearbyEntity?.id === entity.id && !dialogue && (
                        <span className="interaction-hint">
                            ESPACIO
                          </span>
                        )}
                      </button>
                    )}

                    {isPlayer && (
                      <span
                        className={`room-player facing-${direction}`}
                        data-testid="room-player"
                        data-x={x}
                        data-y={y}
                      >
                        <SpriteIcon
                          sprite="player"
                          label={alias}
                        />
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="room-map-footer">
            <span>📍 {zone.shortName}</span>
            <span>🟨 Portal al campus</span>
            <span>Posición: {position.x}, {position.y}</span>
          </div>
        </div>

        <aside className="rpg-box room-sidebar">
          <h3>MISIÓN ACTUAL</h3>

          <div className="info-block">
            <h4>{zone.topic}</h4>
            <p>{zone.description}</p>
            <p className="room-objective">
              {zone.objective}
            </p>
          </div>

          {guide && (
            <div className="room-guide info-block">
              <SpriteIcon
                sprite={guide.sprite}
                label={guide.name}
              />
              <div>
                <h4>{guide.name}</h4>
                <p>{guide.role}</p>
                <small>
                  {talkedToGuide
                    ? '✓ Conversación registrada'
                    : 'Conversación pendiente'}
                </small>
              </div>
            </div>
          )}

          <div className="room-controls">
            <h3>CONTROLES</h3>

            <div className="room-dpad">
              <button
                type="button"
                className="btn direction-up"
                aria-label="Mover arriba"
                onClick={() => move('up')}
              >↑</button>

              <button
                type="button"
                className="btn direction-left"
                aria-label="Mover izquierda"
                onClick={() => move('left')}
              >←</button>

              <button
                type="button"
                className="btn direction-down"
                aria-label="Mover abajo"
                onClick={() => move('down')}
              >↓</button>

              <button
                type="button"
                className="btn direction-right"
                aria-label="Mover derecha"
                onClick={() => move('right')}
              >→</button>
            </div>

            <p>WASD o flechas para caminar</p>
            <p>Espacio o Enter para interactuar</p>

            <button
              type="button"
              className="btn btn-gold"
              disabled={interacting}
              onClick={() => {
                if (dialogue) {
                  nextDialogue();
                } else {
                  interactAhead();
                }
              }}
            >
              {interactionLabel}
            </button>
          </div>
        </aside>
      </div>

      {dialogue && (
        <div className="room-dialogue-backdrop">
          <div
            className="rpg-box room-dialogue"
            role="dialog"
            aria-label={`Diálogo con ${dialogue.name}`}
          >
            <SpriteIcon
              sprite={dialogue.sprite}
              className="dialogue-portrait"
              label={dialogue.name}
            />

            <div className="dialogue-content">
              <h3>{dialogue.name}</h3>
              <small>
                {dialogue.type === 'boss' && zone.completed
                  ? `${dialogue.role} · Modo práctica (sin recompensas duplicadas)`
                  : dialogue.role}
              </small>

              <p className="dialogue-text">
                {visibleText}

                {visibleText !== currentText && (
                  <span className="dialogue-cursor">▌</span>
                )}
              </p>

              <div className="dialogue-actions">
                <span>
                  {dialogueIndex + 1}/{dialogue.dialogues.length}
                </span>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setDialogue(null)}
                >
                  Cerrar
                </button>

                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={nextDialogue}
                >
                  {dialogueIndex < dialogue.dialogues.length - 1
                    ? 'Siguiente ▶'
                    : dialogue.type === 'boss'
                      ? zone.completed
                        ? 'Practicar combate'
                        : 'Iniciar combate'
                      : 'Finalizar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
