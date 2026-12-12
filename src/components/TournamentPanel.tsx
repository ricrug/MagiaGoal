import { Award, Crown, Play, RotateCcw, Shield, Sparkles, Trophy } from 'lucide-react';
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
          ? 'border-amber-400/80 bg-[#181b38] shadow-lg shadow-amber-500/10'
          : 'border-white/10 bg-[#111328]'
      }`}
    >
      {rows.map((row, idx) => {
        const isPlayer = row.team?.id === PLAYER_TOURNAMENT_TEAM_ID;
        const isWinner = row.team && fixture.winnerId === row.team.id;
        const isEliminated = Boolean(fixture.winnerId && row.team && fixture.winnerId !== row.team.id);

        return (
          <div
            key={idx}
            className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
              idx === 0 ? 'border-b border-white/8' : ''
            } ${isPlayer ? 'bg-pink-500/10' : ''} ${isEliminated ? 'opacity-50' : ''}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-xs border border-white/25"
                style={{
                  backgroundColor: row.team?.kitPrimary ?? '#334155',
                }}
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
                <span className="text-[10px] font-bold text-amber-300" title="Golden Goal">
                  GG
                </span>
              )}
              <span
                className={`font-mono-nums min-w-[18px] text-right font-bold ${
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
  const nextFixture = getPlayerCurrentFixture(tournament);
  const nextOpponent = nextFixture ? getOpponentForFixture(tournament, nextFixture) : null;
  const playerTeam = tournament.teams[PLAYER_TOURNAMENT_TEAM_ID];
  const nextStadium = nextFixture ? getStadiumById(nextFixture.stadiumId) : null;
  const nextStadiumName = nextFixture
    ? getStadiumDisplayName(nextFixture.stadiumId, config.customStadiumNames)
    : '';

  const rounds: Array<0 | 1 | 2 | 3> = [0, 1, 2, 3];

  return (
    <div className="space-y-8">
      {/* Header + Hero Action Banner */}
      <section className="rounded-2xl border border-white/10 bg-[#111328] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-300 uppercase">
              <Trophy className="h-4 w-4" />
              <span>Torneo a Eliminazione Diretta · 16 Squadre</span>
              {tournament.championshipsWon > 0 && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono-nums text-pink-300">
                    {tournament.championshipsWon}{' '}
                    {tournament.championshipsWon === 1 ? 'Coppa Vinta' : 'Coppe Vinte'}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {tournament.name}
            </h1>

            <p className="max-w-2xl text-sm text-slate-300">
              {tournament.status === 'won'
                ? 'Hai trionfato in finale sollevando la Coppa delle Stelle! Rivedi la cerimonia o inizia una nuova edizione.'
                : tournament.status === 'eliminated'
                ? `Cammino concluso agli ${ROUND_LABELS[tournament.currentRound]}. Riavvia il tabellone per tentare subito una nuova scalata.`
                : 'Supera Ottavi, Quarti, Semifinale e Finale in gara secca con Golden Goal in caso di parità.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {tournament.status === 'active' && nextFixture && (
              <button
                type="button"
                onClick={onPlayNextMatch}
                className="flex h-12 items-center gap-2.5 rounded-xl bg-pink-600 px-6 text-sm font-bold text-white shadow-lg shadow-pink-600/25 hover:bg-pink-500"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Gioca {ROUND_LABELS[tournament.currentRound]}</span>
              </button>
            )}

            {tournament.status === 'won' && (
              <button
                type="button"
                onClick={onOpenChampionCelebration}
                className="flex h-12 items-center gap-2.5 rounded-xl bg-amber-500 px-6 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400"
              >
                <Crown className="h-4 w-4" />
                <span>Celebra la Coppa</span>
              </button>
            )}

            <button
              type="button"
              onClick={onResetTournament}
              className="flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Nuovo Torneo</span>
            </button>
          </div>
        </div>

        {/* Next Match Spotlight Card */}
        {tournament.status === 'active' && nextFixture && nextOpponent && nextStadium && (
          <div className="mt-6 grid gap-4 rounded-xl border border-white/10 bg-[#0b0d1c] p-4 sm:p-5 lg:grid-cols-[1.4fr_1fr]">
            <div className="flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="text-amber-300">{ROUND_LABELS[tournament.currentRound]}</span>
                  <span>·</span>
                  <span>{ROUND_INTENSITY_META[tournament.currentRound].label}</span>
                </div>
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

              <div className="flex items-center justify-between gap-4">
                {/* Player Club */}
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/25"
                    style={{
                      background: `linear-gradient(135deg, ${playerTeam.kitPrimary}, ${playerTeam.kitSecondary})`,
                    }}
                  >
                    <Shield className="h-5 w-5 text-white drop-shadow" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-white sm:text-lg">
                      {playerTeam.name}
                    </p>
                    <p className="text-xs text-pink-300">La tua squadra</p>
                  </div>
                </div>

                <span className="font-display text-sm font-extrabold text-slate-500">VS</span>

                {/* Opponent Club */}
                <div className="flex min-w-0 items-center gap-3 text-right">
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-white sm:text-lg">
                      {nextOpponent.name}
                    </p>
                    <p className="font-mono-nums text-xs text-slate-400">
                      {nextOpponent.faction === 'fairies' ? 'Fate' : 'Streghe'} · Forza{' '}
                      {nextOpponent.rating}
                    </p>
                  </div>
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/25"
                    style={{
                      background: `linear-gradient(135deg, ${nextOpponent.kitPrimary}, ${nextOpponent.kitSecondary})`,
                    }}
                  >
                    <Sparkles className="h-5 w-5 text-white drop-shadow" />
                  </div>
                </div>
              </div>
            </div>

            {/* Match Stadium Preview */}
            <div className="relative overflow-hidden rounded-xl border border-white/10">
              <img
                src={nextStadium.previewImage}
                alt={nextStadiumName}
                referrerPolicy="no-referrer"
                className="h-28 w-full object-cover sm:h-32"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080914] via-[#080914]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <p className="text-[11px] font-medium text-amber-300">
                  Stadio Casuale · Sorteggiato per questo turno
                </p>
                <p className="truncate font-display text-sm font-bold text-white">
                  {nextStadiumName}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tournament Stats Summary Bar */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/8 bg-[#0b0d1c] px-4 py-3">
            <p className="text-xs text-slate-400">Turno Attuale</p>
            <p className="mt-0.5 font-display text-sm font-bold text-white">
              {tournament.status === 'won' ? 'Campioni!' : ROUND_LABELS[tournament.currentRound]}
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-[#0b0d1c] px-4 py-3">
            <p className="text-xs text-slate-400">Gol Fatti / Subiti</p>
            <p className="font-mono-nums mt-0.5 text-base font-bold text-white">
              {tournament.playerGoals} / {tournament.playerConceded}
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-[#0b0d1c] px-4 py-3">
            <p className="text-xs text-slate-400">Gol Magici</p>
            <p className="font-mono-nums mt-0.5 text-base font-bold text-pink-300">
              {tournament.playerMagicGoals}
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-[#0b0d1c] px-4 py-3">
            <p className="text-xs text-slate-400">Palmarès</p>
            <p className="font-mono-nums mt-0.5 flex items-center gap-1.5 text-base font-bold text-amber-300">
              <Award className="h-4 w-4" />
              <span>{tournament.championshipsWon}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Interactive 16-Team Knockout Bracket */}
      <section className="rounded-2xl border border-white/10 bg-[#0d0f21] p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Tabellone ad Eliminazione Diretta
            </h2>
            <p className="text-xs text-slate-400">
              Ottavi di Finale → Quarti → Semifinali → Finale
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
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

        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[920px] grid-cols-4 gap-5">
            {rounds.map((round) => {
              const roundFixtures = tournament.fixtures
                .filter((f) => f.round === round)
                .sort((a, b) => a.slot - b.slot);
              const isCurrentRound =
                tournament.status === 'active' && tournament.currentRound === round;

              return (
                <div key={round} className="flex flex-col">
                  <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                    <h3
                      className={`font-display text-xs font-bold tracking-wider uppercase ${
                        round === 3
                          ? 'text-amber-300'
                          : isCurrentRound
                          ? 'text-pink-300'
                          : 'text-slate-400'
                      }`}
                    >
                      {ROUND_LABELS[round]}
                    </h3>
                    <span className="font-mono-nums text-[11px] text-slate-500">
                      {roundFixtures.length} {roundFixtures.length === 1 ? 'gara' : 'gare'}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-around gap-3">
                    {roundFixtures.map((fx) => (
                      <FixtureCard
                        key={fx.id}
                        fixture={fx}
                        tournament={tournament}
                        isNextPlayerMatch={nextFixture?.id === fx.id}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
