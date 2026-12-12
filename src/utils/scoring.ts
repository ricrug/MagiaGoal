import type { MatchStats, TeamCustomization } from '../types/game';

export function sanitizePlayerName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9 _\-.]/g, '').trim().slice(0, 24);
  return cleaned.length >= 2 ? cleaned : 'Stella Magix';
}

export function computeMatchPoints(
  stats: MatchStats,
  difficulty: TeamCustomization['difficulty'],
): number {
  const mult = difficulty === 'leggenda' ? 1.75 : difficulty === 'incantatore' ? 1.35 : 1.0;
  const outcomeBonus =
    stats.playerScore > stats.aiScore ? 30 : stats.playerScore === stats.aiScore ? 12 : 4;
  const raw =
    outcomeBonus +
    stats.playerScore * 8 +
    stats.magicGoals * 6 +
    Math.min(10, stats.steals);
  return Math.min(500, Math.max(0, Math.round(raw * mult)));
}
