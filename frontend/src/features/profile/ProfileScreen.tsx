import { useCallback, useEffect, useState } from 'react';
import { apiClient, ApiError } from '../../api/client';
import { soundEngine } from '../../audio/soundEngine';
import { SpriteIcon } from '../../components/SpriteIcon';
import type {
  FacultyProgress,
  ProfileAndRankingResponse,
  UpgradeItem,
} from '../../types/game';
import './ProfileScreen.css';

/**
 * Contrato de props de Perfil, Mejoras y Ranking (RF05 y RF06 — Responsable: Josué Pacheco).
 *
 * IMPORTANTE: Mantener esta interfaz estable para no generar conflictos en App.tsx.
 */
export interface ProfileScreenProps {
  alias: string;
  onBack: () => void;
  onPlayerDataChanged: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ProfileScreen({
  alias,
  onBack,
  onPlayerDataChanged,
  onToast,
}: ProfileScreenProps) {
  const [data, setData] = useState<ProfileAndRankingResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.getProfileAndRanking(alias);
      setData(response);
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'No se pudo cargar el perfil del estudiante.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [alias]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleBuyUpgrade = async (upgrade: UpgradeItem) => {
    if (busyActionId) return;
    setBusyActionId(upgrade.id);
    try {
      const res = await apiClient.buyUpgrade(alias, upgrade.id);
      soundEngine.play('heal');
      onToast(res.message);
      await loadProfile();
      await onPlayerDataChanged();
    } catch (err) {
      soundEngine.play('bump');
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'No se pudo completar la compra.';
      onToast(msg);
    } finally {
      setBusyActionId(null);
    }
  };

  const handleToggleUpgrade = async (
    upgrade: UpgradeItem,
    nextEquipped: boolean
  ) => {
    if (busyActionId) return;
    setBusyActionId(upgrade.id);
    try {
      const res = await apiClient.toggleUpgrade(alias, upgrade.id, nextEquipped);
      soundEngine.play('click');
      onToast(res.message);
      await loadProfile();
      await onPlayerDataChanged();
    } catch (err) {
      soundEngine.play('bump');
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'No se pudo actualizar el equipamiento.';
      onToast(msg);
    } finally {
      setBusyActionId(null);
    }
  };

  const handleClaimFaculty = async (faculty: FacultyProgress) => {
    if (busyActionId) return;
    setBusyActionId(`claim_${faculty.id}`);
    try {
      const res = await apiClient.claimFacultyReward(alias, faculty.id);
      soundEngine.play(res.duplicated ? 'click' : 'heal');
      onToast(res.message);
      await loadProfile();
      await onPlayerDataChanged();
    } catch (err) {
      soundEngine.play('bump');
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'No se pudo reclamar la recompensa.';
      onToast(msg);
    } finally {
      setBusyActionId(null);
    }
  };

  if (loading && !data) {
    return (
      <section className="screen" aria-label="Perfil, Mejoras y Ranking">
        <div className="stub-screen">
          <div className="rpg-box stub-card">
            <div className="stub-header">
              <h2>📊 Cargando perfil de {alias}...</h2>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>
              Consultando estadísticas, mejoras pasivas y clasificación general
              en el servidor.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="screen" aria-label="Perfil, Mejoras y Ranking">
        <div className="stub-screen">
          <div className="rpg-box stub-card">
            <div className="stub-header">
              <h2>⚠️ Error al cargar perfil</h2>
            </div>
            <p className="menu-error">{error ?? 'Respuesta vacía del servidor.'}</p>
            <div className="stub-actions">
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={() => void loadProfile()}
              >
                🔄 Reintentar
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  soundEngine.play('click');
                  onBack();
                }}
              >
                ↩ Volver a la sala actual
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const { profile, upgrades, ranking } = data;
  const equippedCount =
    profile.equippedCount ?? upgrades.filter((u) => u.equipped).length;
  const maxEquipped = profile.maxEquipped ?? 2;
  const slotsFull = equippedCount >= maxEquipped;
  const xpPercent =
    profile.nextLevelXp > 0
      ? Math.min(
          100,
          Math.round((profile.currentLevelXp / profile.nextLevelXp) * 100)
        )
      : 0;

