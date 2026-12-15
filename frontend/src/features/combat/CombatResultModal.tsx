import type {
  ClaimFacultyResponse,
  CompleteZoneResponse,
  ZoneData,
} from '../../types/game';

export interface VictorySettlement {
  loading: boolean;
  error: string | null;
  advance: CompleteZoneResponse | null;
  reward: ClaimFacultyResponse | null;
}

interface CombatResultModalProps {
  outcome: 'victory' | 'defeat' | null;
  zone: ZoneData | undefined;
  zones: ZoneData[];
  bossName: string;
  settlement: VictorySettlement;
  onGoToMap: () => void;
  onGoToProfile: () => void;
  onReturnToZone: () => void;
  onRetry: () => void;
}

export function CombatResultModal({
  outcome,
  zone,
  zones,
  bossName,
  settlement,
  onGoToMap,
  onGoToProfile,
  onReturnToZone,
  onRetry,
}: CombatResultModalProps) {
  if (!outcome) return null;

  const isVictory = outcome === 'victory';
  const newlyUnlockedZone = settlement.advance?.newlyUnlocked
    ? zones.find((z) => z.id === settlement.advance?.newlyUnlocked)
    : null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="combat-result-title"
    >
      <div className="rpg-box modal-card">
        <div className="modal-title" id="combat-result-title">
          {isVictory
            ? `🏆 ¡VICTORIA EN ${zone?.shortName ?? 'LA FACULTAD'}!`
            : '💥 EXCEPCIÓN NO CONTROLADA'}
        </div>

        <div className="modal-body">
          {isVictory ? (
            <>
              <p>
                Has derrotado a <strong>{bossName}</strong>
                {zone ? (
                  <>
                    {' '}
                    dominando el tema <em>{zone.topic}</em>
                  </>
                ) : null}
                .
              </p>

              {settlement.loading && (
                <div className="result-reward-box">
                  ⏳ Registrando progreso de facultad y recompensas en el
                  servidor...
                </div>
              )}

              {settlement.error && (
                <div className="menu-error" style={{ marginTop: '10px' }}>
                  {settlement.error}
                </div>
              )}

              {!settlement.loading && settlement.reward && (
                <div
                  className={`result-reward-box ${
                    settlement.reward.duplicated ? 'practice' : ''
                  }`.trim()}
                >
                  {settlement.reward.duplicated ? (
                    <>
                      <strong>Modo práctica completado.</strong>{' '}
                      {settlement.reward.message}
                    </>
                  ) : (
                    <>
                      <strong>
                        +{settlement.reward.xpGained} XP · +
                        {settlement.reward.coinsGained} monedas 🪙
                      </strong>
                      {settlement.reward.levelData && (
                        <span>
                          {' '}
                          (Nivel actual: {settlement.reward.levelData.level})
                        </span>
                      )}
                    </>
                  )}
                </div>
              )}

              {!settlement.loading && newlyUnlockedZone && (
                <div className="result-unlock-banner">
                  <strong>🔓 Nueva Facultad Desbloqueada:</strong>{' '}
                  {newlyUnlockedZone.name}
                </div>
              )}

              {!settlement.loading &&
                !newlyUnlockedZone &&
                zone?.id === 'fiec' && (
                  <div className="result-graduation-banner">
                    <strong>🎓 ¡FELICIDADES!</strong> Has completado las 3
                    facultades de ESPOL Quest y dominado los fundamentos de
                    Python.
                  </div>
                )}
            </>
          ) : (
            <>
              <p>
                Tu energía llegó a 0 frente a <strong>{bossName}</strong>.
              </p>
              <p style={{ marginTop: '8px' }}>
                Consejo táctico: usa <strong>Escudo Try-Except</strong> ante los{' '}
                <em>Ataques Cargados</em> para reducir el golpe un 60% y curarte
                +15 HP, y activa <strong>Debugger</strong> para limpiar{' '}
                &quot;Bucle Infinito&quot; o descartar opciones.
              </p>
            </>
          )}
        </div>

        <div className="modal-footer">
          {isVictory ? (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={settlement.loading}
                onClick={onReturnToZone}
              >
                ↩ Sala actual
              </button>
              <button
                type="button"
                className="btn btn-cyan btn-sm"
                disabled={settlement.loading}
                onClick={onGoToMap}
              >
                🗺️ Ir al Mapa del Campus
              </button>
              <button
                type="button"
                className="btn btn-gold btn-sm"
                disabled={settlement.loading}
                onClick={onGoToProfile}
              >
                📊 Ver Perfil y Mejoras
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onReturnToZone}
              >
                ↩ Volver a la sala
              </button>
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={onRetry}
              >
                🔄 Reintentar Combate
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
