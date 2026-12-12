import { ArrowLeft, ArrowRight, Trash2, Trophy } from 'lucide-react';
import { useState } from 'react';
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

const PAGE_SIZE = 4;

export function LeaderboardPanel({
  localMatches,
  config,
  onClearHistory,
}: LeaderboardPanelProps) {
  const [page, setPage] = useState(0);

  const totalPoints = localMatches.reduce((sum, m) => sum + m.pointsEarned, 0);
  const wins = localMatches.filter((m) => m.playerScore > m.aiScore).length;
  const draws = localMatches.filter((m) => m.playerScore === m.aiScore).length;
  const losses = localMatches.filter((m) => m.playerScore < m.aiScore).length;
  const goalsFor = localMatches.reduce((sum, m) => sum + m.playerScore, 0);
  const magicGoals = localMatches.reduce((sum, m) => sum + m.magicGoals, 0);

  const totalPages = Math.max(1, Math.ceil(localMatches.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleMatches = localMatches.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE,
  );

  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col overflow-hidden px-4 py-3 sm:px-6 sm:py-4">
      {/* Header + Compact 4-KPI Strip */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
        <div className="min-w-0">
          <h2 className="font-display truncate text-base font-bold text-white sm:text-xl">
            Punteggi di {config.playerName}
          </h2>
          <p className="text-[11px] text-slate-400">
            Statistiche e storico partite salvate sul dispositivo
          </p>
        </div>

        {localMatches.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setPage(0);
              onClearHistory();
            }}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-[#111328] px-3 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <Trash2 className="h-3.5 w-3.5 text-slate-400" />
            <span>Azzera</span>
          </button>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="mt-3 grid shrink-0 grid-cols-4 gap-2.5 sm:gap-4">
        <div className="rounded-xl border border-white/10 bg-[#111328] px-3 py-2.5 sm:px-4 sm:py-3">
          <p className="text-[10px] text-slate-400 sm:text-xs">Punti Totali</p>
          <p className="font-mono-nums mt-0.5 text-lg font-bold text-amber-300 sm:text-2xl">
            {totalPoints}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111328] px-3 py-2.5 sm:px-4 sm:py-3">
          <p className="text-[10px] text-slate-400 sm:text-xs">V / P / S</p>
          <p className="font-mono-nums mt-0.5 text-lg font-bold text-white sm:text-2xl">
            {wins} / {draws} / {losses}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111328] px-3 py-2.5 sm:px-4 sm:py-3">
          <p className="text-[10px] text-slate-400 sm:text-xs">Gol Segnati</p>
          <p className="font-mono-nums mt-0.5 text-lg font-bold text-white sm:text-2xl">
            {goalsFor}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111328] px-3 py-2.5 sm:px-4 sm:py-3">
          <p className="text-[10px] text-slate-400 sm:text-xs">Gol Magici</p>
          <p className="font-mono-nums mt-0.5 text-lg font-bold text-pink-300 sm:text-2xl">
            {magicGoals}
          </p>
        </div>
      </div>

      {/* Zero-Scroll Paginated Match History */}
      <div className="mt-3 flex flex-1 min-h-0 flex-col justify-between">
        {localMatches.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#111328] p-6 text-center">
            <Trophy className="h-8 w-8 text-slate-500" />
            <p className="mt-2.5 text-sm font-medium text-slate-200">
              Nessuna partita giocata finora
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Completa la tua prima sfida per salvare punteggi e gol sul dispositivo.
            </p>
          </div>
        ) : (
          <>
            <div className="grid flex-1 min-h-0 grid-cols-2 grid-rows-2 gap-2.5 sm:gap-3">
              {visibleMatches.map((m) => {
                const stadiumName = getStadiumDisplayName(m.stadiumId, config.customStadiumNames);
                const captainName = getCharacterDisplayName(
                  m.captainId,
                  config.customCharacterNames,
                );
                const factionName = getFactionDisplayName(m.faction, config.customFactionNames);
                const won = m.playerScore > m.aiScore;
                const draw = m.playerScore === m.aiScore;
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#111328] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white sm:text-sm">
                        {won ? 'Vittoria' : draw ? 'Pareggio' : 'Sconfitta'}
                        <span className="mx-1.5 text-slate-500">·</span>
                        {stadiumName}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {factionName} · {captainName} · {m.magicGoals} magici
                      </p>
                    </div>

                    <div className="ml-3 shrink-0 text-right">
                      <p className="font-mono-nums text-sm font-bold text-white sm:text-base">
                        {m.playerScore} - {m.aiScore}
                      </p>
                      <p className="font-mono-nums text-[11px] text-amber-300">
                        +{m.pointsEarned} pt
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mt-2.5 flex shrink-0 items-center justify-between border-t border-white/10 pt-2">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-35"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Precedenti</span>
                </button>
                <span className="font-mono-nums text-xs text-slate-400">
                  Pagina {safePage + 1} di {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-35"
                >
                  <span>Successive</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