  return (
    <section className="screen" aria-label="Perfil, Mejoras y Ranking">
      <div className="profile-layout">
        {/* COLUMNA IZQUIERDA: TARJETA DEL ESTUDIANTE + TIENDA DE MEJORAS */}
        <div className="profile-col">
          <div className="rpg-box profile-card">
            <div className="profile-head">
              <div className="profile-avatar">
                <SpriteIcon sprite="player" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="profile-title-row">
                  <strong className="profile-alias">{profile.alias}</strong>
                  <span className="status-tag tag-open">{profile.rank}</span>
                </div>
                <div className="bar-label" style={{ marginTop: '6px' }}>
                  <span>Nivel {profile.level}</span>
                  <span>
                    {profile.currentLevelXp} / {profile.nextLevelXp} XP (Total:{' '}
                    {profile.xp})
                  </span>
                </div>
                <div className="bar-track" style={{ height: '10px' }}>
                  <div
                    className="bar-fill bar-xp"
                    style={{ width: `${xpPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="profile-stats-grid">
              <div className="stat-mini">
                <div className="val">{profile.coins}</div>
                <div className="lbl">Monedas</div>
              </div>
              <div className="stat-mini">
                <div className="val">{profile.accuracy}%</div>
                <div className="lbl">Precisión</div>
              </div>
              <div className="stat-mini">
                <div className="val">{profile.derivedStats.maxHp}</div>
                <div className="lbl">HP Máx</div>
              </div>
              <div className="stat-mini">
                <div className="val">{profile.derivedStats.baseDamage}</div>
                <div className="lbl">Daño Base</div>
              </div>
            </div>

            <div>
              <div className="badges-section-label">
                FACULTADES COMPLETADAS (MP Máx: {profile.derivedStats.maxMp} ·
                Crítico: {profile.derivedStats.critDamage}):
              </div>
              <div className="badges-row">
                {profile.faculties.map((fac) => {
                  const canClaim = fac.completed && !fac.rewardClaimed;
                  return (
                    <span
                      key={fac.id}
                      className={`medal-badge ${fac.completed ? 'earned' : ''}`}
                      title={fac.name}
                    >
                      <span>
                        {fac.completed ? '★' : '○'} {fac.shortName}
                      </span>
                      {canClaim && (
                        <button
                          type="button"
                          className="btn btn-gold btn-claim-mini"
                          disabled={busyActionId === `claim_${fac.id}`}
                          onClick={() => void handleClaimFaculty(fac)}
                        >
                          🎁 +{fac.rewardXp} XP / +{fac.rewardCoins} 🪙
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Catálogo de Mejoras Pasivas (RF06) */}
          <div className="rpg-box shop-card">
            <div className="shop-header">
              <h3>🛠️ MEJORAS Y HABILIDADES PASIVAS</h3>
              <span className="shop-coins">
                Ranuras: {equippedCount}/{maxEquipped} · Saldo: {profile.coins} 🪙
              </span>
            </div>
            <div className="shop-list">
              {upgrades.map((item) => {
                const isBusy = busyActionId === item.id;
                const itemClass = `upgrade-item ${
                  item.equipped ? 'equipped' : item.owned ? 'owned' : ''
                }`;

                return (
                  <div key={item.id} className={itemClass}>
                    <div>
                      <div className="upgrade-top">
                        <div className="upgrade-title">{item.name}</div>
                        {item.owned && (
                          <span
                            className={`status-tag ${
                              item.equipped ? 'tag-done' : 'tag-lock'
                            }`}
                          >
                            {item.equipped ? 'Activa' : 'Guardada'}
                          </span>
                        )}
                      </div>
                      <div className="upgrade-desc">{item.description}</div>
                    </div>

                    {!item.owned ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-gold"
                        disabled={!item.affordable || isBusy}
                        onClick={() => void handleBuyUpgrade(item)}
                      >
                        {isBusy ? 'Comprando...' : `Comprar (${item.cost} 🪙)`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          item.equipped ? 'btn-green' : 'btn-cyan'
                        }`}
                        disabled={isBusy || (!item.equipped && slotsFull)}
                        title={
                          !item.equipped && slotsFull
                            ? `Desequipa una mejora activa primero (máx. ${maxEquipped})`
                            : undefined
                        }
                        onClick={() =>
                          void handleToggleUpgrade(item, !item.equipped)
                        }
                      >
                        {isBusy
                          ? 'Actualizando...'
                          : item.equipped
                            ? '✓ Equipada (Desequipar)'
                            : slotsFull
                              ? `Ranuras llenas (${equippedCount}/${maxEquipped})`
                              : 'Equipar mejora'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: RANKING ESTUDIANTIL ESPOL */}
        <div className="rpg-box ranking-card">
          <div className="ranking-header">
            <h3>🏆 RANKING ESTUDIANTIL ESPOL</h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                soundEngine.play('click');
                onBack();
              }}
            >
              ↩ Volver
            </button>
          </div>
          <p className="ranking-subtitle">
            Clasificación basada en XP acumulada, facultades superadas y
            precisión en retos Python.
          </p>
          <div className="ranking-table-wrap">
            <table className="ranking-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Estudiante</th>
                  <th>Nv.</th>
                  <th>XP</th>
                  <th>Prec.</th>
                  <th>Fac.</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((row) => (
                  <tr
                    key={row.alias}
                    className={row.isCurrentPlayer ? 'me-row' : undefined}
                  >
                    <td>{row.position}</td>
                    <td>
                      {row.alias}
                      {row.isCurrentPlayer ? ' (Tú)' : ''}
                    </td>
                    <td>Nv.{row.level}</td>
                    <td>{row.xp}</td>
                    <td>{row.accuracy}%</td>
                    <td>{row.facultiesCompleted}/3</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="info-block">
            <h4>Consejo Politécnico</h4>
            <p>
              Compra y equipa mejoras pasivas con las monedas ganadas al vencer
              jefes para potenciar tu HP, MP y daño en FIMCP y FIEC.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}