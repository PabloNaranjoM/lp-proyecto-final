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

/**
 * PLACEHOLDER TEMPORAL DE REFERENCIA — Pantalla 5: Perfil, Mejoras y Ranking (RF05 / RF06).
 *
 * Josué: reemplaza el contenido de este archivo consumiendo:
 * - `apiClient.getProfileAndRanking(alias)` (RF05)
 * - `apiClient.buyUpgrade(alias, upgradeId)` (RF06)
 * - `apiClient.toggleUpgrade(alias, upgradeId, equipped)` (RF06)
 * - `apiClient.claimFacultyReward(alias, zoneId)` (RF06, si una facultad completada tiene recompensa pendiente)
 * Llama a `await onPlayerDataChanged()` después de comprar/equipar/reclamar para refrescar el HUD superior.
 * Consulta docs/GUIA_AVANCE2.md para los contratos exactos.
 */
export function ProfileScreen({ alias, onBack }: ProfileScreenProps) {
  return (
    <section className="screen" aria-label="Perfil, Mejoras y Ranking">
      <div className="stub-screen">
        <div className="rpg-box stub-card">
          <div className="stub-header">
            <h2>📊 Perfil, Mejoras y Ranking (Referencia temporal — RF05/RF06)</h2>
            <span className="status-tag tag-warn">Responsable: Josué Pacheco</span>
          </div>

          <div className="info-block">
            <h4>Contexto recibido desde App.tsx</h4>
            <p>
              Alias activo: <strong>{alias}</strong>. Ya puedes consultar los
              datos reales usando <code>apiClient.getProfileAndRanking(alias)</code>{' '}
              desde <code>src/api/client.ts</code>.
            </p>
          </div>

          <div className="info-block">
            <h4>Qué debe implementar este módulo</h4>
            <p>
              Tarjeta del estudiante (avatar pixel-art, rango, nivel, barra XP,
              monedas, precisión, stats derivados y medallas de facultades),
              catálogo de mejoras pasivas con compra (<code>buy_upgrade</code>) y
              botón de equipar/desequipar (<code>toggle_upgrade</code>),
              reclamo de recompensas pendientes (<code>claim_faculty</code>) y
              tabla de ranking estudiantil resaltando al jugador actual.
            </p>
          </div>

          <div className="stub-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onBack}
            >
              ↩ Volver a la sala actual
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
