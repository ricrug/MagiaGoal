import { Play } from 'lucide-react';
import { useCallback, useState } from 'react';
import { CustomizationPanel } from './components/CustomizationPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandscapeGuard } from './components/LandscapeGuard';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { MatchArenaView } from './components/MatchArenaView';
import { MatchSetupPanel } from './components/MatchSetupPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DEFAULT_CUSTOMIZATION, sanitizeTeamCustomization } from './data/gameData';
import type { MatchRecord, MatchStats, TeamCustomization } from './types/game';
import { computeMatchPoints } from './utils/scoring';
import { enterFullscreen, exitFullscreen } from './utils/fullscreen';

type ActiveTab = 'match' | 'customize' | 'scores';

const LOCAL_CONFIG_KEY = 'magia_goal_config_v1';
const LOCAL_MATCHES_KEY = 'magia_goal_local_matches_v1';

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

function MagiaGoalApp() {
  const [mode, setMode] = useState<'menu' | 'playing'>('menu');
  const [activeTab, setActiveTab] = useState<ActiveTab>('match');
  const [config, setConfig] = useState<TeamCustomization>(() => loadStoredConfig());
  const [localMatches, setLocalMatches] = useState<MatchRecord[]>(() => loadLocalMatches());

  const updateConfig = useCallback((next: TeamCustomization) => {
    setConfig(next);
    try {
      localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  }, []);

  const startMatch = useCallback(() => {
    void enterFullscreen();
    setMode('playing');
  }, []);

  const exitMatch = useCallback(() => {
    void exitFullscreen();
    setMode('menu');
  }, []);

  const handleMatchCompleted = (stats: MatchStats) => {
    const pointsEarned = computeMatchPoints(stats, config.difficulty);
    const localRec: MatchRecord = {
      id: `local_${Date.now()}`,
      faction: config.faction,
      captainId: config.captainId,
      opponentFaction: config.faction === 'fairies' ? 'witches' : 'fairies',
      stadiumId: config.stadiumId,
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
        onExitToMenu={exitMatch}
        onMatchCompleted={handleMatchCompleted}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#080914] text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080914]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('match')}
            className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 sm:text-xl"
          >
            Magia Goal
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="flex items-center gap-5 text-sm font-medium sm:gap-7">
            {(
              [
                { id: 'match', label: 'Partita' },
                { id: 'customize', label: 'Personalizza' },
                { id: 'scores', label: 'Punteggi' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`border-b-2 py-1 whitespace-nowrap shrink-0 transition-colors ${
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
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={startMatch}
              className="flex h-10 items-center gap-2 rounded-xl bg-pink-600 px-4 text-xs font-semibold text-white hover:bg-pink-500 whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Gioca Ora</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {activeTab === 'match' && (
          <MatchSetupPanel
            config={config}
            onChange={updateConfig}
            onStartMatch={startMatch}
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

      <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>Magia Goal · Un videogioco sviluppato da Emma</span>
          {activeTab !== 'match' && (
            <button
              type="button"
              onClick={startMatch}
              className="inline-flex items-center gap-1.5 font-semibold text-pink-400 hover:text-pink-300"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Avvia Partita Rapida
            </button>
          )}
        </div>
      </footer>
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
