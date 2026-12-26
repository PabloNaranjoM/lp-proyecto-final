import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '../../api/client';
import type { BattleState, ZoneData } from '../../types/game';
import { CombatScreen } from './CombatScreen';

const MOCK_ZONES: ZoneData[] = [
  {
    id: 'fcnm',
    name: 'FCNM — Ciencias Naturales y Matemáticas',
    shortName: 'FCNM',
    theme: 'fcnm',
    topic: 'Variables, Tipos y Condicionales',
    description: 'Laboratorio de lógica base.',
    objective: 'Vence al Dr. Var-Null.',
    unlocked: true,
    completed: false,
    hasBoss: true,
    spawn: { x: 5, y: 6 },
    matrix: [],
    entities: [],
    boss: {
      id: 'boss_fcnm',
      name: 'Dr. Var-Null',
      sprite: 'boss_fcnm',
      maxHp: 100,
      attackName: 'SyntaxError',
      baseDamage: 16,
    },
    npcsTalked: [],
  },
  {
    id: 'fimcp',
    name: 'FIMCP — Mecánica y Ciencias de la Producción',
    shortName: 'FIMCP',
    theme: 'fimcp',
    topic: 'Lazos for y while',
    description: 'Taller de automatización.',
    objective: 'Derrota a Kronos-Loop.',
    unlocked: false,
    completed: false,
    hasBoss: true,
    spawn: { x: 5, y: 6 },
    matrix: [],
    entities: [],
    boss: {
      id: 'boss_fimcp',
      name: 'Kronos-Loop',
      sprite: 'boss_fimcp',
      maxHp: 120,
      attackName: 'OverflowError',
      baseDamage: 19,
    },
    npcsTalked: [],
  },
];

function makeBattle(overrides?: Partial<BattleState>): BattleState {
  return {
    battleId: 1,
    zoneId: 'fcnm',
    status: 'ongoing',
    turn: 1,
    player: {
      hp: 100,
      maxHp: 100,
      mp: 50,
      maxMp: 50,
      baseDamage: 20,
      critDamage: 40,
      mpRegen: 10,
      shieldActive: false,
      infiniteLoop: false,
      debuggerReady: false,
      streak: 0,
    },
    boss: {
      id: 'boss_fcnm',
      name: 'Dr. Var-Null',
      sprite: 'boss_fcnm',
      fac: 'FCNM',
      hp: 100,
      maxHp: 100,
      attackName: 'SyntaxError',
      baseDamage: 16,
    },
    intent: {
      type: 'attack',
      damage: 16,
      shieldedDamage: 6,
      label: 'SyntaxError: 16 daño',
    },
    ...overrides,
  };
}

