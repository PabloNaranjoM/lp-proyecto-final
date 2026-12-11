import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient, ApiError } from './api/client';
import { soundEngine } from './audio/soundEngine';
import { ControlsModal } from './components/ControlsModal';
import { Toast } from './components/Toast';
import { TopHud } from './components/TopHud';
import { CombatScreen } from './features/combat/CombatScreen';
import { CampusMapScreen } from './features/exploration/CampusMapScreen';
import { ExplorationScreen } from './features/exploration/ExplorationScreen';
import { MenuScreen } from './features/menu/MenuScreen';
import { ProfileScreen } from './features/profile/ProfileScreen';
import type { ScreenId, ZoneData } from './types/game';

interface HudPlayerState {
  alias: string;
  level: number;
  coins: number;
  currentZoneId: string;
}

export function App() {
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [fading, setFading] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [controlsOpen, setControlsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [player, setPlayer] = useState<HudPlayerState | null>(null);
  const [zones, setZones] = useState<ZoneData[]>([]);
  const [combatZoneId, setCombatZoneId] = useState<string>('fcnm');

  const toastTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const switchScreen = useCallback((nextScreen: ScreenId, useFade = true) => {
    if (!useFade) {
      setScreen(nextScreen);
      return;
    }

    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
    }
    setFading(true);
    fadeTimerRef.current = window.setTimeout(() => {
      setScreen(nextScreen);
      fadeTimerRef.current = window.setTimeout(() => {
        setFading(false);
      }, 70);
    }, 170);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  const syncPlayerAndZones = useCallback(async (alias: string) => {
    const [zonesRes, profileRes] = await Promise.all([
      apiClient.listZones(alias),
      apiClient.getProfileAndRanking(alias),
    ]);

    setZones(zonesRes.zonas);
    setPlayer({
      alias: profileRes.profile.alias,
      level: profileRes.profile.level,
      coins: profileRes.profile.coins,
      currentZoneId: zonesRes.currentZoneId,
    });
  }, []);

  const refreshCurrentPlayer = useCallback(async () => {
    if (!player) return;
    try {
      await syncPlayerAndZones(player.alias);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'No se pudo sincronizar el estado con el servidor.';
      showToast(msg);
    }
  }, [player, showToast, syncPlayerAndZones]);

  const handleLoginSuccess = useCallback(
    async (aliasInput: string) => {
      const loginRes = await apiClient.loginPlayer(aliasInput);
      const resolvedAlias = loginRes.player.alias;

      setPlayer({
        alias: resolvedAlias,
        level: loginRes.player.level,
        coins: loginRes.player.coins,
        currentZoneId: loginRes.player.currentZoneId,
      });

      const zonesRes = await apiClient.listZones(resolvedAlias);
      setZones(zonesRes.zonas);
      setPlayer((prev) =>
        prev ? { ...prev, currentZoneId: zonesRes.currentZoneId } : prev
      );

      switchScreen('explore');
      showToast(
        loginRes.existed
          ? `¡Bienvenido de vuelta, ${resolvedAlias}!`
          : `¡Aventura iniciada como ${resolvedAlias}!`
      );
    },
    [showToast, switchScreen]
  );

  const handleTravelToZone = useCallback(
    async (zoneId: string) => {
      if (!player) return;
      try {
        await apiClient.travelToZone(player.alias, zoneId);
        await syncPlayerAndZones(player.alias);
        soundEngine.play('door');
        switchScreen('explore');
      } catch (err) {
        soundEngine.play('bump');
        const msg =
          err instanceof ApiError
            ? err.message
            : 'No se pudo viajar a la zona seleccionada.';
        showToast(msg);
      }
    },
    [player, showToast, switchScreen, syncPlayerAndZones]
  );

  const handleOpenMap = useCallback(() => {
    if (screen === 'combat' || !player) return;
    soundEngine.play('click');
    void refreshCurrentPlayer();
    switchScreen('map');
  }, [player, refreshCurrentPlayer, screen, switchScreen]);

  const handleOpenProfile = useCallback(() => {
    if (screen === 'combat' || !player) return;
    soundEngine.play('click');
    switchScreen('profile');
  }, [player, screen, switchScreen]);

  const handleStartCombat = useCallback(
    (zoneId: string) => {
      if (!player) return;
      soundEngine.play('click');
      setCombatZoneId(zoneId);
      switchScreen('combat');
    },
    [player, switchScreen]
  );

  const handleExitCombatTo = useCallback(
    (destination: 'map' | 'profile') => {
      if (!player) return;
      soundEngine.play('click');
      void refreshCurrentPlayer();
      switchScreen(destination);
    },
    [player, refreshCurrentPlayer, switchScreen]
  );

  const handleReturnToExplore = useCallback(
    (targetZoneId?: string) => {
      soundEngine.play('click');
      if (targetZoneId && player && targetZoneId !== player.currentZoneId) {
        setPlayer((prev) =>
          prev ? { ...prev, currentZoneId: targetZoneId } : prev
        );
      }
      void refreshCurrentPlayer();
      switchScreen('explore');
    },
    [player, refreshCurrentPlayer, switchScreen]
  );

  const handleToggleAudio = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleBackToMenu = useCallback(() => {
    soundEngine.play('click');
    switchScreen('menu');
  }, [switchScreen]);

  // Atajos globales de teclado (M = Mapa, P = Perfil, Escape = cerrar modal)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'escape' && controlsOpen) {
        setControlsOpen(false);
        return;
      }

      if (screen !== 'menu' && screen !== 'combat' && player) {
        if (key === 'm') {
          e.preventDefault();
          handleOpenMap();
        } else if (key === 'p') {
          e.preventDefault();
          handleOpenProfile();
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [controlsOpen, handleOpenMap, handleOpenProfile, player, screen]);

  const currentZone =
    zones.find((z) => z.id === player?.currentZoneId) ?? zones[0] ?? null;

  return (
    <div className="game-shell">
      {screen !== 'menu' && player && (
        <TopHud
          zoneLabel={currentZone?.shortName ?? 'ESPOL'}
          alias={player.alias}
          level={player.level}
          coins={player.coins}
          inCombat={screen === 'combat'}
          muted={muted}
          onOpenMap={handleOpenMap}
          onOpenProfile={handleOpenProfile}
          onToggleAudio={handleToggleAudio}
          onBackToMenu={handleBackToMenu}
        />
      )}

      <main className="stage-container">
        {screen === 'menu' && (
          <MenuScreen
            muted={muted}
            onToggleAudio={handleToggleAudio}
            onOpenControls={() => setControlsOpen(true)}
            onLoginSuccess={handleLoginSuccess}
          />
        )}

        {screen === 'map' && player && (
          <CampusMapScreen
            alias={player.alias}
            zones={zones}
            currentZoneId={player.currentZoneId}
            onZoneSelected={handleTravelToZone}
            onBackToRoom={() => handleReturnToExplore()}
            onToast={showToast}
          />
        )}

        {screen === 'explore' && player && (
          <ExplorationScreen
            alias={player.alias}
            zone={currentZone}
            zones={zones}
            onOpenMap={handleOpenMap}
            onOpenProfile={handleOpenProfile}
            onStartCombat={handleStartCombat}
            onTravelZone={handleTravelToZone}
            onZonesUpdated={refreshCurrentPlayer}
            onToast={showToast}
          />
        )}

        {screen === 'combat' && player && (
          <CombatScreen
            alias={player.alias}
            playerLevel={player.level}
            zoneId={combatZoneId}
            zones={zones}
            onToast={showToast}
            onPlayerDataChanged={refreshCurrentPlayer}
            onGoToMap={() => handleExitCombatTo('map')}
            onGoToProfile={() => handleExitCombatTo('profile')}
            onReturnToZone={(zId) => handleReturnToExplore(zId)}
          />
        )}

        {screen === 'profile' && player && (
          <ProfileScreen
            alias={player.alias}
            onBack={() => handleReturnToExplore()}
            onPlayerDataChanged={refreshCurrentPlayer}
            onToast={showToast}
          />
        )}

        <div className={`fade-curtain ${fading ? 'show' : ''}`} />
        <ControlsModal
          open={controlsOpen}
          onClose={() => setControlsOpen(false)}
        />
        <Toast message={toastMessage} />
      </main>
    </div>
  );
}

export default App;
