import { FastForward, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getFactionDisplayName, getStadiumDisplayName } from '../data/gameData';
import { MagiaSoccerEngine } from '../engine/MagiaSoccerEngine';
import { soundEngine } from '../engine/soundEffects';
import { enterFullscreen, exitFullscreen, isFullscreenActive } from '../utils/fullscreen';
import { useIsPortrait } from '../hooks/useIsPortrait';
import { computeMatchPoints } from '../utils/scoring';
import type {
  LiveMatchHudState,
  MatchStats,
  TeamCustomization,
  TournamentMatchContext,
} from '../types/game';
import { MobileControlsOverlay } from './MobileControlsOverlay';

interface MatchArenaViewProps {
  config: TeamCustomization;
  tournamentMatch?: TournamentMatchContext | null;
  onExitToMenu: () => void;
  onContinueTournament?: () => void;
  onMatchCompleted: (stats: MatchStats) => void | Promise<void>;
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mm = Math.floor(s / 60)
    .toString()
    .padStart(2, '0');
  const ss = (s % 60).toString().padStart(2, '0');
  return `${mm}:${ss}`;
}

export function MatchArenaView({
  config,
  tournamentMatch = null,
  onExitToMenu,
  onContinueTournament,
  onMatchCompleted,
}: MatchArenaViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MagiaSoccerEngine | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const touchMoveRef = useRef({ x: 0, y: 0 });
  const [rematchNonce, setRematchNonce] = useState(0);
  const [muted, setMuted] = useState(soundEngine.muted);

  const [hud, setHud] = useState<LiveMatchHudState>({
    playerScore: 0,
    aiScore: 0,
    timeRemaining: config.durationSec,
    playerMagicCharge: 65,
    aiMagicCharge: 40,
    activeCharacterName: config.captainId,
    activePowerName: 'Magia',
    activeBonusLabel: null,
    hasBall: false,
    isSliding: false,
    slideCooldownRatio: 0,
    isAimingShot: false,
    shootChargeRatio: 0,
    canFly: true,
    isFlying: false,
    flightFuel: 100,
    bannerText: null,
    bannerTone: 'info',
    isPaused: false,
    radarPlayers: [],
    radarBall: { x: 0, z: 0 },
    radarBonuses: [],
    radarHazard: null,
    isReplay: false,
    replayCameraLabel: null,
    replaySpeedLabel: null,
    specialGoalTitle: null,
    specialGoalSubtitle: null,
    isGoldenGoal: false,
  });

  const [finalStats, setFinalStats] = useState<MatchStats | null>(null);
  const isPortrait = useIsPortrait();

  const effectiveStadiumId = tournamentMatch?.stadiumId ?? config.stadiumId;
  const stadiumName = getStadiumDisplayName(effectiveStadiumId, config.customStadiumNames);

  // Sync combined keyboard + touch joystick movement into engine
  const syncMovementToEngine = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const keys = keysRef.current;
    let kx = 0;
    let ky = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) ky -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) ky += 1;

    const tx = touchMoveRef.current.x;
    const ty = touchMoveRef.current.y;
    const moveX = Math.abs(tx) > 0.05 ? tx : kx;
    const moveY = Math.abs(ty) > 0.05 ? ty : ky;
    engine.setInput({ moveX, moveY });
  };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    setFinalStats(null);
    const engine = new MagiaSoccerEngine(
      el,
      config,
      (nextHud) => setHud(nextHud),
      (stats) => {
        setFinalStats(stats);
        void onMatchCompleted(stats);
      },
      tournamentMatch,
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [config, tournamentMatch, rematchNonce]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.unlockAudio();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);
      syncMovementToEngine();

      const engine = engineRef.current;
      if (!engine) return;
      if (engine.getIsReplay()) {
        if (e.code === 'KeyR' || e.code === 'Enter' || e.code === 'Space') {
          engine.skipReplay();
        }
        if (e.code === 'Escape') engine.togglePause();
        return;
      }
      if (e.code === 'KeyJ') engine.triggerPass();
      if ((e.code === 'Space' || e.code === 'KeyV') && !e.repeat) {
        engine.setFlyHeld(true);
      }
      if ((e.code === 'KeyK' || e.code === 'Enter') && !e.repeat) {
        engine.setShootHeld(true);
      }
      if (e.code === 'KeyF' || e.code === 'KeyC') engine.triggerSlide();
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL') {
        engine.triggerDash();
      }
      if (e.code === 'KeyE' || e.code === 'KeyQ') engine.triggerMagic();
      if (e.code === 'Escape') engine.togglePause();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      syncMovementToEngine();
      if (e.code === 'KeyK' || e.code === 'Enter') {
        engineRef.current?.setShootHeld(false);
      }
      if (e.code === 'Space' || e.code === 'KeyV') {
        engineRef.current?.setFlyHeld(false);
      }
    };

    const onBlur = () => {
      keysRef.current.clear();
      engineRef.current?.setShootHeld(false);
      engineRef.current?.setFlyHeld(false);
      syncMovementToEngine();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Automatically pause an active match if the device is rotated to portrait
  useEffect(() => {
    if (isPortrait && !finalStats) {
      const engine = engineRef.current;
      if (engine && !engine.getPaused()) {
        engine.setPaused(true);
      }
    }
  }, [isPortrait, finalStats]);

  // Handle tablet/Android Back gesture smoothly instead of trapping or killing the app
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let exitedViaBack = false;
    window.history.pushState({ magiaGoalArena: true }, '');
    const onPopState = () => {
      if (isFullscreenActive()) {
        void exitFullscreen();
      }
      const engine = engineRef.current;
      if (engine && !engine.getPaused()) {
        engine.setPaused(true);
        window.history.pushState({ magiaGoalArena: true }, '');
        return;
      }
      exitedViaBack = true;
      onExitToMenu();
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (!exitedViaBack && window.history.state?.magiaGoalArena) {
        window.history.back();
      }
    };
  }, [onExitToMenu]);

  const toggleMute = () => {
    soundEngine.muted = !soundEngine.muted;
    setMuted(soundEngine.muted);
  };

  const handleRematch = () => {
    void enterFullscreen();
    setRematchNonce((n) => n + 1);
  };

  const handleExitToMenu = () => {
    void exitFullscreen();
    onExitToMenu();
  };

  const playerLabel = getFactionDisplayName(config.faction, config.customFactionNames);
  const aiLabel =
    tournamentMatch?.opponent.shortName ??
    getFactionDisplayName(
      config.faction === 'fairies' ? 'witches' : 'fairies',
      config.customFactionNames,
    );
  const aiFullLabel = tournamentMatch?.opponent.name ?? aiLabel;
  const aiKitColor =
    tournamentMatch?.opponent.kitPrimary ??
    (config.faction === 'fairies' ? '#a855f7' : '#ec4899');

  const handleContinueTournament = () => {
    void exitFullscreen();
    if (onContinueTournament) {
      onContinueTournament();
    } else {
      onExitToMenu();
    }
  };

  return (
    <div
      onPointerDownCapture={() => soundEngine.unlockAudio()}
      className="relative h-[100dvh] w-full overflow-hidden bg-[#080914]"
    >
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Compact Top Scoreboard Bar (<= 15% mobile height) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-white/15 bg-[#0b0d1c]/88 px-3.5 py-2 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: config.kitPrimary }}
            />
            <span className="max-w-[76px] truncate text-white sm:max-w-none">{playerLabel}</span>
          </div>

          <div className="font-mono-nums flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-base font-bold text-white sm:text-lg">
            <span>{hud.playerScore}</span>
            <span className="text-slate-400">-</span>
            <span>{hud.aiScore}</span>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
            <span className="max-w-[76px] truncate text-slate-200 sm:max-w-none">{aiLabel}</span>
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: aiKitColor }}
            />
          </div>

          <span className="text-slate-500" aria-hidden="true">
            ·
          </span>

          <span className="font-mono-nums text-xs font-bold text-amber-300 sm:text-sm">
            {hud.isGoldenGoal ? 'GOLDEN GOAL' : formatTimer(hud.timeRemaining)}
          </span>
        </div>

        {/* Active character info + Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-2">
          {hud.activeBonusLabel && !hud.isReplay && (
            <div className="rounded-xl border border-amber-300/60 bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-200 shadow-lg">
              {hud.activeBonusLabel}
            </div>
          )}

          <div className="hidden items-center gap-2 rounded-xl border border-white/15 bg-[#0b0d1c]/88 px-3 py-2 text-xs text-slate-200 md:flex">
            {tournamentMatch ? (
              <>
                <span className="font-semibold text-amber-300">{tournamentMatch.intensityLabel}</span>
                <span className="text-slate-500">·</span>
              </>
            ) : (
              <>
                <span className="font-semibold text-white">{hud.activeCharacterName}</span>
                <span className="text-slate-500">·</span>
              </>
            )}
            <span className="text-slate-300">{stadiumName}</span>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#0b0d1c]/88 text-slate-200 hover:bg-slate-800"
            aria-label={muted ? 'Attiva audio' : 'Disattiva audio'}
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#0b0d1c]/88 text-slate-200 hover:bg-slate-800"
            aria-label="Pausa"
          >
            {hud.isPaused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Non-blocking Goal / Magic Callout Banner */}
      {hud.bannerText && !hud.isPaused && !finalStats && !hud.isReplay && (
        <div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex justify-center px-4">
          <div
            className={`rounded-xl border px-5 py-2 text-center font-display text-xl font-extrabold tracking-wide shadow-xl sm:text-2xl ${
              hud.bannerTone === 'goal_player'
                ? 'border-amber-300 bg-pink-600/92 text-white'
                : hud.bannerTone === 'goal_ai'
                ? 'border-purple-300 bg-purple-900/92 text-white'
                : hud.bannerTone === 'magic'
                ? 'border-cyan-300 bg-[#121633]/92 text-cyan-100'
                : 'border-white/25 bg-[#0b0d1c]/90 text-white'
            }`}
          >
            <div>{hud.bannerText}</div>
            {hud.specialGoalSubtitle &&
              (hud.bannerTone === 'goal_player' || hud.bannerTone === 'goal_ai') && (
                <p className="mt-0.5 font-sans text-xs font-semibold tracking-normal text-amber-200">
                  {hud.specialGoalSubtitle}
                </p>
              )}
          </div>
        </div>
      )}

      {/* Multi-Angle TV Broadcast Action Replay Overlay */}
      {hud.isReplay && !hud.isPaused && !finalStats && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
          {/* Subtle top letterbox strip + broadcast camera bug */}
          <div className="bg-gradient-to-b from-[#060711]/90 via-[#060711]/55 to-transparent px-4 pt-16 pb-4 sm:px-6 sm:pt-20">
            <div className="inline-flex items-center gap-2.5 rounded-lg border border-white/15 bg-[#0b0d1c]/92 px-3.5 py-1.5 text-xs font-bold tracking-wider text-white shadow-lg">
              <span className="h-2.5 w-2.5 rounded-xs bg-red-500" aria-hidden="true" />
              <span>REPLAY</span>
              {hud.replayCameraLabel && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="text-sky-300">{hud.replayCameraLabel}</span>
                </>
              )}
              {hud.replaySpeedLabel && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono-nums text-amber-300">{hud.replaySpeedLabel}</span>
                </>
              )}
            </div>
          </div>

          {/* Bottom broadcast title bar + Skip Replay button */}
          <div className="flex items-end justify-between gap-4 bg-gradient-to-t from-[#060711]/92 via-[#060711]/65 to-transparent px-4 pt-6 pb-4 sm:px-6 sm:pb-6">
            <div>
              {hud.specialGoalTitle && (
                <p className="font-display text-lg font-extrabold tracking-wide text-white sm:text-2xl">
                  {hud.specialGoalTitle}
                </p>
              )}
              {hud.specialGoalSubtitle && (
                <p className="text-xs font-medium text-amber-200 sm:text-sm">
                  {hud.specialGoalSubtitle}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => engineRef.current?.skipReplay()}
              className="pointer-events-auto flex h-11 items-center gap-2 rounded-xl border border-white/25 bg-[#0b0d1c]/92 px-4 text-xs font-semibold text-white shadow-lg hover:bg-slate-800 sm:text-sm"
            >
              <FastForward className="h-4 w-4 text-amber-300" />
              <span>Salta Replay</span>
              <span className="hidden text-slate-400 md:inline">(R)</span>
            </button>
          </div>
        </div>
      )}

      {/* Touch Controls Overlay & Tactical Pitch Radar */}
      {!hud.isPaused && !finalStats && !hud.isReplay && (
        <>
          <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 hidden -translate-x-1/2 sm:block">
            <div className="relative h-16 w-28 overflow-hidden rounded-lg border border-white/25 bg-[#0b0d1c]/82 shadow-lg">
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/20" />
              <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20" />
              {hud.radarPlayers.map((rp, idx) => (
                <span
                  key={idx}
                  style={{
                    left: `${((rp.x + 1) * 0.5) * 100}%`,
                    top: `${((rp.z + 1) * 0.5) * 100}%`,
                    backgroundColor:
                      rp.team === 'player'
                        ? rp.isActive
                          ? '#fde047'
                          : config.kitPrimary
                        : aiKitColor,
                  }}
                  className={`absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    rp.isActive ? 'ring-2 ring-white' : ''
                  }`}
                />
              ))}
              {hud.radarBonuses.map((rb, idx) => (
                <span
                  key={`b_${idx}`}
                  style={{
                    left: `${((rb.x + 1) * 0.5) * 100}%`,
                    top: `${((rb.z + 1) * 0.5) * 100}%`,
                    backgroundColor: rb.color,
                  }}
                  className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-white/90"
                />
              ))}
              {hud.radarHazard && (
                <span
                  style={{
                    left: `${((hud.radarHazard.x + 1) * 0.5) * 100}%`,
                    top: `${((hud.radarHazard.z + 1) * 0.5) * 100}%`,
                    backgroundColor: hud.radarHazard.color,
                  }}
                  className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-amber-200 ring-2 ring-fuchsia-400/70"
                />
              )}
              <span
                style={{
                  left: `${((hud.radarBall.x + 1) * 0.5) * 100}%`,
                  top: `${((hud.radarBall.z + 1) * 0.5) * 100}%`,
                }}
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-900 bg-white"
              />
            </div>
          </div>

          <MobileControlsOverlay
            hasBall={hud.hasBall}
            isSliding={hud.isSliding}
            slideCooldownRatio={hud.slideCooldownRatio}
            isAimingShot={hud.isAimingShot}
            shootChargeRatio={hud.shootChargeRatio}
            canFly={hud.canFly}
            isFlying={hud.isFlying}
            flightFuel={hud.flightFuel}
            magicCharge={hud.playerMagicCharge}
            powerName={hud.activePowerName}
            onMove={(x, y) => {
              touchMoveRef.current = { x, y };
              syncMovementToEngine();
            }}
            onPass={() => engineRef.current?.triggerPass()}
            onShootStart={() => engineRef.current?.setShootHeld(true)}
            onShootEnd={() => engineRef.current?.setShootHeld(false)}
            onSlide={() => engineRef.current?.triggerSlide()}
            onDash={() => engineRef.current?.triggerDash()}
            onMagic={() => engineRef.current?.triggerMagic()}
            onFlyStart={() => engineRef.current?.setFlyHeld(true)}
            onFlyEnd={() => engineRef.current?.setFlyHeld(false)}
          />
        </>
      )}

      {/* Pause Modal */}
      {hud.isPaused && !finalStats && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060711]/80 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#111328] p-6 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">Partita in Pausa</h2>
            <p className="mt-1 text-sm text-slate-300">{stadiumName}</p>

            <div className="mt-4 rounded-xl border border-white/10 bg-[#0b0d1c] p-3.5 text-xs text-slate-300">
              <p className="font-semibold text-white">Comandi in Campo</p>
              <p className="mt-1.5">
                <span className="text-pink-300">Con palla:</span> Passa (J) · Tieni Tira (K) + direzioni per mirare · Magia (E)
              </p>
              <p className="mt-1">
                <span className="text-emerald-300">Senza palla:</span> Scivolata (K / F) per rubare palla · Cambia (J) · Scatto (Shift)
              </p>
              <p className="mt-1">
                <span className="text-sky-300">Salto{hud.canFly ? ' & Ali' : ''}:</span>{' '}
                {hud.canFly
                  ? 'Tocca Spazio / V per saltare, tieni premuto per volare'
                  : 'Premi Spazio / V per saltare e intercettare palle alte'}
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-pink-600 px-4 font-semibold text-white hover:bg-pink-500"
              >
                <Play className="h-4 w-4" />
                Riprendi Partita
              </button>
              <button
                type="button"
                onClick={handleRematch}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 font-semibold text-slate-100 hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
                Ricomincia Match
              </button>
              <button
                type="button"
                onClick={handleExitToMenu}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-transparent px-4 font-medium text-slate-300 hover:bg-white/5"
              >
                <X className="h-4 w-4" />
                Torna al Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Result Summary Modal */}
      {finalStats && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060711]/85 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#111328] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-pink-300">
                  {tournamentMatch
                    ? `${tournamentMatch.roundLabel} · ${stadiumName}`
                    : stadiumName}
                </p>
                <h2 className="font-display text-2xl font-bold text-white">
                  {tournamentMatch
                    ? finalStats.playerScore > finalStats.aiScore
                      ? tournamentMatch.roundLabel === 'Finale'
                        ? 'Campioni del Torneo!'
                        : 'Qualificazione!'
                      : 'Eliminazione dal Torneo'
                    : finalStats.playerScore > finalStats.aiScore
                    ? 'Vittoria!'
                    : finalStats.playerScore === finalStats.aiScore
                    ? 'Pareggio Spettacolare'
                    : 'Sconfitta'}
                </h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <Trophy className="h-6 w-6" />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0d1c] px-5 py-4">
              <div className="text-left">
                <p className="text-xs text-slate-400">{playerLabel}</p>
                <p className="font-mono-nums text-3xl font-bold text-white">
                  {finalStats.playerScore}
                </p>
              </div>
              <span className="text-sm font-semibold text-slate-500">VS</span>
              <div className="text-right">
                <p className="text-xs text-slate-400">{aiFullLabel}</p>
                <p className="font-mono-nums text-3xl font-bold text-slate-200">
                  {finalStats.aiScore}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs text-slate-400">Gol Magici</p>
                <p className="font-mono-nums mt-0.5 text-lg font-bold text-pink-300">
                  {finalStats.magicGoals}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs text-slate-400">Tiri / Pass.</p>
                <p className="font-mono-nums mt-0.5 text-lg font-bold text-slate-100">
                  {finalStats.shots} / {finalStats.passes}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs text-slate-400">Palle Rubate</p>
                <p className="font-mono-nums mt-0.5 text-lg font-bold text-emerald-300">
                  {finalStats.steals}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs text-slate-400">Punti</p>
                <p className="font-mono-nums mt-0.5 text-lg font-bold text-amber-300">
                  +{computeMatchPoints(finalStats, config.difficulty)}
                </p>
              </div>
            </div>

            <p className="mt-3 text-center text-xs text-slate-400">
              {tournamentMatch
                ? 'Tabellone del torneo e storico aggiornati automaticamente.'
                : 'Risultato e punti salvati nello storico locale.'}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {tournamentMatch ? (
                <button
                  type="button"
                  onClick={handleContinueTournament}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-bold text-slate-950 hover:bg-amber-400"
                >
                  <Trophy className="h-4 w-4" />
                  {finalStats.playerScore > finalStats.aiScore &&
                  tournamentMatch.roundLabel === 'Finale'
                    ? 'Ritira la Coppa!'
                    : 'Tabellone Torneo'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRematch}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-pink-600 px-4 text-sm font-semibold text-white hover:bg-pink-500"
                >
                  <RotateCcw className="h-4 w-4" />
                  Rivincita
                </button>
              )}
              <button
                type="button"
                onClick={handleExitToMenu}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-slate-100 hover:bg-white/10"
              >
                Menu Principale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
