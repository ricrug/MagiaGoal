import { getFactionDisplayName } from './gameData';
import type {
  MatchStats,
  StadiumId,
  TeamCustomization,
  TournamentFixture,
  TournamentState,
  TournamentTeam,
} from '../types/game';

export const PLAYER_TOURNAMENT_TEAM_ID = 'player_club';

export const ROUND_LABELS: Record<0 | 1 | 2 | 3, string> = {
  0: 'Ottavi di Finale',
  1: 'Quarti di Finale',
  2: 'Semifinali',
  3: 'Finale',
};

export const ROUND_INTENSITY_META: Record<
  0 | 1 | 2 | 3,
  { level: number; label: string; desc: string }
> = {
  0: {
    level: 1,
    label: 'Difficoltà I · Ottavi',
    desc: 'Ritmo controllato per entrare nel torneo',
  },
  1: {
    level: 2,
    label: 'Difficoltà II · Quarti',
    desc: 'Avversarie più rapide, pressing e scivolate attive',
  },
  2: {
    level: 3,
    label: 'Difficoltà III · Semifinale',
    desc: 'Portieri reattivi, tiri agli angoli e magie frequenti',
  },
  3: {
    level: 4,
    label: 'Difficoltà Massima · Finale',
    desc: 'Intensità leggendaria per la conquista della Coppa',
  },
};

export const TOURNAMENT_CLUBS: TournamentTeam[] = [
  {
    id: 'club_alba_altea',
    name: 'Accademia Alba d’Altea',
    shortName: 'Alba Altea',
    faction: 'fairies',
    kitPrimary: '#ec4899',
    kitSecondary: '#fde047',
    wingStyle: 'iridescent',
    stadiumId: 'altea',
    rating: 86,
  },
  {
    id: 'club_valchiria_sole',
    name: 'Valchirie di Solaria',
    shortName: 'Solaria FC',
    faction: 'fairies',
    kitPrimary: '#f59e0b',
    kitSecondary: '#ffffff',
    wingStyle: 'starlight',
    stadiumId: 'solaria',
    rating: 91,
  },
  {
    id: 'club_coven_nubiluna',
    name: 'Congrega di Nubiluna',
    shortName: 'Nubiluna',
    faction: 'witches',
    kitPrimary: '#9333ea',
    kitSecondary: '#38bdf8',
    wingStyle: 'shadow',
    stadiumId: 'nubiluna',
    rating: 93,
  },
  {
    id: 'club_lame_ghiaccio',
    name: 'Lame di Gelosfera',
    shortName: 'Gelosfera',
    faction: 'witches',
    kitPrimary: '#0ea5e9',
    kitSecondary: '#e0f2fe',
    wingStyle: 'crystal',
    stadiumId: 'gelosfera',
    rating: 88,
  },
  {
    id: 'club_ninfe_selvaverde',
    name: 'Ninfe di Selvaverde',
    shortName: 'Selvaverde',
    faction: 'fairies',
    kitPrimary: '#10b981',
    kitSecondary: '#fef08a',
    wingStyle: 'iridescent',
    stadiumId: 'selvaverde',
    rating: 84,
  },
  {
    id: 'club_fenici_pyromonte',
    name: 'Fenici di Pyromonte',
    shortName: 'Pyromonte',
    faction: 'witches',
    kitPrimary: '#ef4444',
    kitSecondary: '#fbbf24',
    wingStyle: 'shadow',
    stadiumId: 'pyromonte',
    rating: 92,
  },
  {
    id: 'club_aurora_chiararocca',
    name: 'Aurora Chiararocca',
    shortName: 'Chiararocca',
    faction: 'fairies',
    kitPrimary: '#06b6d4',
    kitSecondary: '#f472b6',
    wingStyle: 'crystal',
    stadiumId: 'chiararocca',
    rating: 85,
  },
  {
    id: 'club_guardie_fontearsa',
    name: 'Guardie di Fontearsa',
    shortName: 'Fontearsa',
    faction: 'fairies',
    kitPrimary: '#2563eb',
    kitSecondary: '#facc15',
    wingStyle: 'starlight',
    stadiumId: 'fontearsa',
    rating: 89,
  },
  {
    id: 'club_ombre_eclissi',
    name: 'Streghe dell’Eclissi',
    shortName: 'Eclissi SC',
    faction: 'witches',
    kitPrimary: '#7c3aed',
    kitSecondary: '#f43f5e',
    wingStyle: 'shadow',
    stadiumId: 'nubiluna',
    rating: 90,
  },
  {
    id: 'club_petali_zenit',
    name: 'Petali dello Zenit',
    shortName: 'Zenit Club',
    faction: 'fairies',
    kitPrimary: '#f43f5e',
    kitSecondary: '#fbcfe8',
    wingStyle: 'iridescent',
    stadiumId: 'selvaverde',
    rating: 81,
  },
  {
    id: 'club_comete_astrali',
    name: 'Comete Astrali',
    shortName: 'Comete AS',
    faction: 'fairies',
    kitPrimary: '#38bdf8',
    kitSecondary: '#fde047',
    wingStyle: 'starlight',
    stadiumId: 'altea',
    rating: 87,
  },
  {
    id: 'club_rune_crepuscolo',
    name: 'Rune del Crepuscolo',
    shortName: 'Crepuscolo',
    faction: 'witches',
    kitPrimary: '#c026d3',
    kitSecondary: '#22d3ee',
    wingStyle: 'shadow',
    stadiumId: 'chiararocca',
    rating: 83,
  },
  {
    id: 'club_cristalli_boreali',
    name: 'Cristalli Boreali',
    shortName: 'Boreali FC',
    faction: 'fairies',
    kitPrimary: '#14b8a6',
    kitSecondary: '#ffffff',
    wingStyle: 'crystal',
    stadiumId: 'gelosfera',
    rating: 82,
  },
  {
    id: 'club_tempesta_scarlatta',
    name: 'Tempesta Scarlatta',
    shortName: 'Tempesta',
    faction: 'witches',
    kitPrimary: '#e11d48',
    kitSecondary: '#fcd34d',
    wingStyle: 'shadow',
    stadiumId: 'pyromonte',
    rating: 94,
  },
  {
    id: 'club_corone_dorate',
    name: 'Corone di Eliopoli',
    shortName: 'Eliopoli',
    faction: 'fairies',
    kitPrimary: '#eab308',
    kitSecondary: '#1e1b4b',
    wingStyle: 'starlight',
    stadiumId: 'solaria',
    rating: 80,
  },
];

