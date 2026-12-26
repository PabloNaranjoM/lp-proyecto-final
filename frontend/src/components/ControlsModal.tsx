interface ControlsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ControlsModal({ open, onClose }: ControlsModalProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="controls-modal-title">
      <div className="rpg-box modal-card">
        <div className="modal-title" id="controls-modal-title">
          🎮 CONTROLES Y MECÁNICAS DE ESPOL QUEST
        </div>
        <div className="modal-body">
          <ul>
            <li>
              <strong>Movimiento:</strong> Teclas de dirección (↑ ↓ ← →),{' '}
              <strong>WASD</strong> o el pad táctil en pantalla.
            </li>
            <li>
              <strong>Interactuar:</strong> Mira hacia un NPC Guía o Jefe y
              presiona <strong>Espacio</strong>, <strong>Enter</strong> o haz
              clic sobre él.
            </li>
            <li>
              <strong>Puertas / Portales:</strong> Pisa las casillas doradas o
              presiona <strong>M</strong> para abrir el Mapa del Campus (y{' '}
              <strong>P</strong> para Perfil).
            </li>
            <li>
              <strong>Combate Táctico:</strong>
              <br />• <em>Ataque Básico (0 MP):</em> Opción múltiple (20 daño
              base + bonus por racha).
              <br />• <em>Sobrecarga (25 MP):</em> Caza de Bugs — clic en la
              línea con error (40 daño crítico).
              <br />• <em>Escudo Try-Except (15 MP):</em> Reduce 60% el próximo
              golpe, cura +15 HP y bloquea &quot;Bucle Infinito&quot;.
              <br />• <em>Debugger (15 MP):</em> Limpia &quot;Bucle
              Infinito&quot; o descarta 2 opciones incorrectas.
            </li>
          </ul>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-gold btn-sm" onClick={onClose}>
            ¡Entendido!
          </button>
        </div>
      </div>
    </div>
  );
}
