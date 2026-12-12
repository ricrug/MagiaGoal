import { Play } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { CustomizationPanel } from './components/CustomizationPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeLauncher } from './components/HomeLauncher';
import { LandscapeGuard } from './components/LandscapeGuard';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { MatchArenaView } from './components/MatchArenaView';
import {
  MatchSetupModal,
  type SelectedGameMode,
  type SetupModalStep,
} from './components/MatchSetupModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TournamentChampionModal } from './components/TournamentChampionModal';
import { TournamentPanel } from './components/TournamentPanel';
import { UpdatePromptBanner } from './components/UpdatePromptBanner';
import { useAppUpdateCheck } from './hooks/useAppUpdateCheck';
import {
  DEFAULT_CUSTOMIZATION,
  getFactionDisplayName,
  sanitizeTeamCustomization,
} from './data/gameData';
import {
  advanceTournamentAfterMatch,
  createTournament,
  getOpponentForFixture,
  getPlayerCurrentFixture,
  ROUND_INTENSITY_META,
  ROUND_LABELS,
  syncPlayerTeamInTournament,
} from './data/tournamentData';
import type {
  MatchRecord,
  MatchStats,
  TeamCustomization,
  TournamentMatchContext,
  TournamentState,
} from './types/game';
import { enterFullscreen, lockLandscapeOrientation } from './utils/fullscreen';
import { computeMatchPoints } from './utils/scoring';

type ActiveTab = 'match' | 'tournament' | 'customize' | 'scores';

const LOCAL_CONFIG_KEY = 'magia_goal_config_v1';
const LOCAL_MATCHES_KEY = 'magia_goal_local_matches_v1';
const LOCAL_TOURNAMENT_KEY = 'magia_goal_tournament_v1';

function loadStoredConfig(): TeamCustomization {
  try {
    const raw = localStorage.getItem(LOCAL_CONFIG_KEY);
    if (!raw) return DEFAULT_CUSTOMIZATION;
    const parsed = JSON.parse(raw) as Partial<TeamCustomization>;
    return sanitizeTeamCustomization(parsed);
  } catch {
    return DEFAULT_CUSTOMIZATION;
  }
}

function loadLocalMatches(): MatchRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_MATCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredTournament(config: TeamCustomization): TournamentState {
  try {
    const raw = localStorage.getItem(LOCAL_TOURNAMENT_KEY);
    if (!raw) return createTournament(config, 0);
    const parsed = JSON.parse(raw) as TournamentState;
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray(parsed.fixtures) &&
      parsed.fixtures.length === 15 &&
      parsed.teams
    ) {
      return syncPlayerTeamInTournament(parsed, config);
    }
    return createTournament(config, 0);
  } catch {
    return createTournament(config, 0);
  }
}