const ROUND_STADIUMS: StadiumId[] = [
  'altea',
  'nubiluna',
  'fontearsa',
  'chiararocca',
  'solaria',
  'gelosfera',
  'selvaverde',
  'pyromonte',
];

function buildPlayerTournamentTeam(config: TeamCustomization): TournamentTeam {
  const fullName = getFactionDisplayName(config.faction, config.customFactionNames);
  const shortName = fullName.length > 14 ? `${fullName.slice(0, 13)}…` : fullName;
  return {
    id: PLAYER_TOURNAMENT_TEAM_ID,
    name: fullName,
    shortName,
    faction: config.faction,
    kitPrimary: config.kitPrimary,
    kitSecondary: config.kitSecondary,
    wingStyle: config.wingStyle,
    stadiumId: config.stadiumId,
    rating: 88,
    isPlayer: true,
  };
}

function shuffleClubs<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandomStadium(exclude?: StadiumId): StadiumId {
  const pool = exclude
    ? ROUND_STADIUMS.filter((id) => id !== exclude)
    : ROUND_STADIUMS;
  return pool[Math.floor(Math.random() * pool.length)] ?? ROUND_STADIUMS[0];
}

export function createTournament(
  config: TeamCustomization,
  championshipsWon = 0,
): TournamentState {
  const playerTeam = buildPlayerTournamentTeam(config);
  // Seed clubs by rating so the Ottavi start accessible while the strongest titans lurk in Quarti, Semifinali & Finale
  const sortedByRating = [...TOURNAMENT_CLUBS].sort((a, b) => a.rating - b.rating);
  const tier1 = shuffleClubs(sortedByRating.slice(0, 5)); // 80-84 (ideal first-round rivals)
  const tier2 = shuffleClubs(sortedByRating.slice(5, 11)); // 85-90 (mid-bracket rivals)
  const tier3 = shuffleClubs(sortedByRating.slice(11)); // 91-94 (4 elite titans placed in separate quarters!)

  const playerFirstOpponent = tier1[0];
  const remainingPool = shuffleClubs([...tier1.slice(1), ...tier2]);
  // Build 8 Ottavi matchups (16 slots) distributing the 4 top titans into separate quarters (slots 1, 3, 5, 7)
  const seededLineup: TournamentTeam[] = [
    playerTeam,
    playerFirstOpponent,
    tier3[0],
    remainingPool[0],
    remainingPool[1],
    remainingPool[2],
    tier3[1],
    remainingPool[3],
    remainingPool[4],
    remainingPool[5],
    tier3[2],
    remainingPool[6],
    remainingPool[7],
    remainingPool[8],
    tier3[3],
    remainingPool[9],
  ];

  const teams: Record<string, TournamentTeam> = {
    [playerTeam.id]: playerTeam,
  };
  for (const club of TOURNAMENT_CLUBS) {
    teams[club.id] = club;
  }

  // Build 15 knockout fixtures with genuinely randomized stadiums for every round & match
  const fixtures: TournamentFixture[] = [];
  const round0Stadiums = shuffleClubs(ROUND_STADIUMS);
  const round1Stadiums = shuffleClubs(ROUND_STADIUMS);
  const round2Stadiums = shuffleClubs(ROUND_STADIUMS);
  const finalStadium = pickRandomStadium(round2Stadiums[0]);

  // Round 0: Ottavi di Finale (16 teams -> 8 matches)
  for (let slot = 0; slot < 8; slot++) {
    const home = seededLineup[slot * 2];
    const away = seededLineup[slot * 2 + 1];
    fixtures.push({
      id: `r0_m${slot}`,
      round: 0,
      slot,
      homeTeamId: home.id,
      awayTeamId: away.id,
      homeScore: null,
      awayScore: null,
      winnerId: null,
      stadiumId: round0Stadiums[slot % round0Stadiums.length],
    });
  }

  // Round 1: Quarti di Finale (4 matches)
  for (let slot = 0; slot < 4; slot++) {
    fixtures.push({
      id: `r1_m${slot}`,
      round: 1,
      slot,
      homeTeamId: null,
      awayTeamId: null,
      homeScore: null,
      awayScore: null,
      winnerId: null,
      stadiumId: round1Stadiums[slot % round1Stadiums.length],
    });
  }

  // Round 2: Semifinali (2 matches)
  for (let slot = 0; slot < 2; slot++) {
    fixtures.push({
      id: `r2_m${slot}`,
      round: 2,
      slot,
      homeTeamId: null,
      awayTeamId: null,
      homeScore: null,
      awayScore: null,
      winnerId: null,
      stadiumId: round2Stadiums[slot % round2Stadiums.length],
    });
  }

  // Round 3: Finale (1 match in a surprise random stadium)
  fixtures.push({
    id: 'r3_m0',
    round: 3,
    slot: 0,
    homeTeamId: null,
    awayTeamId: null,
    homeScore: null,
    awayScore: null,
    winnerId: null,
    stadiumId: finalStadium,
  });

  return {
    id: `cup_${Date.now()}`,
    name: 'Coppa delle Stelle di Magia Goal',
    teams,
    fixtures,
    currentRound: 0,
    status: 'active',
    playerGoals: 0,
    playerConceded: 0,
    playerMagicGoals: 0,
    championshipsWon,
  };
}

