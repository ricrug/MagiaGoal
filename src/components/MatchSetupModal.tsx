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

export type SetupModalStep = 'mode' | 'rules' | 'team' | 'stadium';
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
          { id: 'rules', num: '02', label: 'Regole' },
          { id: 'team', num: '03', label: 'Squadra' },
        ]
      : [
          { id: 'mode', num: '01', label: 'Modalità' },
          { id: 'rules', num: '02', label: 'Regole' },
          { id: 'team', num: '03', label: 'Squadra' },
          { id: 'stadium', num: '04', label: 'Stadio' },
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

  const currentStepIndex = steps.findIndex((s) => s.id === step);

  const handleBack = () => {
    if (currentStepIndex > 0) {
      setStep(steps[currentStepIndex - 1].id);
    }
  };

  const handlePrimaryNext = () => {
    if (step === 'mode') {
      setStep('rules');
      return;
    }
    if (step === 'rules') {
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04050d]/85 p-2 backdrop-blur-md sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Configura Partita"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[94dvh] max-h-[580px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0d1022] shadow-2xl shadow-black/65">
        {/* Compact Modal Header (Zero Wrapping, >= 44px Touch Controls) */}
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#090b18] px-2.5 sm:h-14 sm:px-5">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            {currentStepIndex > 0 && (
              <button
                type="button"
                onClick={handleBack}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Passo precedente"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}

            <nav
              aria-label="Passaggi selezione"
              className="flex items-center gap-1 sm:gap-2"
            >
              {steps.map((s, idx) => {
                const isActive = s.id === step;
                const isDone = idx < currentStepIndex;
                return (
                  <div key={s.id} className="flex items-center gap-1 sm:gap-1.5">
                    <button
                      type="button"
                      onClick={() => setStep(s.id)}
                      className={`flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors sm:px-2.5 sm:text-sm ${
                        isActive
                          ? 'bg-pink-600/22 text-white'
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
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Chiudi"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Zero-Scroll Body Stage (fits 100% inside viewport without vertical scrolling) */}
        <div className="flex flex-1 min-h-0 flex-col overflow-hidden px-3 py-2.5 sm:px-5 sm:py-4">
          {/* STEP 1: MODALITÀ DI GIOCO */}
          {step === 'mode' && (
            <div className="flex flex-1 min-h-0 flex-col gap-2.5 sm:gap-4">
              <div className="shrink-0">
                <h2 className="font-display text-base font-bold text-white sm:text-xl">
                  Scegli la modalità di gioco
                </h2>
                <p className="text-[11px] text-slate-400 sm:text-xs">
                  Partita singola con scelta dello stadio oppure Torneo a 16 squadre con stadi
                  sorteggiati casualmente ad ogni turno.
                </p>
              </div>

              <div className="grid flex-1 min-h-0 grid-cols-2 gap-3 sm:gap-4">
                {/* Partita Rapida */}
                <button
                  type="button"
                  onClick={() => setSelectedMode('quick')}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-colors sm:p-5 ${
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
                    <h3 className="font-display mt-2.5 text-base font-bold text-white sm:text-xl">
                      Partita Rapida
                    </h3>
                    <p className="mt-1 text-xs leading-snug text-slate-300 sm:text-sm sm:leading-relaxed">
                      Sfida immediata in amichevole: imposti formato, squadra e scegli lo stadio
                      fluttuante che preferisci.
                    </p>
                  </div>
                  <p className="border-t border-white/10 pt-2 text-[11px] font-medium text-slate-400">
                    4 passaggi · Stadio a scelta
                  </p>
                </button>

                {/* Torneo 16 Squadre */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedMode('tournament')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedMode('tournament');
                    }
                  }}
                  className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-3.5 text-left transition-colors sm:p-5 ${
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
                    <h3 className="font-display mt-2.5 text-base font-bold text-white sm:text-xl">
                      Torneo Coppa delle Stelle
                    </h3>
                    <p className="mt-1 text-xs leading-snug text-slate-300 sm:text-sm sm:leading-relaxed">
                      16 squadre ad eliminazione diretta (Ottavi → Finale) con difficoltà crescente
                      e stadi casuali ad ogni partita.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                    <span className="text-[11px] font-medium text-amber-300">
                      Stadi casuali · {tournament.championshipsWon}{' '}
                      {tournament.championshipsWon === 1 ? 'coppa' : 'coppe'}
                    </span>

                    {selectedMode === 'tournament' && tournament.status === 'active' && (
                      <div
                        className="flex items-center gap-1 rounded-lg bg-[#080914] p-0.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setStartFreshTournament(false)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            !startFreshTournament
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          Continua ({ROUND_LABELS[tournament.currentRound]})
                        </button>
                        <button
                          type="button"
                          onClick={() => setStartFreshTournament(true)}
                          className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                            startFreshTournament
                              ? 'bg-pink-600 text-white'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <RotateCcw className="h-3 w-3" />
                          Nuovo
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: REGOLE & FORMATO */}
          {step === 'rules' && (
            <div className="flex flex-1 min-h-0 flex-col gap-2.5 sm:gap-4">
              <div className="shrink-0">
                <h2 className="font-display text-base font-bold text-white sm:text-xl">
                  Imposta formato e difficoltà
                </h2>
                <p className="text-[11px] text-slate-400 sm:text-xs">
                  {selectedMode === 'tournament'
                    ? 'Scegli il numero di giocatrici, la durata e la difficoltà di partenza (che aumenterà turno dopo turno).'
                    : 'Scegli numero di giocatrici in campo, livello avversario e durata della partita.'}
                </p>
              </div>

              <div className="grid flex-1 min-h-0 grid-cols-3 gap-2.5 sm:gap-4">
                {/* Column 1: Team Size */}
                <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#111328] p-3 sm:p-4">
                  <p className="font-display text-xs font-bold text-white sm:text-sm">
                    Formato Squadra
                  </p>
                  <div className="mt-2 grid flex-1 grid-rows-2 gap-2">
                    {([3, 6] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleTeamSizeChange(sz)}
                        className={`flex flex-col items-center justify-center rounded-xl border px-2 text-center transition-colors ${
                          config.teamSize === sz
                            ? 'border-cyan-400 bg-cyan-500/18 text-white'
                            : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="font-display text-base font-extrabold sm:text-lg">
                          {sz} vs {sz}
                        </span>
                        <span className="text-[10px] text-slate-400 sm:text-[11px]">
                          {sz === 3 ? 'Ritmo veloce arcade' : 'Formazione completa'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Column 2: AI Difficulty */}
                <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#111328] p-3 sm:p-4">
                  <p className="font-display text-xs font-bold text-white sm:text-sm">
                    Difficoltà IA
                  </p>
                  <div className="mt-2 grid flex-1 grid-rows-3 gap-1.5 sm:gap-2">
                    {DIFFICULTIES.map((diff) => (
                      <button
                        key={diff.id}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, difficulty: diff.id })}
                        className={`flex items-center justify-between rounded-xl border px-2.5 text-left transition-colors sm:px-3 ${
                          config.difficulty === diff.id
                            ? 'border-pink-400 bg-pink-500/18 text-white'
                            : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="truncate text-xs font-semibold sm:text-sm">
                          {diff.label}
                        </span>
                        <span className="font-mono-nums shrink-0 text-[11px] font-bold text-amber-300">
                          x{diff.multiplier}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Column 3: Duration */}
                <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#111328] p-3 sm:p-4">
                  <p className="font-display text-xs font-bold text-white sm:text-sm">
                    Durata Partita
                  </p>
                  <div className="mt-2 grid flex-1 grid-rows-3 gap-1.5 sm:gap-2">
                    {([90, 120, 180] as const).map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, durationSec: sec })}
                        className={`flex items-center justify-between rounded-xl border px-2.5 transition-colors sm:px-3 ${
                          config.durationSec === sec
                            ? 'border-pink-400 bg-pink-500/18 text-white'
                            : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="font-mono-nums text-xs font-bold sm:text-sm">
                          {Math.floor(sec / 60)}:{(sec % 60).toString().padStart(2, '0')}
                        </span>
                        <span className="text-[10px] text-slate-400 sm:text-[11px]">
                          {sec === 90 ? 'Lampo' : sec === 120 ? 'Standard' : 'Lunga'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: SQUADRA E CAPITANO (6-tile 3x2 grid — ZERO scrolling!) */}
          {step === 'team' && (
            <div className="flex flex-1 min-h-0 flex-col gap-2 sm:gap-3">
              <div className="flex shrink-0 items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display truncate text-sm font-bold text-white sm:text-lg">
                    Scegli fazione e capitano ({config.teamSize} vs {config.teamSize})
                  </h2>
                  {selectedMode === 'tournament' && (
                    <p className="flex items-center gap-1.5 text-[11px] text-amber-300">
                      <Shuffle className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        Stadio casuale sorteggiato automaticamente ad ogni turno
                      </span>
                    </p>
                  )}
                </div>

                {/* Faction Segmented Toggle */}
                <div className="flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-[#080914] p-1">
                  <button
                    type="button"
                    onClick={() => handleFactionSwitch('fairies')}
                    className={`h-9 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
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
                    className={`h-9 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                      config.faction === 'witches'
                        ? 'bg-purple-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {witchesLabel}
                  </button>
                </div>
              </div>

              {/* 3x2 Fixed-Height Roster Grid (All 6 characters visible simultaneously!) */}
              <div className="grid flex-1 min-h-0 grid-cols-3 grid-rows-2 gap-2 sm:gap-2.5">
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
                      className={`flex min-h-0 flex-col justify-between rounded-xl border p-2 transition-colors sm:p-2.5 ${
                        isCaptain
                          ? 'border-pink-400 bg-[#171936]'
                          : inSquad
                          ? 'border-cyan-400/50 bg-[#131630]'
                          : 'border-white/10 bg-[#111328] hover:border-white/25'
                      }`}
                    >
                      <div className="flex min-h-0 items-center gap-2">
                        <div className="shrink-0 rounded-lg border border-white/10 bg-[#080914] p-0.5">
                          <CharacterSpriteCanvas
                            character={char}
                            kitPrimary={config.kitPrimary}
                            kitSecondary={config.kitSecondary}
                            wingStyle={config.wingStyle}
                            frameIdx={isCaptain ? 4 : 0}
                            size={44}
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
                                className="h-7 min-w-0 flex-1 rounded-md border border-pink-400 bg-[#080914] px-1.5 text-xs font-semibold text-white outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => commitCharacterRename(char.id)}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-pink-600 text-white"
                                aria-label="Salva nome"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-1">
                              <h3 className="font-display truncate text-xs font-bold text-white sm:text-sm">
                                {displayName}
                              </h3>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCharId(char.id);
                                  setCharNameDraft(displayName);
                                }}
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white"
                                aria-label={`Rinomina ${displayName}`}
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                          <p className="truncate text-[10px] text-pink-300 sm:text-[11px]">
                            {char.powerName}
                          </p>
                          <p className="font-mono-nums truncate text-[9px] text-slate-400 sm:text-[10px]">
                            {char.role} · V{char.stats.speed} T{char.stats.shot} M{char.stats.magic}
                          </p>
                        </div>
                      </div>

                      <div className="mt-1 flex items-center justify-end gap-1 border-t border-white/8 pt-1">
                        {!isCaptain && config.teamSize === 3 && (
                          <button
                            type="button"
                            onClick={() => handleToggleTeammate(char.id)}
                            className={`h-7 rounded-lg border px-2 text-[10px] font-medium transition-colors sm:h-8 sm:text-[11px] ${
                              inSquad
                                ? 'border-cyan-400/50 bg-cyan-500/18 text-cyan-200'
                                : 'border-white/15 bg-white/5 text-slate-300 hover:text-white'
                            }`}
                          >
                            {inSquad ? 'Titolare' : '+ Rosa'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSelectCharacter(char.id)}
                          className={`h-7 rounded-lg px-2.5 text-[10px] font-semibold transition-colors sm:h-8 sm:text-[11px] ${
                            isCaptain
                              ? 'bg-pink-600 text-white'
                              : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          {isCaptain ? 'Capitano' : 'Capitano'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: STADIO FLUTTUANTE (8-tile 4x2 grid — ZERO scrolling!) */}
          {step === 'stadium' && selectedMode === 'quick' && (
            <div className="flex flex-1 min-h-0 flex-col gap-2 sm:gap-3">
              <div className="flex shrink-0 items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display truncate text-sm font-bold text-white sm:text-lg">
                    Scegli lo stadio fluttuante
                  </h2>
                  <p className="truncate text-[11px] text-slate-400">
                    Tutte le 8 arene in una schermata · Gravità e velocità della sfera uniche
                  </p>
                </div>
                <button
                  type="button"
                  onClick={pickRandomQuickStadium}
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/10"
                >
                  <Shuffle className="h-3.5 w-3.5 text-pink-400" />
                  <span>Casuale</span>
                </button>
              </div>

              {/* 4x2 Fixed-Height Stadium Gallery (All 8 stadiums visible with ZERO scroll!) */}
              <div className="grid flex-1 min-h-0 grid-cols-4 grid-rows-2 gap-2 sm:gap-2.5">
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
                      onClick={() => {
                        if (!isEditing) onChangeConfig({ ...config, stadiumId: stadium.id });
                      }}
                      className={`group relative flex cursor-pointer flex-col justify-end overflow-hidden rounded-xl border text-left transition-colors ${
                        selected
                          ? 'border-pink-400 ring-1 ring-pink-400/70'
                          : 'border-white/12 hover:border-white/30'
                      }`}
                    >
                      {!failedImages[stadium.id] ? (
                        <img
                          src={stadium.previewImage}
                          alt={displayName}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [stadium.id]: true }))
                          }
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 to-slate-900" />
                      )}

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060814] via-[#060814]/55 to-transparent" />

                      {/* Top controls */}
                      <div className="relative z-10 flex items-start justify-between p-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingStadiumId(stadium.id);
                            setStadiumNameDraft(displayName);
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#080914]/70 text-slate-300 backdrop-blur-sm hover:bg-[#080914] hover:text-white"
                          aria-label={`Rinomina ${displayName}`}
                        >
                          <Pencil className="h-3 w-3" />
                        </button>

                        {selected && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pink-600 text-white shadow">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>

                      {/* Bottom stadium title & metrics */}
                      <div className="relative z-10 mt-auto p-2 pt-0">
                        {isEditing ? (
                          <div
                            className="flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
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
                              className="h-7 min-w-0 flex-1 rounded-md border border-pink-400 bg-[#080914]/95 px-1.5 text-[11px] font-semibold text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitStadiumRename(stadium.id)}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-pink-600 text-white"
                              aria-label="Salva nome stadio"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <p className="font-display truncate text-xs font-bold text-white sm:text-sm">
                              {displayName}
                            </p>
                            <p className="font-mono-nums truncate text-[10px] text-slate-300">
                              G {Math.round(stadium.gravityScale * 100)}% · V{' '}
                              {Math.round(stadium.ballSpeedBonus * 100)}%
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <footer className="flex h-13 shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-[#090b18] px-3 sm:h-15 sm:px-5">
          <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-slate-300 sm:text-xs">
            <span className="font-semibold text-white whitespace-nowrap">
              {selectedMode === 'tournament' ? 'Torneo' : 'Amichevole'}
            </span>
            <span className="text-slate-600">·</span>
            <span className="truncate">
              {activeFactionLabel} {config.teamSize}v{config.teamSize}
            </span>
            <span className="hidden text-slate-600 sm:inline">·</span>
            <span className="hidden truncate text-slate-400 sm:inline">
              {selectedMode === 'tournament'
                ? 'Stadio Casuale'
                : `${activeCaptainName} · ${getStadiumById(config.stadiumId) ? activeStadiumName : ''}`}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {step === 'team' && selectedMode === 'tournament' && (
              <button
                type="button"
                onClick={() => onOpenTournamentBracket(startFreshTournament)}
                className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-100 whitespace-nowrap transition-colors hover:bg-white/10 sm:h-11 sm:px-4"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                <span>Tabellone</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrimaryNext}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-pink-600 px-4 text-xs font-bold text-white shadow-lg shadow-pink-600/25 whitespace-nowrap transition-colors hover:bg-pink-500 active:scale-[0.98] sm:h-11 sm:px-5 sm:text-sm"
            >
              {step === 'mode' && (
                <>
                  <span>Regole</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
              {step === 'rules' && (
                <>
                  <span>Squadra</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
              {step === 'team' && selectedMode === 'quick' && (
                <>
                  <span>Stadio</span>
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