function saveTournament(state: TournamentState): void {
  try {
    localStorage.setItem(LOCAL_TOURNAMENT_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota
  }
}

function MagiaGoalApp() {
  const [mode, setMode] = useState<'menu' | 'playing'>('menu');
  const [activeTab, setActiveTab] = useState<ActiveTab>('match');
  const [config, setConfig] = useState<TeamCustomization>(() => loadStoredConfig());
  const [localMatches, setLocalMatches] = useState<MatchRecord[]>(() => loadLocalMatches());
  const [tournament, setTournament] = useState<TournamentState>(() =>
    loadStoredTournament(loadStoredConfig()),
  );
  const [activeTournamentMatch, setActiveTournamentMatch] =
    useState<TournamentMatchContext | null>(null);
  const [showChampionModal, setShowChampionModal] = useState(false);
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [setupModalStep, setSetupModalStep] = useState<SetupModalStep>('mode');
  const [setupModalMode, setSetupModalMode] = useState<SelectedGameMode>('quick');
  const justWonTournamentRef = useRef(false);
  const { updateAvailable, remoteAppVersion, isReloading, applyUpdate, dismissUpdate } =
    useAppUpdateCheck({
      isMatchInProgress: mode === 'playing',
    });

  const updateConfig = useCallback((next: TeamCustomization) => {
    setConfig(next);
    setTournament((prev) => {
      const synced = syncPlayerTeamInTournament(prev, next);
      saveTournament(synced);
      return synced;
    });
    try {
      localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  }, []);

  const openSetupModal = useCallback(
    (step: SetupModalStep = 'mode', initialMode: SelectedGameMode = 'quick') => {
      setSetupModalStep(step);
      setSetupModalMode(initialMode);
      setSetupModalOpen(true);
    },
    [],
  );

  const startQuickMatch = useCallback(() => {
    setSetupModalOpen(false);
    setActiveTournamentMatch(null);
    justWonTournamentRef.current = false;
    void enterFullscreen();
    setMode('playing');
  }, []);

  const launchTournamentFromState = useCallback((state: TournamentState) => {
    const fixture = getPlayerCurrentFixture(state);
    if (!fixture) return;
    const opponent = getOpponentForFixture(state, fixture);
    if (!opponent) return;

    setSetupModalOpen(false);
    justWonTournamentRef.current = false;
    setActiveTournamentMatch({
      round: state.currentRound,
      roundLabel: ROUND_LABELS[state.currentRound],
      intensityLabel: ROUND_INTENSITY_META[state.currentRound].label,
      opponent,
      stadiumId: fixture.stadiumId,
      isKnockout: true,
    });
    void enterFullscreen();
    setMode('playing');
  }, []);

  const startTournamentMatch = useCallback(() => {
    launchTournamentFromState(tournament);
  }, [launchTournamentFromState, tournament]);

  const handleResetTournament = useCallback(() => {
    const fresh = createTournament(config, tournament.championshipsWon);
    setTournament(fresh);
    saveTournament(fresh);
    setShowChampionModal(false);
    return fresh;
  }, [config, tournament.championshipsWon]);

  const handleModalStartTournament = useCallback(
    (startFresh: boolean) => {
      const targetState =
        startFresh || tournament.status !== 'active' ? handleResetTournament() : tournament;
      launchTournamentFromState(targetState);
    },
    [handleResetTournament, launchTournamentFromState, tournament],
  );

  const handleModalOpenBracket = useCallback(
    (startFresh: boolean) => {
      if (startFresh || tournament.status !== 'active') {
        handleResetTournament();
      }
      setSetupModalOpen(false);
      setActiveTab('tournament');
    },
    [handleResetTournament, tournament.status],
  );

  const exitMatchToMenu = useCallback(() => {
    // Keep fullscreen & landscape lock active when returning to menu!
    void lockLandscapeOrientation();
    setActiveTournamentMatch(null);
    setMode('menu');
    if (justWonTournamentRef.current) {
      justWonTournamentRef.current = false;
      setActiveTab('tournament');
      setShowChampionModal(true);
    }
  }, []);

  const continueToTournamentBracket = useCallback(() => {
    void lockLandscapeOrientation();
    setActiveTournamentMatch(null);
    setActiveTab('tournament');
    setMode('menu');
    if (justWonTournamentRef.current) {
      justWonTournamentRef.current = false;
      setShowChampionModal(true);
    }
  }, []);

  const handleMatchCompleted = (stats: MatchStats) => {
    const pointsEarned = computeMatchPoints(stats, config.difficulty);
    const localRec: MatchRecord = {
      id: `local_${Date.now()}`,
      faction: config.faction,
      captainId: config.captainId,
      opponentFaction:
        activeTournamentMatch?.opponent.faction ??
        (config.faction === 'fairies' ? 'witches' : 'fairies'),
      stadiumId: activeTournamentMatch?.stadiumId ?? config.stadiumId,
      difficulty: config.difficulty,
      playerScore: stats.playerScore,
      aiScore: stats.aiScore,
      magicGoals: stats.magicGoals,
      pointsEarned,
      durationSec: config.durationSec,
      createdAtMs: Date.now(),
    };

    const nextLocal = [localRec, ...localMatches].slice(0, 30);
    setLocalMatches(nextLocal);
    try {
      localStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(nextLocal));
    } catch {
      // ignore storage quota
    }

    if (activeTournamentMatch) {
      setTournament((prev) => {
        const advanced = advanceTournamentAfterMatch(prev, stats);
        saveTournament(advanced);
        if (advanced.status === 'won' && prev.status !== 'won') {
          justWonTournamentRef.current = true;
        }
        return advanced;
      });
    }
  };

  const handleClearHistory = () => {
    setLocalMatches([]);
    try {
      localStorage.removeItem(LOCAL_MATCHES_KEY);
    } catch {
      // ignore
    }
  };

  if (mode === 'playing') {
    return (
      <MatchArenaView
        config={config}
        tournamentMatch={activeTournamentMatch}
        onExitToMenu={exitMatchToMenu}
        onContinueTournament={continueToTournamentBracket}
        onMatchCompleted={handleMatchCompleted}
      />
    );
  }

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#080914] text-slate-100">
      {/* Compact 3-Zone Top Bar Contract (48px height, zero scrolling) */}
      <header className="z-30 h-12 shrink-0 border-b border-white/10 bg-[#080914]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('match')}
            className="font-display text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 sm:text-xl"
          >
            Magia Goal
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="flex items-center gap-4 text-xs font-medium sm:gap-7 sm:text-sm">
            {(
              [
                { id: 'match', label: 'Home' },
                { id: 'tournament', label: 'Torneo' },
                { id: 'customize', label: 'Personalizza' },
                { id: 'scores', label: 'Punteggi' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex h-12 items-center border-b-2 whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === item.id
                    ? 'border-pink-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'tournament' && tournament.status === 'active') {
                  startTournamentMatch();
                } else {
                  openSetupModal('mode', activeTab === 'tournament' ? 'tournament' : 'quick');
                }
              }}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-pink-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-pink-500 whitespace-nowrap shrink-0 sm:px-4"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{activeTab === 'tournament' ? 'Gioca Torneo' : 'Gioca'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Fixed-Viewport Zero-Scroll Main Stage */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'match' && (
          <HomeLauncher
            config={config}
            tournament={tournament}
            updateAvailable={updateAvailable}
            isUpdating={isReloading}
            onApplyUpdate={() => {
              void applyUpdate();
            }}
            onOpenSetupModal={openSetupModal}
            onQuickLaunch={startQuickMatch}
            onOpenTournamentTab={() => setActiveTab('tournament')}
            onOpenCustomizeTab={() => setActiveTab('customize')}
          />
        )}

        {activeTab === 'tournament' && (
          <TournamentPanel
            tournament={tournament}
            config={config}
            onPlayNextMatch={startTournamentMatch}
            onResetTournament={handleResetTournament}
            onOpenChampionCelebration={() => setShowChampionModal(true)}
          />
        )}

        {activeTab === 'customize' && (
          <CustomizationPanel config={config} onChange={updateConfig} />
        )}

        {activeTab === 'scores' && (
          <LeaderboardPanel
            localMatches={localMatches}
            config={config}
            onClearHistory={handleClearHistory}
          />
        )}
      </main>

      <MatchSetupModal
        isOpen={setupModalOpen}
        initialStep={setupModalStep}
        initialMode={setupModalMode}
        config={config}
        tournament={tournament}
        onChangeConfig={updateConfig}
        onClose={() => setSetupModalOpen(false)}
        onStartQuickMatch={startQuickMatch}
        onStartTournamentMatch={handleModalStartTournament}
        onOpenTournamentBracket={handleModalOpenBracket}
      />

      {showChampionModal && (
        <TournamentChampionModal
          tournament={tournament}
          championTeamName={getFactionDisplayName(config.faction, config.customFactionNames)}
          kitPrimary={config.kitPrimary}
          kitSecondary={config.kitSecondary}
          onStartNewTournament={handleResetTournament}
          onCloseToBracket={() => setShowChampionModal(false)}
        />
      )}

      <UpdatePromptBanner
        visible={updateAvailable}
        remoteAppVersion={remoteAppVersion}
        isReloading={isReloading}
        onReload={() => {
          void applyUpdate();
        }}
        onDismiss={dismissUpdate}
      />

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MagiaGoalApp />
      <LandscapeGuard />
    </ErrorBoundary>
  );
}