export function syncPlayerTeamInTournament(
  state: TournamentState,
  config: TeamCustomization,
): TournamentState {
  const updatedPlayer = buildPlayerTournamentTeam(config);
  const existing = state.teams[PLAYER_TOURNAMENT_TEAM_ID];
  if (
    existing &&
    existing.name === updatedPlayer.name &&
    existing.faction === updatedPlayer.faction &&
    existing.kitPrimary === updatedPlayer.kitPrimary &&
    existing.kitSecondary === updatedPlayer.kitSecondary &&
    existing.wingStyle === updatedPlayer.wingStyle
  ) {
    return state;
  }
  return {
    ...state,
    teams: {
      ...state.teams,
      [PLAYER_TOURNAMENT_TEAM_ID]: updatedPlayer,
    },
  };
}

export function getPlayerCurrentFixture(state: TournamentState): TournamentFixture | null {
  if (state.status !== 'active') return null;
  return (
    state.fixtures.find(
      (f) =>
        f.round === state.currentRound &&
        f.winnerId === null &&
        (f.homeTeamId === PLAYER_TOURNAMENT_TEAM_ID ||
          f.awayTeamId === PLAYER_TOURNAMENT_TEAM_ID),
    ) ?? null
  );
}

export function getOpponentForFixture(
  state: TournamentState,
  fixture: TournamentFixture,
): TournamentTeam | null {
  const oppId =
    fixture.homeTeamId === PLAYER_TOURNAMENT_TEAM_ID ? fixture.awayTeamId : fixture.homeTeamId;
  if (!oppId) return null;
  return state.teams[oppId] ?? null;
}