describe('CombatScreen (RF01 y RF02 — Pablo Naranjo)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('RF01: inicia batalla, muestra atributos del jefe, intención con escudo y resumen del banco', async () => {
    vi.spyOn(apiClient, 'startBattle').mockResolvedValueOnce({
      ok: true,
      battle: makeBattle(),
    });
    vi.spyOn(apiClient, 'getZoneBossAndChallenges').mockResolvedValueOnce({
      ok: true,
      zone: {
        id: 'fcnm',
        name: MOCK_ZONES[0].name,
        shortName: 'FCNM',
        topic: MOCK_ZONES[0].topic,
      },
      boss: MOCK_ZONES[0].boss!,
      initialIntent: makeBattle().intent,
      challenges: {
        mcq: [
          { id: 'm1', question: 'Q1', options: ['a', 'b', 'c', 'd'] },
          { id: 'm2', question: 'Q2', options: ['a', 'b', 'c', 'd'] },
        ],
        bughunt: [{ id: 'b1', prompt: 'B1', lines: ['x = 1'] }],
      },
    });

    render(
      <CombatScreen
        alias="Polito"
        playerLevel={1}
        zoneId="fcnm"
        zones={MOCK_ZONES}
        onToast={vi.fn()}
        onPlayerDataChanged={vi.fn().mockResolvedValue(undefined)}
        onGoToMap={vi.fn()}
        onGoToProfile={vi.fn()}
        onReturnToZone={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('combat-boss-name')).toHaveTextContent(
        'Dr. Var-Null'
      );
    });

    expect(screen.getByTestId('combat-player-hp')).toHaveTextContent(
      '100 / 100'
    );
    expect(screen.getByTestId('combat-boss-hp')).toHaveTextContent('100 / 100');
    expect(screen.getByTestId('boss-intent-pill')).toHaveTextContent(
      'SyntaxError: 16 daño'
    );
    expect(screen.getByTestId('boss-intent-pill')).toHaveTextContent(
      'Con Escudo Try-Except: 6 daño'
    );
    expect(screen.getByText(/Banco: 2 MCQ · 1 Bugs/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Sobrecarga \/ Crítico/i })
    ).toHaveTextContent('25 MP');
    expect(
      screen.getByRole('button', { name: /Retirarse/i })
    ).toBeInTheDocument();
  });

  it('RF01 + RF02: ejecuta Debugger inline en MCQ y valida respuesta correcta revelando correctAnswer', async () => {
    const initialBattle = makeBattle();
    const afterDebuggerBattle = makeBattle({
      player: { ...initialBattle.player, mp: 35 },
    });
    const afterAnswerBattle = makeBattle({
      turn: 2,
      player: { ...initialBattle.player, hp: 84, mp: 45, streak: 1 },
      boss: { ...initialBattle.boss, hp: 80 },
      intent: {
        type: 'loop',
        damage: 9,
        shieldedDamage: 4,
        label: 'Aplicar Bucle Infinito (9 daño + -5 HP/turno)',
      },
    });

    vi.spyOn(apiClient, 'startBattle').mockResolvedValueOnce({
      ok: true,
      battle: initialBattle,
    });
    vi.spyOn(apiClient, 'getZoneBossAndChallenges').mockRejectedValueOnce(
      new Error('opcional')
    );
    vi.spyOn(apiClient, 'drawBattleChallenge').mockResolvedValueOnce({
      ok: true,
      tipo: 'mcq',
      boss: MOCK_ZONES[0].boss!,
      challenge: {
        id: 'fcnm_m1',
        question: '¿Qué tipo devuelve type(10 / 2)?',
        options: [
          "<class 'int'>",
          "<class 'float'>",
          "<class 'str'>",
          "<class 'bool'>",
        ],
        eliminatedIndices: [],
      },
      battle: initialBattle,
    });
    vi.spyOn(apiClient, 'useDebuggerMcq').mockResolvedValueOnce({
      ok: true,
      eliminatedIndices: [0, 3],
      battle: afterDebuggerBattle,
    });
    vi.spyOn(apiClient, 'submitCombatAnswer').mockResolvedValueOnce({
      ok: true,
      correct: true,
      correctAnswer: 1,
      streak: 1,
      streakBonus: 0,
      damageDealt: 20,
      damageTaken: 16,
      explanation: 'El operador "/" retorna float.',
      feedbackTitle: '¡Código Correcto! (-20 HP)',
      feedbackText: 'El operador "/" retorna float. — Dr. Var-Null ejecutó SyntaxError (-16 HP).',
      events: [{ target: 'boss', anim: 'hurt', kind: 'dmg', text: '-20' }],
      outcome: 'ongoing',
      battle: afterAnswerBattle,
    });

    const user = userEvent.setup();
    render(
      <CombatScreen
        alias="Polito"
        playerLevel={1}
        zoneId="fcnm"
        zones={MOCK_ZONES}
        onToast={vi.fn()}
        onPlayerDataChanged={vi.fn().mockResolvedValue(undefined)}
        onGoToMap={vi.fn()}
        onGoToProfile={vi.fn()}
        onReturnToZone={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('combat-skills-panel')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^⚡ Ataque Básico/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/¿Qué tipo devuelve type\(10 \/ 2\)\?/i)
      ).toBeInTheDocument();
    });

    // Sin botón Volver para evitar reroll gratis de preguntas
    expect(
      screen.queryByRole('button', { name: /Volver/i })
    ).not.toBeInTheDocument();

    // Activar Debugger inline -> descarta opciones A y D
    await user.click(
      screen.getByRole('button', { name: /Debugger \(15 MP\): -2 opciones/i })
    );
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /A\)/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /D\)/i })).toBeDisabled();
    });
    expect(screen.getByTestId('combat-player-mp')).toHaveTextContent('35 / 50');

    // Responder opción B) <class 'float'>
    await user.click(screen.getByRole('button', { name: /B\)/i }));

    await waitFor(() => {
      expect(screen.getByTestId('combat-feedback-panel')).toBeInTheDocument();
    });

    expect(screen.getByTestId('combat-boss-hp')).toHaveTextContent('80 / 100');
    expect(screen.getByTestId('combat-player-hp')).toHaveTextContent('84 / 100');
    expect(screen.getByTestId('combat-player-statuses')).toHaveTextContent(
      'Racha x1'
    );
    expect(
      screen.getByText(/Respuesta correcta: B\) <class 'float'>/i)
    ).toBeInTheDocument();
  });

  it('RF02: Escudo Try-Except mitiga Ataque Cargado y Debugger limpia Bucle Infinito al instante', async () => {
    const startWithLoop = makeBattle({
      turn: 3,
      player: {
        ...makeBattle().player,
        hp: 70,
        mp: 45,
        infiniteLoop: true,
        streak: 2,
      },
      intent: {
        type: 'heavy',
        damage: 24,
        shieldedDamage: 10,
        label: 'Ataque Cargado — SyntaxError: 24 daño',
      },
    });
    const afterClean = makeBattle({
      ...startWithLoop,
      player: { ...startWithLoop.player, mp: 30, infiniteLoop: false },
    });
    const afterShield = makeBattle({
      turn: 4,
      player: { ...afterClean.player, hp: 75, mp: 25, streak: 2 },
    });

    vi.spyOn(apiClient, 'startBattle').mockResolvedValueOnce({
      ok: true,
      battle: startWithLoop,
    });
    vi.spyOn(apiClient, 'getZoneBossAndChallenges').mockRejectedValueOnce(
      new Error('opcional')
    );
    vi.spyOn(apiClient, 'useDebuggerSkill').mockResolvedValueOnce({
      ok: true,
      instant: true,
      message: 'Debugger limpió el estado "Bucle Infinito".',
      events: [{ target: 'player', kind: 'info', text: '¡BUCLE LIMPIADO!' }],
      battle: afterClean,
    });
    vi.spyOn(apiClient, 'useCombatShield').mockResolvedValueOnce({
      ok: true,
      correct: true,
      healed: 15,
      damageDealt: 0,
      damageTaken: 10,
      feedbackTitle: 'Escudo Try-Except Activado',
      feedbackText: 'Recuperaste +15 HP y bloqueaste el 60% del ataque enemigo.',
      events: [{ target: 'player', kind: 'heal', text: '+15 HP' }],
      outcome: 'ongoing',
      battle: afterShield,
    });

    const onToast = vi.fn();
    const user = userEvent.setup();
    render(
      <CombatScreen
        alias="Polito"
        playerLevel={1}
        zoneId="fcnm"
        zones={MOCK_ZONES}
        onToast={onToast}
        onPlayerDataChanged={vi.fn().mockResolvedValue(undefined)}
        onGoToMap={vi.fn()}
        onGoToProfile={vi.fn()}
        onReturnToZone={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('combat-player-statuses')).toHaveTextContent(
        'Bucle Infinito'
      );
    });

    // 1. Limpiar Bucle Infinito sin perder el turno
    await user.click(
      screen.getByRole('button', { name: /Debugger \(Limpiar Bucle\)/i })
    );
    await waitFor(() => {
      expect(screen.getByTestId('combat-player-statuses')).not.toHaveTextContent(
        'Bucle Infinito'
      );
    });
    expect(onToast).toHaveBeenCalledWith(
      'Debugger limpió el estado "Bucle Infinito".'
    );
    expect(screen.getByTestId('combat-skills-panel')).toBeInTheDocument();

    // 2. Activar Escudo Try-Except ante Ataque Cargado
    await user.click(
      screen.getByRole('button', { name: /Escudo Try-Except/i })
    );
    await waitFor(() => {
      expect(screen.getByTestId('combat-feedback-panel')).toBeInTheDocument();
    });
    expect(screen.getByTestId('combat-feedback-panel')).toHaveTextContent(
      /Escudo Try-Except Activado/i
    );
    expect(screen.getByTestId('combat-player-statuses')).toHaveTextContent(
      'Racha x2'
    );
  });

  it('RF02 + Victoria: Caza de Bugs derrota al jefe, completa facultad, reclama recompensa y desbloquea FIMCP', async () => {
    const lowBossBattle = makeBattle({
      boss: { ...makeBattle().boss, hp: 30 },
    });
    const victoryBattle = makeBattle({
      status: 'victory',
      boss: { ...makeBattle().boss, hp: 0 },
      player: { ...makeBattle().player, mp: 35, streak: 1 },
    });

    vi.spyOn(apiClient, 'startBattle').mockResolvedValueOnce({
      ok: true,
      battle: lowBossBattle,
    });
    vi.spyOn(apiClient, 'getZoneBossAndChallenges').mockRejectedValueOnce(
      new Error('opcional')
    );
    vi.spyOn(apiClient, 'drawBattleChallenge').mockResolvedValueOnce({
      ok: true,
      tipo: 'bughunt',
      boss: MOCK_ZONES[0].boss!,
      challenge: {
        id: 'fcnm_b1',
        prompt: 'CAZA DE BUGS: Haz clic en la línea con error:',
        lines: ['nota = 60', 'if nota = 60:', '    print("OK")'],
      },
      battle: lowBossBattle,
    });
    vi.spyOn(apiClient, 'submitCombatAnswer').mockResolvedValueOnce({
      ok: true,
      correct: true,
      correctAnswer: 1,
      streak: 1,
      streakBonus: 0,
      damageDealt: 40,
      damageTaken: 0,
      explanation: 'Usa == para comparar.',
      feedbackTitle: '¡BUG CAZADO! Golpe Crítico (-40 HP)',
      feedbackText: 'Usa == para comparar. ¡Has derrotado a Dr. Var-Null!',
      events: [{ target: 'boss', anim: 'hurt', kind: 'crit', text: '¡CRÍTICO -40!' }],
      outcome: 'victory',
      battle: victoryBattle,
    });
    const completeZoneSpy = vi
      .spyOn(apiClient, 'completeZone')
      .mockResolvedValueOnce({
        ok: true,
        duplicated: false,
        message: 'Facultad completada correctamente.',
        completedZoneId: 'fcnm',
        newlyUnlocked: 'fimcp',
      });
    const claimRewardSpy = vi
      .spyOn(apiClient, 'claimFacultyReward')
      .mockResolvedValueOnce({
        ok: true,
        duplicated: false,
        message: 'Recompensa reclamada correctamente.',
        zoneId: 'fcnm',
        xpGained: 120,
        coinsGained: 75,
        totalXp: 120,
        coins: 95,
        levelData: { level: 2, currentLevelXp: 20, nextLevelXp: 140 },
      });
    const onPlayerDataChanged = vi.fn().mockResolvedValue(undefined);

    const user = userEvent.setup();
    render(
      <CombatScreen
        alias="Polito"
        playerLevel={1}
        zoneId="fcnm"
        zones={MOCK_ZONES}
        onToast={vi.fn()}
        onPlayerDataChanged={onPlayerDataChanged}
        onGoToMap={vi.fn()}
        onGoToProfile={vi.fn()}
        onReturnToZone={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('combat-skills-panel')).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole('button', { name: /Sobrecarga \/ Crítico/i })
    );
    await waitFor(() => {
      expect(screen.getByText(/if nota = 60:/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /if nota = 60:/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Reclamar Victoria/i })
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Línea con el bug: Línea 2 → if nota = 60:/i)
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Reclamar Victoria/i })
    );

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/\+120 XP · \+75 monedas/i)).toBeInTheDocument();
    });

    expect(completeZoneSpy).toHaveBeenCalledWith('Polito', 'fcnm');
    expect(claimRewardSpy).toHaveBeenCalledWith('Polito', 'fcnm');
    expect(onPlayerDataChanged).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(/FIMCP — Mecánica y Ciencias de la Producción/i)
    ).toBeInTheDocument();
  });

  it('muestra error controlado cuando el backend rechaza una facultad bloqueada (HTTP 403)', async () => {
    vi.spyOn(apiClient, 'startBattle').mockRejectedValueOnce(
      new ApiError(
        'Zona bloqueada. Debes superar la facultad anterior primero.',
        403
      )
    );
    vi.spyOn(apiClient, 'getZoneBossAndChallenges').mockRejectedValueOnce(
      new ApiError('No disponible', 403)
    );

    const onGoToMap = vi.fn();
    const user = userEvent.setup();
    render(
      <CombatScreen
        alias="Polito"
        playerLevel={1}
        zoneId="fimcp"
        zones={MOCK_ZONES}
        onToast={vi.fn()}
        onPlayerDataChanged={vi.fn().mockResolvedValue(undefined)}
        onGoToMap={onGoToMap}
        onGoToProfile={vi.fn()}
        onReturnToZone={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Zona bloqueada. Debes superar la facultad anterior primero.'
      );
    });

    await user.click(screen.getByRole('button', { name: /Ir al Mapa/i }));
    expect(onGoToMap).toHaveBeenCalledTimes(1);
  });
});
