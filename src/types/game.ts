export type Faction = 'fairies' | 'witches';

export type StadiumId =
  | 'altea'
  | 'nubiluna'
  | 'fontearsa'
  | 'chiararocca'
  | 'solaria'
  | 'gelosfera'
  | 'selvaverde'
  | 'pyromonte';

export type Difficulty = 'apprendista' | 'incantatore' | 'leggenda';

export type WingStyle = 'iridescent' | 'crystal' | 'shadow' | 'starlight';

export type BallSkin = 'phoenix_orb' | 'frost_core' | 'solar_sphere' | 'star_prism';

export type TeamSize = 3 | 4 | 6;

export type MagicPowerType =
  | 'phoenix_strike'
  | 'solar_flash'
  | 'floral_snare'
  | 'sonic_wave'
  | 'techno_warp'
  | 'crystal_surge'
  | 'glacial_shard'
  | 'shadow_mirage'
  | 'thunder_tornado'
  | 'grimoire_curse'
  | 'prism_bolt'
  | 'feral_dash';

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  faction: Faction;
  role: 'Attaccante' | 'Regista' | 'Difensore';
  hairColor: string;
  hairStyle: 'long_wave' | 'twin_tail' | 'bob' | 'spiky' | 'crown_bun' | 'braids';
  skinColor: string;
  accentColor: string;
  wingColor: string;
  eyeColor: string;
  powerType: MagicPowerType;
  powerName: string;
  powerDesc: string;
  stats: {
    speed: number;
    shot: number;
    magic: number;
  };
}

export interface StadiumDef {
  id: StadiumId;
  name: string;
  subtitle: string;
  description: string;
  previewImage: string;
  turfPrimary: string;
  turfSecondary: string;
  lineColor: string;
  skyTop: string;
  skyHorizon: string;
  crystalColor: string;
  stoneColor: string;
  rimLightColor: string;
  gravityScale: number;
  ballSpeedBonus: number;
}

export interface TeamCustomization {
  playerName: string;
  faction: Faction;
  teamSize: TeamSize;
  captainId: string;
  squadIds: string[];
  kitPrimary: string;
  kitSecondary: string;
  wingStyle: WingStyle;
  ballSkin: BallSkin;
  stadiumId: StadiumId;
  difficulty: Difficulty;
  durationSec: 90 | 120 | 180;
  customFactionNames?: Partial<Record<Faction, string>>;
  customCharacterNames?: Record<string, string>;
  customStadiumNames?: Partial<Record<StadiumId, string>>;
}

export interface MatchStats {
  playerScore: number;
  aiScore: number;
  magicGoals: number;
  shots: number;
  passes: number;
  steals: number;
}

export interface MatchRecord {
  id: string;
  faction: Faction;
  captainId: string;
  opponentFaction: Faction;
  stadiumId: StadiumId;
  difficulty: Difficulty;
  playerScore: number;
  aiScore: number;
  magicGoals: number;
  pointsEarned: number;
  durationSec: number;
  createdAtMs: number;
}

export interface RadarDot {
  x: number; // normalized -1..1
  z: number; // normalized -1..1
  team: 'player' | 'ai';
  isActive: boolean;
}

export interface RadarBonus {
  x: number; // normalized -1..1
  z: number; // normalized -1..1
  color: string;
}

export interface LiveMatchHudState {
  playerScore: number;
  aiScore: number;
  timeRemaining: number;
  playerMagicCharge: number;
  aiMagicCharge: number;
  activeCharacterName: string;
  activePowerName: string;
  activeBonusLabel: string | null;
  hasBall: boolean;
  isSliding: boolean;
  slideCooldownRatio: number;
  isAimingShot: boolean;
  shootChargeRatio: number;
  canFly: boolean;
  isFlying: boolean;
  flightFuel: number;
  bannerText: string | null;
  bannerTone: 'goal_player' | 'goal_ai' | 'magic' | 'info';
  isPaused: boolean;
  radarPlayers: RadarDot[];
  radarBall: { x: number; z: number };
  radarBonuses: RadarBonus[];
  radarHazard: { x: number; z: number; color: string } | null;
  isReplay: boolean;
  replayCameraLabel: string | null;
  replaySpeedLabel: string | null;
  specialGoalTitle: string | null;
  specialGoalSubtitle: string | null;
  isGoldenGoal: boolean;
}

export interface TournamentTeam {
  id: string;
  name: string;
  shortName: string;
  faction: Faction;
  kitPrimary: string;
  kitSecondary: string;
  wingStyle: WingStyle;
  stadiumId: StadiumId;
  rating: number;
  isPlayer?: boolean;
}

export interface TournamentFixture {
  id: string;
  round: 0 | 1 | 2 | 3;
  slot: number;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeScore: number | null;
  awayScore: number | null;
  winnerId: string | null;
  stadiumId: StadiumId;
  decidedByGoldenGoal?: boolean;
}

export interface TournamentState {
  id: string;
  name: string;
  teams: Record<string, TournamentTeam>;
  fixtures: TournamentFixture[];
  currentRound: 0 | 1 | 2 | 3;
  status: 'active' | 'won' | 'eliminated';
  playerGoals: number;
  playerConceded: number;
  playerMagicGoals: number;
  championshipsWon: number;
}

export interface TournamentMatchContext {
  round: 0 | 1 | 2 | 3;
  roundLabel: string;
  intensityLabel: string;
  opponent: TournamentTeam;
  stadiumId: StadiumId;
  isKnockout: boolean;
}