function simulateAiFixture(
  home: TournamentTeam,
  away: TournamentTeam,
): { homeScore: number; awayScore: number; winnerId: string; decidedByGoldenGoal: boolean } {
  const diff = (home.rating - away.rating) * 0.045;
  const homeBase = Math.max(0, Math.round(1.6 + diff + (Math.random() - 0.38) * 3.1));
  const awayBase = Math.max(0, Math.round(1.5 - diff + (Math.random() - 0.38) * 3.1));

  let homeScore = Math.min(6, homeBase);
  let awayScore = Math.min(6, awayBase);
  let decidedByGoldenGoal = false;

  if (homeScore === awayScore) {
    decidedByGoldenGoal = true;
    const homeWinProb = Math.min(0.75, Math.max(0.25, 0.5 + (home.rating - away.rating) * 0.02));
    if (Math.random() < homeWinProb) {
      homeScore += 1;
    } else {
      awayScore += 1;
    }
  }

  return {
    homeScore,
    awayScore,
    winnerId: homeScore > awayScore ? home.id : away.id,
    decidedByGoldenGoal,
  };
}

export function advanceTournamentAfterMatch(
  state: TournamentState,
  stats: MatchStats,
): TournamentState {
  const activeFixture = getPlayerCurrentFixture(state);
  if (!activeFixture) return state;

  const currentRound = state.currentRound;
  const nextFixtures = state.fixtures.map((f) => ({ ...f }));

  const playerIsHome = activeFixture.homeTeamId === PLAYER_TOURNAMENT_TEAM_ID;
  let playerGoals = stats.playerScore;
  let oppGoals = stats.aiScore;
  let playerGoldenGoal = false;
  if (playerGoals === oppGoals) {
    // Fallback safety for sudden-death knockout resolution
    playerGoals += 1;
    playerGoldenGoal = true;
  }

  const playerWon = playerGoals > oppGoals;
  const playerWinnerId = playerWon
    ? PLAYER_TOURNAMENT_TEAM_ID
    : (playerIsHome ? activeFixture.awayTeamId : activeFixture.homeTeamId)!;

  // Resolve all fixtures in the current round (player match + simulated AI matches)
  for (const fx of nextFixtures) {
    if (fx.round !== currentRound || fx.winnerId !== null) continue;

    if (fx.id === activeFixture.id) {
      fx.homeScore = playerIsHome ? playerGoals : oppGoals;
      fx.awayScore = playerIsHome ? oppGoals : playerGoals;
      fx.winnerId = playerWinnerId;
      fx.decidedByGoldenGoal = playerGoldenGoal;
    } else if (fx.homeTeamId && fx.awayTeamId) {
      const home = state.teams[fx.homeTeamId];
      const away = state.teams[fx.awayTeamId];
      if (home && away) {
        const sim = simulateAiFixture(home, away);
        fx.homeScore = sim.homeScore;
        fx.awayScore = sim.awayScore;
        fx.winnerId = sim.winnerId;
        fx.decidedByGoldenGoal = sim.decidedByGoldenGoal;
      }
    }

    // Advance winner into next round's fixture slot
    if (currentRound < 3 && fx.winnerId) {
      const nextRound = (currentRound + 1) as 1 | 2 | 3;
      const nextSlot = Math.floor(fx.slot / 2);
      const isHomeSlot = fx.slot % 2 === 0;
      const targetFx = nextFixtures.find(
        (nf) => nf.round === nextRound && nf.slot === nextSlot,
      );
      if (targetFx) {
        if (isHomeSlot) {
          targetFx.homeTeamId = fx.winnerId;
        } else {
          targetFx.awayTeamId = fx.winnerId;
        }
        // Assign a fresh random stadium distinct from the one just played
        if (fx.id === activeFixture.id) {
          targetFx.stadiumId = pickRandomStadium(activeFixture.stadiumId);
        }
      }
    }
  }

  let nextStatus: TournamentState['status'] = 'active';
  let nextRound = currentRound;
  let championshipsWon = state.championshipsWon;

  if (!playerWon) {
    nextStatus = 'eliminated';
  } else if (currentRound === 3) {
    nextStatus = 'won';
    championshipsWon += 1;
  } else {
    nextRound = (currentRound + 1) as 0 | 1 | 2 | 3;
  }

  return {
    ...state,
    fixtures: nextFixtures,
    currentRound: nextRound,
    status: nextStatus,
    playerGoals: state.playerGoals + stats.playerScore,
    playerConceded: state.playerConceded + stats.aiScore,
    playerMagicGoals: state.playerMagicGoals + stats.magicGoals,
    championshipsWon,
  };
}
