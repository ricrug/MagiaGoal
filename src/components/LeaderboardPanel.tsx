import { Trash2, Trophy } from 'lucide-react';
import {
  getCharacterDisplayName,
  getFactionDisplayName,
  getStadiumDisplayName,
} from '../data/gameData';
import type { MatchRecord, TeamCustomization } from '../types/game';

interface LeaderboardPanelProps {
  localMatches: MatchRecord[];
  config: TeamCustomization;
  onClearHistory: () => void;
}

export function LeaderboardPanel({
  localMatches,
  config,
  onClearHistory,
}: LeaderboardPanelProps) {
  const totalPoints = localMatches.reduce((sum, m) => sum + m.pointsEarned, 0);
  const wins = localMatches.filter((m) => m.playerScore > m.aiScore).length;
  const draws = localMatches.filter((m) => m.playerScore === m.aiScore).length;
  const losses = localMatches.filter((m) => m.playerScore < m.aiScore).length;
  const goalsFor = localMatches.reduce((sum, m) => sum + m.playerScore, 0);
  const magicGoals = localMatches.reduce((sum, m) => sum + m.magicGoals, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Punteggi di {config.playerName}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Statistiche personali e storico delle partite salvate su questo dispositivo.
          </p>
        </div>

        {localMatches.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-[#111328] px-4 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <Trash2 className="h-4 w-4 text-slate-400" />
            Azzera Storico
          </button>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#111328] p-5">
          <p className="text-xs text-slate-400">Punti Totali</p>
          <p className="font-mono-nums mt-1 text-3xl font-bold text-amber-300">
            {totalPoints}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#111328] p-5">
          <p className="text-xs text-slate-400">Partite (V / P / S)</p>
          <p className="font-mono-nums mt-1 text-2xl font-bold text-white">
            {wins} / {draws} / {losses}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#111328] p-5">
          <p className="text-xs text-slate-400">Gol Segnati</p>
          <p className="font-mono-nums mt-1 text-3xl font-bold text-white">{goalsFor}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#111328] p-5">
          <p className="text-xs text-slate-400">Gol Magici</p>
          <p className="font-mono-nums mt-1 text-3xl font-bold text-pink-300">{magicGoals}</p>
        </div>
      </div>

      {/* Match History List */}
      <section>
        <h3 className="font-display text-lg font-bold text-white">Ultime Partite</h3>

        {localMatches.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-[#111328] p-10 text-center">
            <Trophy className="mx-auto h-8 w-8 text-slate-500" />
            <p className="mt-3 text-sm font-medium text-slate-200">
              Nessuna partita giocata finora
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Completa la tua prima sfida in Magia Goal per salvare punteggi e gol sul dispositivo.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {localMatches.map((m) => {
              const stadiumName = getStadiumDisplayName(m.stadiumId, config.customStadiumNames);
              const captainName = getCharacterDisplayName(m.captainId, config.customCharacterNames);
              const factionName = getFactionDisplayName(m.faction, config.customFactionNames);
              const won = m.playerScore > m.aiScore;
              const draw = m.playerScore === m.aiScore;
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#111328] px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {won ? 'Vittoria' : draw ? 'Pareggio' : 'Sconfitta'}
                      <span className="mx-1.5 text-slate-500">·</span>
                      {stadiumName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {factionName} · {captainName} · {m.magicGoals} gol magici
                    </p>
                  </div>

                  <div className="ml-3 shrink-0 text-right">
                    <p className="font-mono-nums text-base font-bold text-white">
                      {m.playerScore} - {m.aiScore}
                    </p>
                    <p className="font-mono-nums text-xs text-amber-300">+{m.pointsEarned} pt</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
