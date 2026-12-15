import type { BugHuntChallenge, McqChallenge } from '../../types/game';

export type ActiveChallenge =
  | {
      tipo: 'mcq';
      data: McqChallenge & { eliminatedIndices: number[] };
    }
  | {
      tipo: 'bughunt';
      data: BugHuntChallenge;
    };

interface CombatChallengePanelProps {
  challenge: ActiveChallenge;
  playerMp: number;
  busy: boolean;
  onSubmitAnswer: (index: number) => void;
  onUseInlineDebugger: () => void;
  onCancel: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function CombatChallengePanel({
  challenge,
  playerMp,
  busy,
  onSubmitAnswer,
  onUseInlineDebugger,
  onCancel,
}: CombatChallengePanelProps) {
  const isMcq = challenge.tipo === 'mcq';
  const eliminated = isMcq ? challenge.data.eliminatedIndices : [];
  const canUseInlineDebugger =
    isMcq && eliminated.length === 0 && playerMp >= 15;

  return (
    <div className="challenge-panel" data-testid="combat-challenge-panel">
      <div className="challenge-header">
        <span className="status-tag tag-open">
          {isMcq
            ? '⚡ ATAQUE BÁSICO — OPCIÓN MÚLTIPLE'
            : '🔥 SOBRECARGA — CAZA DE BUGS EN PYTHON'}
        </span>

        <div className="challenge-header-actions">
          {canUseInlineDebugger && (
            <button
              type="button"
              className="btn btn-cyan btn-sm"
              disabled={busy}
              onClick={onUseInlineDebugger}
            >
              🔍 Debugger (15 MP): -2 opciones
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={busy}
            onClick={onCancel}
          >
            ↩ Volver
          </button>
        </div>
      </div>

      <div className="challenge-question">
        {isMcq ? challenge.data.question : challenge.data.prompt}
      </div>

      {isMcq ? (
        <div className="mcq-options">
          {challenge.data.options.map((opt, idx) => {
            const isEliminated = eliminated.includes(idx);
            const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
            return (
              <button
                key={`${challenge.data.id}-opt-${idx}`}
                type="button"
                className={`mcq-btn ${isEliminated ? 'eliminated' : ''}`.trim()}
                disabled={busy || isEliminated}
                onClick={() => onSubmitAnswer(idx)}
              >
                <strong>{letter})</strong> {opt}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="bughunt-box">
          {challenge.data.lines.map((lineCode, idx) => (
            <button
              key={`${challenge.data.id}-line-${idx}`}
              type="button"
              className="code-line-btn"
              disabled={busy}
              onClick={() => onSubmitAnswer(idx)}
            >
              <span className="code-lineno">{idx + 1}</span>
              <span className="code-text">{lineCode}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
