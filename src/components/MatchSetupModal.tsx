import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Pencil,
  Play,
  RotateCcw,
  Shuffle,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DIFFICULTIES,
  FAIRIES_ROSTER,
  STADIUMS,
  WITCHES_ROSTER,
  getCharacterById,
  getCharacterDisplayName,
  getFactionDisplayName,
  getStadiumById,
  getStadiumDisplayName,
} from '../data/gameData';
import { ROUND_LABELS } from '../data/tournamentData';
import type { Faction, StadiumId, TeamCustomization, TournamentState } from '../types/game';
import { CharacterSpriteCanvas } from './CharacterSpriteCanvas';

export type SetupModalStep = 'mode' | 'team' | 'stadium';
export type SelectedGameMode = 'quick' | 'tournament';

interface MatchSetupModalProps {
  isOpen: boolean;
  initialStep: SetupModalStep;
  initialMode: SelectedGameMode;
  config: TeamCustomization;
  tournament: TournamentState;
  onChangeConfig: (next: TeamCustomization) => void;
  onClose: () => void;
  onStartQuickMatch: () => void;
  onStartTournamentMatch: (startFresh: boolean) => void;
  onOpenTournamentBracket: (startFresh: boolean) => void;
}

export function MatchSetupModal({
  isOpen,
  initialStep,
  initialMode,
  config,
  tournament,
  onChangeConfig,
  onClose,
  onStartQuickMatch,
  onStartTournamentMatch,
  onOpenTournamentBracket,
}: MatchSetupModalProps) {
  const [step, setStep] = useState<SetupModalStep>(initialStep);
  const [selectedMode, setSelectedMode] = useState<SelectedGameMode>(initialMode);
  const [startFreshTournament, setStartFreshTournament] = useState(
    tournament.status !== 'active',
  );
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [editingCharId, setEditingCharId] = useState<string | null>(null);
  const [charNameDraft, setCharNameDraft] = useState('');
  const [editingStadiumId, setEditingStadiumId] = useState<StadiumId | null>(null);
  const [stadiumNameDraft, setStadiumNameDraft] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSelectedMode(initialMode);
    setStep(initialMode === 'tournament' && initialStep === 'stadium' ? 'team' : initialStep);
    setStartFreshTournament(tournament.status !== 'active');
    setEditingCharId(null);
    setEditingStadiumId(null);
  }, [isOpen, initialMode, initialStep, tournament.status]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const roster = config.faction === 'fairies' ? FAIRIES_ROSTER : WITCHES_ROSTER;
  const fairiesLabel = getFactionDisplayName('fairies', config.customFactionNames);
  const witchesLabel = getFactionDisplayName('witches', config.customFactionNames);
  const activeFactionLabel = getFactionDisplayName(config.faction, config.customFactionNames);
  const activeCaptain = getCharacterById(config.captainId);
  const activeCaptainName = getCharacterDisplayName(
    activeCaptain.id,
    config.customCharacterNames,
  );
  const activeStadiumName = getStadiumDisplayName(config.stadiumId, config.customStadiumNames);

  const steps: Array<{ id: SetupModalStep; num: string; label: string }> =
    selectedMode === 'tournament'
      ? [
          { id: 'mode', num: '01', label: 'Modalità' },
          { id: 'team', num: '02', label: 'Squadra' },
        ]
      : [
          { id: 'mode', num: '01', label: 'Modalità' },
          { id: 'team', num: '02', label: 'Squadra' },
          { id: 'stadium', num: '03', label: 'Stadio' },
        ];

  const handleFactionSwitch = (faction: Faction) => {
    if (faction === config.faction) return;
    setEditingCharId(null);
    if (faction === 'fairies') {
      const ids =
        config.teamSize === 6
          ? FAIRIES_ROSTER.map((c) => c.id)
          : ['bluma', 'estelle', 'alya'];
      onChangeConfig({
        ...config,
        faction: 'fairies',
        captainId: 'bluma',
        squadIds: ids,
        kitPrimary: '#ec4899',
        kitSecondary: '#fde047',
        wingStyle: 'iridescent',
      });
    } else {
      const ids =
        config.teamSize === 6
          ? WITCHES_ROSTER.map((c) => c.id)
          : ['ixia', 'darcia', 'stormia'];
      onChangeConfig({
        ...config,
        faction: 'witches',
        captainId: 'ixia',
        squadIds: ids,
        kitPrimary: '#7e22ce',
        kitSecondary: '#38bdf8',
        wingStyle: 'shadow',
      });
    }
  };

  const handleTeamSizeChange = (nextSize: 3 | 6) => {
    if (nextSize === config.teamSize) return;
    if (nextSize === 6) {
      const ordered = [
        config.captainId,
        ...roster.filter((c) => c.id !== config.captainId).map((c) => c.id),
      ].slice(0, 6);
      onChangeConfig({ ...config, teamSize: 6, squadIds: ordered });
    } else {
      const three = [
        config.captainId,
        ...roster.filter((c) => c.id !== config.captainId).slice(0, 2).map((c) => c.id),
      ];
      onChangeConfig({ ...config, teamSize: 3, squadIds: three });
    }
  };

  const handleSelectCharacter = (charId: string) => {
    if (config.teamSize === 6) {
      const nextSquad = [
        charId,
        ...roster.filter((c) => c.id !== charId).map((c) => c.id),
      ].slice(0, 6);
      onChangeConfig({ ...config, captainId: charId, squadIds: nextSquad });
      return;
    }
    const remaining = config.squadIds.filter((id) => id !== charId);
    const nextSquad = [
      charId,
      remaining[0] ?? roster.find((c) => c.id !== charId)?.id ?? charId,
      remaining[1] ??
        roster.find((c) => c.id !== charId && c.id !== remaining[0])?.id ??
        charId,
    ];
    onChangeConfig({ ...config, captainId: charId, squadIds: nextSquad });
  };

  const handleToggleTeammate = (charId: string) => {
    if (charId === config.captainId || config.teamSize === 6) return;
    if (config.squadIds.includes(charId)) {
      const fallback = roster.find((c) => !config.squadIds.includes(c.id));
      if (!fallback) return;
      onChangeConfig({
        ...config,
        squadIds: config.squadIds.map((id) => (id === charId ? fallback.id : id)),
      });
    } else {
      onChangeConfig({
        ...config,
        squadIds: [
          config.captainId,
          charId,
          config.squadIds[1] === config.captainId ? config.squadIds[2] : config.squadIds[1],
        ],
      });
    }
  };

  const commitCharacterRename = (charId: string) => {
    const trimmed = charNameDraft.trim();
    const nextMap = { ...(config.customCharacterNames ?? {}) };
    if (trimmed) nextMap[charId] = trimmed;
    else delete nextMap[charId];
    onChangeConfig({ ...config, customCharacterNames: nextMap });
    setEditingCharId(null);
  };

  const commitStadiumRename = (stadiumId: StadiumId) => {
    const trimmed = stadiumNameDraft.trim();
    const nextMap = { ...(config.customStadiumNames ?? {}) };
    if (trimmed) nextMap[stadiumId] = trimmed;
    else delete nextMap[stadiumId];
    onChangeConfig({ ...config, customStadiumNames: nextMap });
    setEditingStadiumId(null);
  };

  const pickRandomQuickStadium = () => {
    const others = STADIUMS.filter((s) => s.id !== config.stadiumId);
    const next = others[Math.floor(Math.random() * others.length)] ?? STADIUMS[0];
    onChangeConfig({ ...config, stadiumId: next.id });
  };

  const handleBack = () => {
    if (step === 'stadium') setStep('team');
    else if (step === 'team') setStep('mode');
  };

  const handlePrimaryNext = () => {
    if (step === 'mode') {
      setStep('team');
      return;
    }
    if (step === 'team') {
      if (selectedMode === 'tournament') {
        onStartTournamentMatch(startFreshTournament);
      } else {
        setStep('stadium');
      }
      return;
    }
    onStartQuickMatch();
  };

  const currentStepIndex = steps.findIndex((s) => s.id === step);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04050d]/82 p-2 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Configura Partita"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[95dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0d1022] shadow-2xl shadow-black/60">
        {/* Compact Modal Header with Stepper */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#090b18] px-3 py-2 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2">
            {currentStepIndex > 0 && (
              <button
                type="button"
                onClick={handleBack}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Passo precedente"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}

            <nav
              aria-label="Passaggi selezione"
              className="flex items-center gap-1.5 overflow-x-auto sm:gap-2.5"
            >
              {steps.map((s, idx) => {
                const isActive = s.id === step;
                const isDone = idx < currentStepIndex;
                return (
                  <div key={s.id} className="flex items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => setStep(s.id)}
                      className={`flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors sm:text-sm ${
                        isActive
                          ? 'bg-pink-600/20 text-white'
                          : isDone
                          ? 'text-pink-300 hover:text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className="font-mono-nums text-[11px] opacity-75">{s.num}.</span>
                      <span>{s.label}</span>
                    </button>
                    {idx < steps.length - 1 && (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Chiudi"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 sm:px-6 sm:py-5">
          {/* STEP 1: MODALITÀ DI GIOCO */}
          {step === 'mode' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white sm:text-2xl">
                  Scegli la modalità di gioco
                </h2>
                <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
                  Gioca una partita veloce scegliendo lo stadio oppure affronta il torneo a 16
                  squadre con stadi casuali.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                {/* Partita Rapida */}
                <button
                  type="button"
                  onClick={() => setSelectedMode('quick')}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-colors sm:p-5 ${
                    selectedMode === 'quick'
                      ? 'border-pink-500 bg-[#171936]'
                      : 'border-white/10 bg-[#111328] hover:border-white/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-600/20 text-pink-400">
                        <Swords className="h-5 w-5" />
                      </div>
                      {selectedMode === 'quick' && (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pink-600 text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    <h3 className="font-display mt-3 text-base font-bold text-white sm:text-lg">
                      Partita Rapida
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      Sfida immediata in amichevole: selezioni la tua squadra, il formato e lo
                      stadio fluttuante che preferisci.
                    </p>
                  </div>
                  <p className="mt-3 border-t border-white/10 pt-2.5 text-[11px] font-medium text-slate-400">
                    Stadio a scelta · Difficoltà e durata personalizzabili
                  </p>
                </button>

                {/* Torneo 16 Squadre */}
                <button
                  type="button"
                  onClick={() => setSelectedMode('tournament')}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-colors sm:p-5 ${
                    selectedMode === 'tournament'
                      ? 'border-amber-400 bg-[#191834]'
                      : 'border-white/10 bg-[#111328] hover:border-white/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                        <Trophy className="h-5 w-5" />
                      </div>
                      {selectedMode === 'tournament' && (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-slate-950">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    <h3 className="font-display mt-3 text-base font-bold text-white sm:text-lg">
                      Torneo Coppa delle Stelle
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      16 squadre ad eliminazione diretta dagli Ottavi alla Finale con difficoltà
                      crescente e Golden Goal.
                    </p>
                  </div>
                  <p className="mt-3 border-t border-white/10 pt-2.5 text-[11px] font-medium text-amber-300">
                    Stadi casuali ad ogni turno · {tournament.championshipsWon}{' '}
                    {tournament.championshipsWon === 1 ? 'coppa vinta' : 'coppe vinte'}
                  </p>
                </button>
              </div>

              {/* Compact Rules Strip (fits comfortably on mobile landscape) */}
              <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-3.5 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-medium text-slate-400">
                    {selectedMode === 'tournament'
                      ? 'Difficoltà base IA (cresce ad ogni turno)'
                      : 'Livello IA Avversaria'}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {DIFFICULTIES.map((diff) => (
                      <button
                        key={diff.id}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, difficulty: diff.id })}
                        className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-colors ${
                          config.difficulty === diff.id
                            ? 'border-pink-400 bg-pink-500/15 text-white'
                            : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="text-xs font-semibold leading-tight">{diff.label}</span>
                        <span className="font-mono-nums text-[10px] text-amber-300">
                          x{diff.multiplier}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-slate-400">Durata Partita</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([90, 120, 180] as const).map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, durationSec: sec })}
                        className={`flex min-h-[44px] items-center justify-center rounded-xl border px-2 text-xs font-semibold transition-colors ${
                          config.durationSec === sec
                            ? 'border-pink-400 bg-pink-500/15 text-white'
                            : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="font-mono-nums">
                          {Math.floor(sec / 60)}:{(sec % 60).toString().padStart(2, '0')}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Active Tournament Continue vs Restart Toggle */}
              {selectedMode === 'tournament' && tournament.status === 'active' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-500/8 px-3.5 py-2.5 text-xs">
                  <div className="text-slate-200">
                    Torneo in corso:{' '}
                    <span className="font-semibold text-amber-300">
                      {ROUND_LABELS[tournament.currentRound]}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-[#080914] p-1">
                    <button
                      type="button"
                      onClick={() => setStartFreshTournament(false)}
                      className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors ${
                        !startFreshTournament
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Continua
                    </button>
                    <button
                      type="button"
                      onClick={() => setStartFreshTournament(true)}
                      className={`flex min-h-[36px] items-center gap-1 rounded-md px-3 text-xs font-semibold transition-colors ${
                        startFreshTournament
                          ? 'bg-pink-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <RotateCcw className="h-3 w-3" />
                      Nuovo
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: SQUADRA E FORMAZIONE */}
          {step === 'team' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <h2 className="font-display text-lg font-bold text-white sm:text-2xl">
                    Scegli la tua squadra
                  </h2>
                  <p className="text-xs text-slate-400">
                    {config.teamSize === 6
                      ? 'Formazione completa a 6 giocatrici · Seleziona il capitano titolare'
                      : 'Seleziona il capitano e due compagne titolari'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Faction Segmented Control */}
                  <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#080914] p-1">
                    <button
                      type="button"
                      onClick={() => handleFactionSwitch('fairies')}
                      className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        config.faction === 'fairies'
                          ? 'bg-pink-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {fairiesLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFactionSwitch('witches')}
                      className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        config.faction === 'witches'
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {witchesLabel}
                    </button>
                  </div>

                  {/* Team Size Segmented Control */}
                  <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#080914] p-1">
                    <button
                      type="button"
                      onClick={() => handleTeamSizeChange(3)}
                      className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                        config.teamSize === 3
                          ? 'bg-cyan-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      3 vs 3
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTeamSizeChange(6)}
                      className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                        config.teamSize === 6
                          ? 'bg-cyan-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      6 vs 6
                    </button>
                  </div>
                </div>
              </div>

              {/* Compact Roster Grid */}
              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
                {roster.map((char) => {
                  const isCaptain = config.captainId === char.id;
                  const inSquad = config.squadIds.includes(char.id);
                  const displayName = getCharacterDisplayName(
                    char.id,
                    config.customCharacterNames,
                  );
                  const isEditing = editingCharId === char.id;

                  return (
                    <div
                      key={char.id}
                      className={`flex flex-col justify-between rounded-xl border p-2.5 transition-colors sm:p-3 ${
                        isCaptain
                          ? 'border-pink-400 bg-[#171936]'
                          : inSquad
                          ? 'border-cyan-400/50 bg-[#131630]'
                          : 'border-white/10 bg-[#111328] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="shrink-0 rounded-lg border border-white/10 bg-[#080914] p-0.5">
                          <CharacterSpriteCanvas
                            character={char}
                            kitPrimary={config.kitPrimary}
                            kitSecondary={config.kitSecondary}
                            wingStyle={config.wingStyle}
                            frameIdx={isCaptain ? 4 : 0}
                            size={56}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          {isEditing ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                maxLength={20}
                                autoFocus
                                value={charNameDraft}
                                onChange={(e) => setCharNameDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitCharacterRename(char.id);
                                  if (e.key === 'Escape') setEditingCharId(null);
                                }}
                                placeholder={char.name}
                                className="h-8 min-w-0 flex-1 rounded-lg border border-pink-400 bg-[#080914] px-2 text-xs font-semibold text-white outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => commitCharacterRename(char.id)}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-pink-600 text-white"
                                aria-label="Salva nome"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex min-w-0 items-center gap-1">
                                <h3 className="font-display truncate text-sm font-bold text-white">
                                  {displayName}
                                </h3>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCharId(char.id);
                                    setCharNameDraft(displayName);
                                  }}
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
                                  aria-label={`Rinomina ${displayName}`}
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          )}
                          <p className="truncate text-[11px] text-pink-300">{char.powerName}</p>
                          <p className="font-mono-nums mt-0.5 text-[10px] text-slate-400">
                            {char.role} · V{char.stats.speed} T{char.stats.shot} M{char.stats.magic}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-white/10 pt-2">
                        {!isCaptain && config.teamSize === 3 && (
                          <button
                            type="button"
                            onClick={() => handleToggleTeammate(char.id)}
                            className={`min-h-[36px] rounded-lg border px-2.5 text-[11px] font-medium transition-colors ${
                              inSquad
                                ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                                : 'border-white/15 bg-white/5 text-slate-300 hover:text-white'
                            }`}
                          >
                            {inSquad ? 'Titolare' : 'Aggiungi'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSelectCharacter(char.id)}
                          className={`min-h-[36px] rounded-lg px-3 text-[11px] font-semibold transition-colors ${
                            isCaptain
                              ? 'bg-pink-600 text-white'
                              : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          {isCaptain ? 'Capitano' : 'Capitano?'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedMode === 'tournament' && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-amber-500/8 px-3.5 py-2.5 text-xs text-amber-200">
                  <div className="flex items-center gap-2">
                    <Shuffle className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>
                      Nel Torneo lo stadio viene sorteggiato casualmente ad ogni turno per
                      rendere ogni sfida una sorpresa.
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: STADIO (PARTITA RAPIDA) */}
          {step === 'stadium' && selectedMode === 'quick' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-white sm:text-2xl">
                    Scegli lo stadio fluttuante
                  </h2>
                  <p className="text-xs text-slate-400">
                    Ogni arena cambia illuminazione, gravità del pallone e velocità di gioco.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={pickRandomQuickStadium}
                  className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/10"
                >
                  <Shuffle className="h-3.5 w-3.5 text-pink-400" />
                  <span>Stadio Casuale</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                {STADIUMS.map((stadium) => {
                  const selected = config.stadiumId === stadium.id;
                  const displayName = getStadiumDisplayName(
                    stadium.id,
                    config.customStadiumNames,
                  );
                  const isEditing = editingStadiumId === stadium.id;

                  return (
                    <div
                      key={stadium.id}
                      className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-colors ${
                        selected
                          ? 'border-pink-400 bg-[#171936]'
                          : 'border-white/10 bg-[#111328] hover:border-white/25'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onChangeConfig({ ...config, stadiumId: stadium.id })}
                        className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-indigo-950 to-slate-900 text-left"
                      >
                        {!failedImages[stadium.id] && (
                          <img
                            src={stadium.previewImage}
                            alt={displayName}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [stadium.id]: true }))
                            }
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        )}
                        {selected && (
                          <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-pink-600 text-white shadow">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </button>

                      <div className="flex flex-1 flex-col justify-between p-2.5">
                        <div>
                          {isEditing ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                maxLength={28}
                                autoFocus
                                value={stadiumNameDraft}
                                onChange={(e) => setStadiumNameDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitStadiumRename(stadium.id);
                                  if (e.key === 'Escape') setEditingStadiumId(null);
                                }}
                                placeholder={stadium.name}
                                className="h-8 min-w-0 flex-1 rounded-lg border border-pink-400 bg-[#080914] px-2 text-xs font-semibold text-white outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => commitStadiumRename(stadium.id)}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-pink-600 text-white"
                                aria-label="Salva nome stadio"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeConfig({ ...config, stadiumId: stadium.id })
                                }
                                className="font-display truncate text-left text-xs font-bold text-white sm:text-sm"
                              >
                                {displayName}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStadiumId(stadium.id);
                                  setStadiumNameDraft(displayName);
                                }}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
                                aria-label={`Rinomina ${displayName}`}
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                          <p className="truncate text-[11px] text-slate-400">{stadium.subtitle}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onChangeConfig({ ...config, stadiumId: stadium.id })}
                          className="font-mono-nums mt-2 flex items-center justify-between border-t border-white/10 pt-1.5 text-[10px] text-slate-300"
                        >
                          <span>
                            G {Math.round(stadium.gravityScale * 100)}% · V{' '}
                            {Math.round(stadium.ballSpeedBonus * 100)}%
                          </span>
                          <span className={selected ? 'font-semibold text-pink-300' : 'text-slate-400'}>
                            {selected ? 'Attivo' : 'Scegli'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-white/10 bg-[#090b18] px-3.5 py-2.5 sm:px-6 sm:py-3.5">
          <div className="hidden min-w-0 items-center gap-1.5 text-xs text-slate-300 sm:flex">
            <span className="font-semibold text-white">
              {selectedMode === 'tournament' ? 'Torneo 16 Squadre' : 'Partita Rapida'}
            </span>
            <span className="text-slate-600">·</span>
            <span className="truncate">
              {activeFactionLabel} {config.teamSize}v{config.teamSize}
            </span>
            <span className="text-slate-600">·</span>
            <span className="truncate text-slate-400">
              {selectedMode === 'tournament'
                ? 'Stadio Casuale'
                : `${activeCaptainName} · ${getStadiumById(config.stadiumId) ? activeStadiumName : ''}`}
            </span>
          </div>

          <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
            {step === 'team' && selectedMode === 'tournament' && (
              <button
                type="button"
                onClick={() => onOpenTournamentBracket(startFreshTournament)}
                className="flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-100 whitespace-nowrap transition-colors hover:bg-white/10 sm:h-12 sm:text-sm"
              >
                <Trophy className="h-4 w-4 text-amber-300" />
                <span>Vedi Tabellone</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrimaryNext}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-pink-600 px-5 text-xs font-bold text-white shadow-lg shadow-pink-600/25 whitespace-nowrap transition-colors hover:bg-pink-500 active:scale-[0.98] sm:h-12 sm:flex-none sm:px-6 sm:text-sm"
            >
              {step === 'mode' && (
                <>
                  <span>Scegli Squadra</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
              {step === 'team' && selectedMode === 'quick' && (
                <>
                  <span>Scegli Stadio</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
              {step === 'team' && selectedMode === 'tournament' && (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {startFreshTournament
                      ? 'Inizia Torneo'
                      : `Gioca ${ROUND_LABELS[tournament.currentRound]}`}
                  </span>
                </>
              )}
              {step === 'stadium' && (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Scendi in Campo</span>
                </>
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
