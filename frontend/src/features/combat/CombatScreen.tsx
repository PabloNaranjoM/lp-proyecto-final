import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient, ApiError } from '../../api/client';
import { soundEngine } from '../../audio/soundEngine';
import type { BattleState, CombatEvent, ZoneData } from '../../types/game';
import {
  CombatArena,
  type FloatingPopup,
  type SpriteAnimState,
} from './CombatArena';
import {
  CombatChallengePanel,
  type ActiveChallenge,
} from './CombatChallengePanel';
import {
  CombatResultModal,
  type VictorySettlement,
} from './CombatResultModal';
import './CombatScreen.css';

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

type CombatSubPanel = 'skills' | 'challenge' | 'feedback';

interface FeedbackState {
  correct: boolean;
  title: string;
  text: string;
  outcome: 'ongoing' | 'victory' | 'defeat';
  revealedAnswerLabel: string | null;
}

interface BankSummary {
  mcqCount: number;
  bughuntCount: number;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const SKILL_MP_COST = 15;
const OVERLOAD_MP_COST = 25;

function nextHitStreakBonus(currentStreak: number): number {
  const nextStreak = currentStreak + 1;
  if (nextStreak >= 3) return 10;
  if (nextStreak === 2) return 5;
  return 0;
}

function formatRevealedAnswer(
  challenge: ActiveChallenge | null,
  correctAnswer: number
): string | null {
  if (!challenge) return null;
  if (challenge.tipo === 'mcq') {
    const optionText = challenge.data.options[correctAnswer];
    const letter = OPTION_LETTERS[correctAnswer] ?? String(correctAnswer + 1);
    return optionText !== undefined
      ? `Respuesta correcta: ${letter}) ${optionText}`
      : `Respuesta correcta: opción ${letter}`;
  }
  const lineText = challenge.data.lines[correctAnswer];
  return lineText !== undefined
    ? `Línea con el bug: Línea ${correctAnswer + 1} → ${lineText.trim()}`
    : `Línea con el bug: Línea ${correctAnswer + 1}`;
}

export function CombatScreen({
  alias,
  playerLevel,
  zoneId,
  zones,
  onToast,
  onPlayerDataChanged,
  onGoToMap,
  onGoToProfile,
  onReturnToZone,
}: CombatScreenProps) {
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [bankSummary, setBankSummary] = useState<BankSummary | null>(null);
  const [initLoading, setInitLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  const [subPanel, setSubPanel] = useState<CombatSubPanel>('skills');
  const [busy, setBusy] = useState(false);
  const [logText, setLogText] = useState(
    '¡Comienza el duelo de código! Elige tu habilidad táctica.'
  );
  const [activeChallenge, setActiveChallenge] =
    useState<ActiveChallenge | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const [playerAnim, setPlayerAnim] = useState<SpriteAnimState>({
    cls: '',
    key: 0,
  });
  const [bossAnim, setBossAnim] = useState<SpriteAnimState>({
    cls: '',
    key: 0,
  });
  const [popups, setPopups] = useState<FloatingPopup[]>([]);

  const [modalOutcome, setModalOutcome] = useState<'victory' | 'defeat' | null>(
    null
  );
  const [settlement, setSettlement] = useState<VictorySettlement>({
    loading: false,
    error: null,
    advance: null,
    reward: null,
  });

  const popupCounterRef = useRef(1);
  const animKeyRef = useRef(1);
  const timersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      if (mountedRef.current) {
        fn();
      }
    }, delayMs);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearScheduledTimers();
    };
  }, [clearScheduledTimers]);

  const playEvents = useCallback(
    (events: CombatEvent[]) => {
      events.forEach((ev, idx) => {
        schedule(() => {
          if (ev.anim) {
            const cls =
              ev.anim === 'lunge-right'
                ? 'anim-lunge-right'
                : ev.anim === 'lunge-left'
                  ? 'anim-lunge-left'
                  : 'anim-hurt';
            if (ev.anim === 'lunge-right' || ev.anim === 'lunge-left') {
              soundEngine.play('attack');
            }
            const animKey = animKeyRef.current++;
            if (ev.target === 'player') {
              setPlayerAnim({ cls, key: animKey });
              schedule(() => {
                setPlayerAnim((prev) =>
                  prev.key === animKey ? { ...prev, cls: '' } : prev
                );
              }, 420);
            } else {
              setBossAnim({ cls, key: animKey });
              schedule(() => {
                setBossAnim((prev) =>
                  prev.key === animKey ? { ...prev, cls: '' } : prev
                );
              }, 420);
            }
          }

          if (ev.text) {
            const popupId = popupCounterRef.current++;
            const popup: FloatingPopup = {
              id: popupId,
              target: ev.target,
              kind: ev.kind ?? 'info',
              text: ev.text,
            };
            setPopups((prev) => [...prev, popup]);
            schedule(() => {
              setPopups((prev) => prev.filter((item) => item.id !== popupId));
            }, 1050);
          }
        }, idx * 140);
      });
    },
    [schedule]
  );

  const startNewBattle = useCallback(async () => {
    clearScheduledTimers();
    setInitLoading(true);
    setInitError(null);
    setModalOutcome(null);
    setSettlement({ loading: false, error: null, advance: null, reward: null });
    setActiveChallenge(null);
    setFeedback(null);
    setPopups([]);
    setPlayerAnim({ cls: '', key: 0 });
    setBossAnim({ cls: '', key: 0 });
    setSubPanel('skills');

    try {
      const [startRes, bankRes] = await Promise.all([
        apiClient.startBattle(alias, zoneId),
        apiClient.getZoneBossAndChallenges(zoneId).catch(() => null),
      ]);

      if (!mountedRef.current) return;

      setBattle(startRes.battle);
      if (bankRes) {
        setBankSummary({
          mcqCount: bankRes.challenges.mcq.length,
          bughuntCount: bankRes.challenges.bughunt.length,
        });
      }
      setLogText(
        `¡${startRes.battle.boss.name} bloquea tu avance! Elige tu movimiento.`
      );
    } catch (err) {
      if (!mountedRef.current) return;
      const msg =
        err instanceof ApiError
          ? err.message
          : 'No se pudo iniciar el combate con el servidor.';
      setInitError(msg);
      setBattle(null);
    } finally {
      if (mountedRef.current) {
        setInitLoading(false);
      }
    }
  }, [alias, clearScheduledTimers, zoneId]);

  useEffect(() => {
    void startNewBattle();
  }, [startNewBattle]);

  const handleRequestChallenge = useCallback(
    async (tipo: 'mcq' | 'bughunt') => {
      if (!battle || busy) return;
      setBusy(true);
      try {
        const res = await apiClient.drawBattleChallenge(battle.battleId, tipo);
        if (!mountedRef.current) return;

        soundEngine.play('click');
        setBattle(res.battle);
        if (res.tipo === 'mcq') {
          setActiveChallenge({ tipo: 'mcq', data: res.challenge });
        } else {
          setActiveChallenge({ tipo: 'bughunt', data: res.challenge });
        }
        setSubPanel('challenge');
      } catch (err) {
        soundEngine.play('bump');
        const msg =
          err instanceof ApiError
            ? err.message
            : 'No se pudo obtener el reto de Python.';
        onToast(msg);
      } finally {
        if (mountedRef.current) {
          setBusy(false);
        }
      }
    },
    [battle, busy, onToast]
  );

  const handleSubmitAnswer = useCallback(
    async (answerIndex: number) => {
      if (!battle || busy) return;
      setBusy(true);
      try {
        const res = await apiClient.submitCombatAnswer(
          battle.battleId,
          answerIndex
        );
        if (!mountedRef.current) return;

        soundEngine.play(res.correct ? 'correct' : 'wrong');
        playEvents(res.events);
        setBattle(res.battle);
        setLogText(res.feedbackTitle);
        setFeedback({
          correct: res.correct,
          title: res.feedbackTitle,
          text: res.feedbackText,
          outcome: res.outcome,
          revealedAnswerLabel: formatRevealedAnswer(
            activeChallenge,
            res.correctAnswer
          ),
        });
        setActiveChallenge(null);
        setSubPanel('feedback');
      } catch (err) {
        soundEngine.play('bump');
        const msg =
          err instanceof ApiError
            ? err.message
            : 'No se pudo validar tu respuesta en el servidor.';
        onToast(msg);
      } finally {
        if (mountedRef.current) {
          setBusy(false);
        }
      }
    },
    [activeChallenge, battle, busy, onToast, playEvents]
  );

  const handleUseShield = useCallback(async () => {
    if (!battle || busy) return;
    setBusy(true);
    try {
      const res = await apiClient.useCombatShield(battle.battleId);
      if (!mountedRef.current) return;

      soundEngine.play('heal');
      playEvents(res.events);
      setBattle(res.battle);
      setLogText(res.feedbackTitle);
      setFeedback({
        correct: true,
        title: res.feedbackTitle,
        text: res.feedbackText,
        outcome: res.outcome,
        revealedAnswerLabel: null,
      });
      setSubPanel('feedback');
    } catch (err) {
      soundEngine.play('bump');
      const msg =
        err instanceof ApiError
          ? err.message
          : 'No se pudo activar Escudo Try-Except.';
      onToast(msg);
    } finally {
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  }, [battle, busy, onToast, playEvents]);

  const handleUseDebuggerSkill = useCallback(async () => {
    if (!battle || busy) return;
    setBusy(true);
    try {
      const res = await apiClient.useDebuggerSkill(battle.battleId);
      if (!mountedRef.current) return;

      soundEngine.play('heal');
      playEvents(res.events);
      setBattle(res.battle);
      setLogText(res.message);
      onToast(res.message);
    } catch (err) {
      soundEngine.play('bump');
      const msg =
        err instanceof ApiError ? err.message : 'No se pudo usar Debugger.';
      onToast(msg);
    } finally {
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  }, [battle, busy, onToast, playEvents]);

  const handleUseInlineDebugger = useCallback(async () => {
    if (!battle || busy || !activeChallenge || activeChallenge.tipo !== 'mcq') {
      return;
    }
    setBusy(true);
    try {
      const res = await apiClient.useDebuggerMcq(battle.battleId);
      if (!mountedRef.current) return;

      soundEngine.play('heal');
      setBattle(res.battle);
      setLogText('🔍 Debugger descartó 2 opciones incorrectas.');
      setActiveChallenge({
        tipo: 'mcq',
        data: {
          ...activeChallenge.data,
          eliminatedIndices: res.eliminatedIndices,
        },
      });
    } catch (err) {
      soundEngine.play('bump');
      const msg =
        err instanceof ApiError
          ? err.message
          : 'No se pudo activar Debugger en esta pregunta.';
      onToast(msg);
    } finally {
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  }, [activeChallenge, battle, busy, onToast]);

  const settleVictory = useCallback(async () => {
    setModalOutcome('victory');
    setSettlement({ loading: true, error: null, advance: null, reward: null });
    soundEngine.play('victory');

    try {
      // 1. Marcar facultad completada y desbloquear la siguiente (RF04)
      const advance = await apiClient.completeZone(alias, zoneId);
      // 2. Reclamar recompensas XP + monedas sin duplicados (RF06)
      const reward = await apiClient.claimFacultyReward(alias, zoneId);
      // 3. Refrescar HUD superior y estado global de zonas
      await onPlayerDataChanged();

      if (!mountedRef.current) return;
      setSettlement({
        loading: false,
        error: null,
        advance,
        reward,
      });
    } catch (err) {
      if (!mountedRef.current) return;
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Victoria lograda, pero ocurrió un error al registrar recompensas.';
      setSettlement({
        loading: false,
        error: msg,
        advance: null,
        reward: null,
      });
    }
  }, [alias, onPlayerDataChanged, zoneId]);

  const handleContinueFromFeedback = useCallback(() => {
    if (!feedback) return;
    soundEngine.play('click');

    if (feedback.outcome === 'victory') {
      void settleVictory();
    } else if (feedback.outcome === 'defeat') {
      soundEngine.play('wrong');
      setModalOutcome('defeat');
    } else {
      setFeedback(null);
      setSubPanel('skills');
    }
  }, [feedback, settleVictory]);

  // Atajo de teclado Espacio / Enter para avanzar la retroalimentación educativa
  useEffect(() => {
    if (subPanel !== 'feedback' || modalOutcome !== null) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleContinueFromFeedback();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleContinueFromFeedback, modalOutcome, subPanel]);

  const currentZone = zones.find((z) => z.id === zoneId);

  if (initLoading) {
    return (
      <section className="screen" aria-label="Cargando combate">
        <div className="combat-state-box">
          <div className="rpg-box combat-state-card">
            <h2>⚔️ Iniciando duelo de código...</h2>
            <p>
              Consultando atributos del jefe, intención inicial y sesión de
              combate en el servidor PHP...
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (initError || !battle) {
    return (
      <section className="screen" aria-label="Error de combate">
        <div className="combat-state-box">
          <div className="rpg-box combat-state-card">
            <h2>⚠️ No se pudo iniciar el combate</h2>
            <p role="alert">
              {initError ?? 'No se encontró información del jefe para esta zona.'}
            </p>
            <div className="stub-actions">
              <button
                type="button"
                className="btn btn-cyan btn-sm"
                onClick={onGoToMap}
              >
                🗺️ Ir al Mapa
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

  const hasMp15 = battle.player.mp >= SKILL_MP_COST;
  const hasMp25 = battle.player.mp >= OVERLOAD_MP_COST;
  const upcomingBonus = nextHitStreakBonus(battle.player.streak);
  const debuggerDisabled =
    busy ||
    !hasMp15 ||
    (!battle.player.infiniteLoop && battle.player.debuggerReady);

  return (
    <section className="screen" aria-label="Combate táctico por turnos">
      <div className="combat-layout">
        <CombatArena
          alias={alias}
          playerLevel={playerLevel}
          battle={battle}
          playerAnim={playerAnim}
          bossAnim={bossAnim}
          popups={popups}
        />

        <div className="rpg-box combat-console">
          <div className="combat-log-strip">
            <span data-testid="combat-log-text">{logText}</span>
            <div className="combat-meta-right">
              {bankSummary && (
                <span className="combat-bank-pill">
                  Banco: {bankSummary.mcqCount} MCQ · {bankSummary.bughuntCount}{' '}
                  Bugs
                </span>
              )}
              <span className="turn-indicator" data-testid="combat-turn-label">
                TURNO {battle.turn}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy || battle.status !== 'ongoing'}
                onClick={() => {
                  soundEngine.play('click');
                  onReturnToZone(zoneId);
                }}
              >
                ↩ Retirarse
              </button>
            </div>
          </div>

          {subPanel === 'skills' && (
            <div className="skills-grid" data-testid="combat-skills-panel">
              <button
                type="button"
                className="skill-btn"
                disabled={busy}
                onClick={() => void handleRequestChallenge('mcq')}
              >
                <div className="skill-top">
                  <span>⚡ Ataque Básico</span>
                  <span className="skill-cost">0 MP</span>
                </div>
                <div className="skill-desc">
                  Pregunta de opción múltiple. Acierto:{' '}
                  {battle.player.baseDamage}
                  {upcomingBonus > 0 ? ` (+${upcomingBonus} racha)` : ''} daño.
                  Fallo: contraataque del jefe.
                </div>
              </button>

              <button
                type="button"
                className="skill-btn skill-crit"
                disabled={busy || !hasMp25}
                onClick={() => void handleRequestChallenge('bughunt')}
              >
                <div className="skill-top">
                  <span>🔥 Sobrecarga / Crítico</span>
                  <span className="skill-cost">25 MP</span>
                </div>
                <div className="skill-desc">
                  Caza de Bugs en Python (clic en la línea errónea). Acierto:{' '}
                  {battle.player.critDamage}
                  {upcomingBonus > 0 ? ` (+${upcomingBonus} racha)` : ''} daño
                  crítico.
                </div>
              </button>

              <button
                type="button"
                className="skill-btn skill-shield"
                disabled={busy || !hasMp15}
                onClick={() => void handleUseShield()}
              >
                <div className="skill-top">
                  <span>🛡️ Escudo Try-Except</span>
                  <span className="skill-cost">15 MP</span>
                </div>
                <div className="skill-desc">
                  Reduce 60% el próximo golpe ({battle.intent.damage} →{' '}
                  {battle.intent.shieldedDamage} daño), cura +15 HP, bloquea
                  Bucle Infinito y conserva tu racha.
                </div>
              </button>

              <button
                type="button"
                className="skill-btn skill-debug"
                disabled={debuggerDisabled}
                onClick={() => void handleUseDebuggerSkill()}
              >
                <div className="skill-top">
                  <span>
                    {battle.player.infiniteLoop
                      ? '🔍 Debugger (Limpiar Bucle)'
                      : '🔍 Debugger (Descartar 2)'}
                  </span>
                  <span className="skill-cost">15 MP</span>
                </div>
                <div className="skill-desc">
                  {battle.player.infiniteLoop
                    ? 'Limpia "Bucle Infinito" al instante sin consumir tu turno.'
                    : 'Prepara el descarte de 2 opciones incorrectas en tu próximo Ataque Básico.'}
                </div>
              </button>
            </div>
          )}

          {subPanel === 'challenge' && activeChallenge && (
            <CombatChallengePanel
              challenge={activeChallenge}
              playerMp={battle.player.mp}
              busy={busy}
              onSubmitAnswer={(idx) => void handleSubmitAnswer(idx)}
              onUseInlineDebugger={() => void handleUseInlineDebugger()}
            />
          )}

          {subPanel === 'feedback' && feedback && (
            <div
              className={`feedback-panel ${feedback.correct ? '' : 'wrong'}`.trim()}
              data-testid="combat-feedback-panel"
            >
              <div>
                <div className="feedback-title">{feedback.title}</div>
                <div className="feedback-body">{feedback.text}</div>
                {feedback.revealedAnswerLabel && (
                  <div className="feedback-answer-reveal">
                    {feedback.revealedAnswerLabel}
                  </div>
                )}
              </div>

              <div className="feedback-actions">
                <span className="feedback-key-hint">
                  [Espacio / Enter] continuar
                </span>
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={handleContinueFromFeedback}
                >
                  {feedback.outcome === 'victory'
                    ? '🏆 Reclamar Victoria'
                    : feedback.outcome === 'defeat'
                      ? '⚠️ Ver Resultado'
                      : 'Siguiente Turno ▶'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <CombatResultModal
        outcome={modalOutcome}
        zone={currentZone}
        zones={zones}
        bossName={battle.boss.name}
        settlement={settlement}
        onGoToMap={onGoToMap}
        onGoToProfile={onGoToProfile}
        onReturnToZone={() => onReturnToZone(zoneId)}
        onRetry={() => void startNewBattle()}
      />
    </section>
  );
}
