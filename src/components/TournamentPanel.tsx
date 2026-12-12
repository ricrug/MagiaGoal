import { Award, Crown, Play, RotateCcw, Shield, Shuffle, Sparkles, Trophy } from 'lucide-react';
import { useState } from 'react';
import { getStadiumById, getStadiumDisplayName } from '../data/gameData';
import {
  getOpponentForFixture,
  getPlayerCurrentFixture,
  PLAYER_TOURNAMENT_TEAM_ID,
  ROUND_INTENSITY_META,
  ROUND_LABELS,
} from '../data/tournamentData';
import type { TeamCustomization, TournamentFixture, TournamentState } from '../types/game';

interface TournamentPanelProps {
  tournament: TournamentState;
  config: TeamCustomization;
  onPlayNextMatch: () => void;
  onResetTournament: () => void;
  onOpenChampionCelebration: () => void;
}

function FixtureCard({
  fixture,
  tournament,
  isNextPlayerMatch,
}: {
  fixture: TournamentFixture;
  tournament: TournamentState;
  isNextPlayerMatch: boolean;
}) {
  const home = fixture.homeTeamId ? tournament.teams[fixture.homeTeamId] : null;
  const away = fixture.awayTeamId ? tournament.teams[fixture.awayTeamId] : null;

  const rows = [
    { team: home, score: fixture.homeScore },
    { team: away, score: fixture.awayScore },
  ];

  return (
    <div
      className={`rounded-xl border transition-colors ${
        isNextPlayerMatch
          ? 'border-amber-400/80 bg-[#181b38]'
          : 'border-white/10 bg-[#111328]'
      }`}
    >
      {rows.map((row, idx) => {
        const isPlayer = row.team?.id === PLAYER_TOURNAMENT_TEAM_ID;
        const isWinner = row.team && fixture.winnerId === row.team.id;
        const isEliminated = Boolean(
          fixture.winnerId && row.team && fixture.winnerId !== row.team.id,
        );

        return (
          <div
            key={idx}
            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] sm:text-xs ${
              idx === 0 ? 'border-b border-white/8' : ''
            } ${isPlayer ? 'bg-pink-500/10' : ''} ${isEliminated ? 'opacity-50' : ''}`}
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-xs border border-white/25"
                style={{ backgroundColor: row.team?.kitPrimary ?? '#334155' }}
              />
              <span
                className={`truncate ${
                  isPlayer
                    ? 'font-bold text-pink-200'
                    : isWinner
                    ? 'font-semibold text-white'
                    : row.team
                    ? 'text-slate-300'
                    : 'italic text-slate-500'
                }`}
              >
                {row.team ? row.team.shortName : 'Da definire'}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {fixture.decidedByGoldenGoal && isWinner && (
                <span className="text-[9px] font-bold text-amber-300" title="Golden Goal">
                  GG
                </span>
              )}
              <span
                className={`font-mono-nums min-w-[16px] text-right font-bold ${
                  isWinner ? 'text-amber-300' : 'text-slate-400'
                }`}
              >
                {row.score !== null ? row.score : '—'}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TournamentPanel({
  tournament,
  config,
  onPlayNextMatch,
  onResetTournament,
  onOpenChampionCelebration,
}: TournamentPanelProps) {
  const [view, setView] = useState<'overview' | 'bracket'>('overview');
  const [bracketRound, setBracketRound] = useState<0 | 1 | 2 | 3>(tournament.currentRound);

  const nextFixture = getPlayerCurrentFixture(tournament);
  const nextOpponent = nextFixture ? getOpponentForFixture(tournament, nextFixture) : null;
  const playerTeam = tournament.teams[PLAYER_TOURNAMENT_TEAM_ID];
  const nextStadium = nextFixture ? getStadiumById(nextFixture.stadiumId) : null;
  const nextStadiumName = nextFixture
    ? getStadiumDisplayName(nextFixture.stadiumId, config.customStadiumNames)
    : '';

  const rounds: Array<0 | 1 | 2 | 3> = [0, 1, 2, 3];
  const activeRoundFixtures = tournament.fixtures
    .filter((f) => f.round === bracketRound)
    .sort((a, b) => a.slot - b.slot);

  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col overflow-hidden px-4 py-3 sm:px-6 sm:py-4">
      {/* Top Sub-Navigation Bar */}
      <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-white/10 pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Trophy className="h-4 w-4 shrink-0 text-amber-300" />
          <h1 className="font-display truncate text-base font-extrabold text-white sm:text-xl">
            {tournament.name}
          </h1>
          <span className="hidden text-xs text-slate-400 sm:inline">
            · 16 Squadre · Stadi Casuali
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#111328] p-1">
            <button
              type="button"
              onClick={() => setView('overview')}
              className={`h-8 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                view === 'overview'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Prossima Sfida
            </button>
            <button
              type="button"
              onClick={() => {
                setBracketRound(tournament.currentRound);
                setView('bracket');
              }}
              className={`h-8 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                view === 'bracket'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Tabellone
            </button>
          </div>

          <button
            type="button"
            onClick={onResetTournament}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 whitespace-nowrap hover:bg-white/10"
            title="Avvia un nuovo torneo"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Nuovo</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: ZERO-SCROLL OVERVIEW & NEXT MATCH */}
      {view === 'overview' && (
        <div className="grid flex-1 min-h-0 grid-cols-12 gap-3 sm:gap-5">
          {/* Left: Round Status, Stats & Launch CTA */}
          <div className="col-span-6 flex min-h-0 flex-col justify-between rounded-2xl border border-white/10 bg-[#111328] p-3.5 sm:p-5">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="text-amber-300">
                  {tournament.status === 'won'
                    ? 'Campioni della Coppa!'
                    : ROUND_LABELS[tournament.currentRound]}
                </span>
                <div
                  className="flex items-center gap-1"
                  title={ROUND_INTENSITY_META[tournament.currentRound].desc}
                >
                  {[1, 2, 3, 4].map((lvl) => (
                    <span
                      key={lvl}
                      className={`h-2 w-4 rounded-xs ${
                        lvl <= ROUND_INTENSITY_META[tournament.currentRound].level
                          ? tournament.currentRound === 3
                            ? 'bg-amber-400'
                            : 'bg-pink-500'
                          : 'bg-white/12'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {tournament.status === 'won'
                  ? 'Hai conquistato la Coppa delle Stelle! Rivedi la premiazione oppure lancia subito una nuova edizione.'
                  : tournament.status === 'eliminated'
                  ? `Eliminata agli ${ROUND_LABELS[tournament.currentRound]}. Riavvia il tabellone per ritentare la scalata.`
                  : ROUND_INTENSITY_META[tournament.currentRound].desc}
              </p>

              {/* Compact 4-KPI Grid */}
              <div className="mt-3 grid grid-cols-4 gap-2 sm:mt-4">
                <div className="rounded-xl border border-white/8 bg-[#090b18] px-2.5 py-2">
                  <p className="text-[10px] text-slate-400">Turno</p>
                  <p className="font-mono-nums text-xs font-bold text-white sm:text-sm">
                    {tournament.currentRound + 1}/4
                  </p>
                </div>
                <div className="rounded-xl border border-white/8 bg-[#090b18] px-2.5 py-2">
                  <p className="text-[10px] text-slate-400">Gol</p>
                  <p className="font-mono-nums text-xs font-bold text-white sm:text-sm">
                    {tournament.playerGoals}-{tournament.playerConceded}
                  </p>
                </div>
                <div className="rounded-xl border border-white/8 bg-[#090b18] px-2.5 py-2">
                  <p className="text-[10px] text-slate-400">Magici</p>
                  <p className="font-mono-nums text-xs font-bold text-pink-300 sm:text-sm">
                    {tournament.playerMagicGoals}
                  </p>
                </div>
                <div className="rounded-xl border border-white/8 bg-[#090b18] px-2.5 py-2">
                  <p className="text-[10px] text-slate-400">Coppe</p>
                  <p className="font-mono-nums flex items-center gap-1 text-xs font-bold text-amber-300 sm:text-sm">
                    <Award className="h-3.5 w-3.5" />
                    {tournament.championshipsWon}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2.5 border-t border-white/10 pt-3">
              {tournament.status === 'active' && nextFixture && (
                <button
                  type="button"
                  onClick={onPlayNextMatch}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-pink-600 px-4 text-xs font-bold text-white shadow-lg shadow-pink-600/25 hover:bg-pink-500 sm:h-12 sm:text-sm"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Gioca {ROUND_LABELS[tournament.currentRound]}</span>
                </button>
              )}

              {tournament.status === 'won' && (
                <button
                  type="button"
                  onClick={onOpenChampionCelebration}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400 sm:h-12 sm:text-sm"
                >
                  <Crown className="h-4 w-4" />
                  <span>Celebra la Coppa</span>
                </button>
              )}

              {tournament.status === 'eliminated' && (
                <button
                  type="button"
                  onClick={onResetTournament}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-pink-600 px-4 text-xs font-bold text-white hover:bg-pink-500 sm:h-12 sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Riprova Torneo</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Head-to-Head Matchup + Random Stadium Card */}
          <div className="col-span-6 flex min-h-0 flex-col gap-3">
            {tournament.status === 'active' && nextFixture && nextOpponent && nextStadium ? (
              <>
                <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#111328] p-3 sm:p-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25"
                      style={{
                        background: `linear-gradient(135deg, ${playerTeam.kitPrimary}, ${playerTeam.kitSecondary})`,
                      }}
                    >
                      <Shield className="h-4 w-4 text-white drop-shadow" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-white sm:text-base">
                        {playerTeam.name}
                      </p>
                      <p className="text-[11px] text-pink-300">La tua squadra</p>
                    </div>
                  </div>

                  <span className="font-display shrink-0 text-xs font-extrabold text-slate-500">
                    VS
                  </span>

                  <div className="flex min-w-0 items-center gap-2.5 text-right">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-white sm:text-base">
                        {nextOpponent.name}
                      </p>
                      <p className="font-mono-nums text-[11px] text-slate-400">
                        {nextOpponent.faction === 'fairies' ? 'Fate' : 'Streghe'} ·{' '}
                        {nextOpponent.rating}
                      </p>
                    </div>
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25"
                      style={{
                        background: `linear-gradient(135deg, ${nextOpponent.kitPrimary}, ${nextOpponent.kitSecondary})`,
                      }}
                    >
                      <Sparkles className="h-4 w-4 text-white drop-shadow" />
                    </div>
                  </div>
                </div>

                {/* Random Stadium Preview fills remaining right height cleanly */}
                <div className="relative flex-1 min-h-0 overflow-hidden rounded-2xl border border-white/10">
                  <img
                    src={nextStadium.previewImage}
                    alt={nextStadiumName}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070914] via-[#070914]/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>Stadio Casuale · Sorteggiato per questo turno</span>
                    </p>
                    <p className="mt-0.5 truncate font-display text-base font-bold text-white sm:text-lg">
                      {nextStadiumName}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#111328] p-6 text-center">
                <Trophy className="h-10 w-10 text-amber-300" />
                <p className="mt-3 font-display text-lg font-bold text-white">
                  {tournament.status === 'won'
                    ? 'Trofeo Conquistato!'
                    : 'Torneo Concluso'}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Apri il Tabellone per rivedere tutti i risultati oppure inizia una nuova
                  edizione.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: ZERO-SCROLL SEQUENTIAL ROUND BRACKET */}
      {view === 'bracket' && (
        <div className="flex flex-1 min-h-0 flex-col gap-3">
          {/* Sequential Round Switcher (eliminates horizontal & vertical bracket scrolling!) */}
          <div className="flex shrink-0 items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#111328] p-1">
              {rounds.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setBracketRound(r)}
                  className={`h-8 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                    bracketRound === r
                      ? r === 3
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-pink-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {ROUND_LABELS[r]}
                </button>
              ))}
            </div>

            <div className="hidden items-center gap-3 text-xs text-slate-400 sm:flex">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-pink-500" />
                La tua squadra
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
                Prossima sfida
              </span>
            </div>
          </div>

          {/* Grid of Fixtures for Selected Round (Zero Scroll!) */}
          <div
            className={`grid flex-1 min-h-0 items-center gap-2.5 sm:gap-3 ${
              activeRoundFixtures.length === 8
                ? 'grid-cols-4 grid-rows-2'
                : activeRoundFixtures.length === 4
                ? 'grid-cols-2 grid-rows-2'
                : activeRoundFixtures.length === 2
                ? 'grid-cols-2'
                : 'mx-auto w-full max-w-md grid-cols-1'
            }`}
          >
            {activeRoundFixtures.map((fx) => (
              <FixtureCard
                key={fx.id}
                fixture={fx}
                tournament={tournament}
                isNextPlayerMatch={nextFixture?.id === fx.id}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
