import {
  ChevronRight,
  Gamepad2,
  MapPin,
  Play,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  DIFFICULTIES,
  getCharacterById,
  getCharacterDisplayName,
  getFactionDisplayName,
  getStadiumById,
  getStadiumDisplayName,
} from '../data/gameData';
import { ROUND_LABELS } from '../data/tournamentData';
import type { TeamCustomization, TournamentState } from '../types/game';
import { CharacterSpriteCanvas } from './CharacterSpriteCanvas';
import type { SelectedGameMode, SetupModalStep } from './MatchSetupModal';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeLauncherProps {
  config: TeamCustomization;
  tournament: TournamentState;
  onOpenSetupModal: (step: SetupModalStep, mode?: SelectedGameMode) => void;
  onQuickLaunch: () => void;
  onOpenTournamentTab: () => void;
  onOpenCustomizeTab: () => void;
}

export function HomeLauncher({
  config,
  tournament,
  onOpenSetupModal,
  onQuickLaunch,
  onOpenTournamentTab,
  onOpenCustomizeTab,
}: HomeLauncherProps) {
  const [stadiumImgFailed, setStadiumImgFailed] = useState(false);
  const [showControlsModal, setShowControlsModal] = useState(false);

  const activeStadium = getStadiumById(config.stadiumId);
  const activeStadiumName = getStadiumDisplayName(config.stadiumId, config.customStadiumNames);
  const activeCaptain = getCharacterById(config.captainId);
  const activeCaptainName = getCharacterDisplayName(
    activeCaptain.id,
    config.customCharacterNames,
  );
  const activeFactionName = getFactionDisplayName(config.faction, config.customFactionNames);
  const fairiesLabel = getFactionDisplayName('fairies', config.customFactionNames);
  const witchesLabel = getFactionDisplayName('witches', config.customFactionNames);
  const diffLabel =
    DIFFICULTIES.find((d) => d.id === config.difficulty)?.label ?? 'Incantatore';

  return (
    <section className="relative flex min-h-[calc(100dvh-54px)] w-full items-center overflow-hidden bg-[#070914]">
      {/* Full-bleed Active Stadium Backdrop */}
      <div className="pointer-events-none absolute inset-0">
        {!stadiumImgFailed ? (
          <img
            src={activeStadium.previewImage}
            alt={activeStadiumName}
            referrerPolicy="no-referrer"
            onError={() => setStadiumImgFailed(true)}
            className="h-full w-full object-cover object-center opacity-55"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#16193a] via-[#0c0e24] to-[#070914]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#070914] via-[#070914]/82 to-[#070914]/52" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070914] via-transparent to-[#070914]/45" />
      </div>

      {/* Responsive Landscape Stage (fits mobile landscape cleanly & expands richly on desktop) */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-4 px-4 py-4 sm:grid-cols-12 sm:gap-5 sm:px-6 sm:py-6 lg:gap-10 lg:py-10">
        {/* Left Focal Hero Column */}
        <div className="flex flex-col justify-center sm:col-span-7">
          <p className="text-xs font-medium text-pink-300">
            Magia Goal · Un videogioco sviluppato da Emma
          </p>

          <h1
            className="font-display mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:mt-2 sm:text-3xl lg:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            Calcio 3D tra {fairiesLabel} e {witchesLabel}
          </h1>

          <p className="mt-2 max-w-xl text-xs leading-relaxed text-slate-300 sm:mt-3 sm:text-sm">
            Configura la partita passo dopo passo: scegli Amichevole o Torneo a 16 squadre con
            stadi casuali, seleziona la tua formazione e scendi subito in campo.
          </p>

          {/* Clean unboxed setup metadata */}
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300 sm:mt-4">
            <span className="font-semibold text-white">{activeFactionName}</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-nums">
              {config.teamSize} vs {config.teamSize}
            </span>
            <span className="text-slate-500">·</span>
            <span>{diffLabel}</span>
            <span className="text-slate-500">·</span>
            <span className="truncate">{activeStadiumName}</span>
          </div>

          {/* Primary Action + Clean Secondary Controls */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3">
            <button
              type="button"
              onClick={() => onOpenSetupModal('mode', 'quick')}
              className="flex h-12 items-center gap-2.5 rounded-xl bg-pink-600 px-5 text-sm font-bold text-white shadow-lg shadow-pink-600/30 transition-colors hover:bg-pink-500 active:scale-[0.98] sm:h-13 sm:px-6"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Configura e Gioca</span>
            </button>

            <button
              type="button"
              onClick={onQuickLaunch}
              className="flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-white/8 px-4 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/14 sm:h-13 sm:text-sm"
            >
              <Swords className="h-4 w-4 text-pink-300" />
              <span>Avvio Rapido</span>
            </button>

            <button
              type="button"
              onClick={onOpenTournamentTab}
              className="flex h-12 items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/12 px-4 text-xs font-semibold text-amber-200 backdrop-blur-sm transition-colors hover:bg-amber-500/20 sm:h-13 sm:text-sm"
            >
              <Trophy className="h-4 w-4 text-amber-300" />
              <span>
                {tournament.status === 'active'
                  ? `Torneo · ${ROUND_LABELS[tournament.currentRound]}`
                  : 'Torneo'}
              </span>
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 sm:mt-4">
            <button
              type="button"
              onClick={() => setShowControlsModal(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-white"
            >
              <Gamepad2 className="h-3.5 w-3.5 text-cyan-300" />
              <span>Comandi di Gioco</span>
            </button>

            <span className="text-slate-600">·</span>

            <button
              type="button"
              onClick={onOpenCustomizeTab}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-pink-300" />
              <span>Personalizza Divise e Nomi</span>
            </button>

            <PWAInstallButton />
          </div>
        </div>

        {/* Right Interactive Quick-Config Card (Single Elevation) */}
        <div className="sm:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0d1022]/88 shadow-2xl shadow-black/45 backdrop-blur-md">
            {/* Active Captain Header */}
            <div className="flex items-center gap-3 border-b border-white/10 p-3.5 sm:p-4">
              <div className="shrink-0 rounded-xl border border-white/10 bg-[#080914] p-1">
                <CharacterSpriteCanvas
                  character={activeCaptain}
                  kitPrimary={config.kitPrimary}
                  kitSecondary={config.kitSecondary}
                  wingStyle={config.wingStyle}
                  frameIdx={4}
                  size={62}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="flex shrink-0 items-center">
                    <span
                      className="h-3 w-3 rounded-l-xs border border-white/25"
                      style={{ backgroundColor: config.kitPrimary }}
                    />
                    <span
                      className="h-3 w-3 rounded-r-xs border border-white/25"
                      style={{ backgroundColor: config.kitSecondary }}
                    />
                  </span>
                  <h2 className="font-display truncate text-base font-bold text-white sm:text-lg">
                    {activeCaptainName}
                  </h2>
                </div>
                <p className="mt-0.5 truncate text-xs text-pink-300">
                  {activeCaptain.powerName}
                </p>
                <p className="font-mono-nums mt-0.5 text-[11px] text-slate-400">
                  VEL {activeCaptain.stats.speed} · TIR {activeCaptain.stats.shot} · MAG{' '}
                  {activeCaptain.stats.magic}
                </p>
              </div>
            </div>

            {/* Interactive Modal Step Tap Rows */}
            <div className="divide-y divide-white/8">
              <button
                type="button"
                onClick={() => onOpenSetupModal('mode', 'quick')}
                className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
                    <Trophy className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-400">01. Modalità</p>
                    <p className="truncate text-xs font-semibold text-white sm:text-sm">
                      Partita Rapida o Torneo 16 Squadre
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
              </button>

              <button
                type="button"
                onClick={() => onOpenSetupModal('team', 'quick')}
                className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-500/15 text-pink-300">
                    <Users className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-400">02. Squadra</p>
                    <p className="truncate text-xs font-semibold text-white sm:text-sm">
                      {activeFactionName} · {config.teamSize} vs {config.teamSize}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
              </button>

              <button
                type="button"
                onClick={() => onOpenSetupModal('stadium', 'quick')}
                className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-400">
                      03. Stadio (Casuale nel Torneo)
                    </p>
                    <p className="truncate text-xs font-semibold text-white sm:text-sm">
                      {activeStadiumName}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Controls Guide Modal */}
      {showControlsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#04050d]/82 p-3 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Comandi di Gioco"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowControlsModal(false);
          }}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/12 bg-[#0d1022] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-pink-400" />
                <h3 className="font-display text-base font-bold text-white">Comandi di Gioco</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowControlsModal(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Chiudi guida comandi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
              <div className="rounded-xl border border-white/10 bg-[#080914] p-4">
                <p className="text-xs font-semibold text-pink-300">Attacco, Passaggi e Volo</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Muoviti con joystick touch o WASD/Frecce ·{' '}
                  <span className="font-semibold text-white">Passa (J)</span> con passaggio
                  filtrante sulla corsa · Tieni premuto{' '}
                  <span className="font-semibold text-white">Tira (K)</span> per orientare la
                  traiettoria ·{' '}
                  <span className="font-semibold text-sky-300">Salta/Vola (Spazio o V)</span> per
                  saltare e spiegare le ali ·{' '}
                  <span className="font-semibold text-amber-300">Magia (E)</span>.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#080914] p-4">
                <p className="text-xs font-semibold text-emerald-300">Difesa e Contrasti</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Premi <span className="font-semibold text-white">Scivolata (K o F)</span> vicino
                  all’avversaria per rubare palla · Usa{' '}
                  <span className="font-semibold text-white">Scatto (Shift)</span> per rientrare o
                  superare in velocità · Premi{' '}
                  <span className="font-semibold text-white">Cambia (J)</span> per selezionare la
                  giocatrice più vicina alla sfera.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
