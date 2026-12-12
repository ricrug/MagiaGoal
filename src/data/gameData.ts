import alteaPreview from '../assets/images/arena_altea_sky.jpg';
import chiararoccaPreview from '../assets/images/arena_chiararocca_crystal.jpg';
import fontearsaPreview from '../assets/images/arena_fontearsa_colosseum.jpg';
import gelosferaPreview from '../assets/images/arena_gelosfera_ice_1797079960785.jpg';
import nubilunaPreview from '../assets/images/arena_nubiluna_citadel.jpg';
import pyromontePreview from '../assets/images/arena_pyromonte_volcano_1797079969177.jpg';
import selvaverdePreview from '../assets/images/arena_selvaverde_forest_1797079964326.jpg';
import solariaPreview from '../assets/images/arena_solaria_sun_1797079961198.jpg';
import type {
  BallSkin,
  CharacterDef,
  Difficulty,
  Faction,
  StadiumDef,
  StadiumId,
  TeamCustomization,
  TeamSize,
  WingStyle,
} from '../types/game';

export const DEFAULT_FACTION_NAMES: Record<Faction, string> = {
  fairies: 'Fate Solari',
  witches: "Streghe d'Ombra",
};

export const FAIRIES_ROSTER: CharacterDef[] = [
  {
    id: 'bluma',
    name: 'Bluma',
    title: 'Fata della Fiamma Astrale',
    faction: 'fairies',
    role: 'Attaccante',
    hairColor: '#ff5d2e',
    hairStyle: 'long_wave',
    skinColor: '#ffd7c2',
    accentColor: '#38bdf8',
    wingColor: '#fb7185',
    eyeColor: '#2563eb',
    powerType: 'phoenix_strike',
    powerName: 'Colpo della Fenice',
    powerDesc: 'Scaglia un tiro infuocato ad altissima velocità che travolge la difesa.',
    stats: { speed: 8, shot: 10, magic: 9 },
  },
  {
    id: 'estelle',
    name: 'Estelle',
    title: "Fata dell'Astro Lucente",
    faction: 'fairies',
    role: 'Attaccante',
    hairColor: '#facc15',
    hairStyle: 'twin_tail',
    skinColor: '#f7c5a8',
    accentColor: '#f97316',
    wingColor: '#fde047',
    eyeColor: '#b45309',
    powerType: 'solar_flash',
    powerName: 'Bagliore Solare',
    powerDesc: 'Scatto abbagliante che accelera la squadra e stordisce i rivali vicini.',
    stats: { speed: 9, shot: 8, magic: 8 },
  },
  {
    id: 'fiora',
    name: 'Fiora',
    title: 'Fata dei Giardini',
    faction: 'fairies',
    role: 'Regista',
    hairColor: '#d99b66',
    hairStyle: 'long_wave',
    skinColor: '#e8b496',
    accentColor: '#f472b6',
    wingColor: '#4ade80',
    eyeColor: '#16a34a',
    powerType: 'floral_snare',
    powerName: 'Rete di Liane',
    powerDesc: 'Evoca un cerchio di liane magiche che rallenta le avversarie.',
    stats: { speed: 7, shot: 7, magic: 10 },
  },
  {
    id: 'musia',
    name: 'Musia',
    title: "Fata dell'Armonia",
    faction: 'fairies',
    role: 'Regista',
    hairColor: '#1e296b',
    hairStyle: 'twin_tail',
    skinColor: '#f8d2be',
    accentColor: '#ef4444',
    wingColor: '#c084fc',
    eyeColor: '#312e81',
    powerType: 'sonic_wave',
    powerName: 'Onda Sonica',
    powerDesc: 'Impulso acustico che respinge le rivali e ruba la sfera a distanza.',
    stats: { speed: 9, shot: 7, magic: 9 },
  },
  {
    id: 'tekna',
    name: 'Tekna',
    title: 'Fata Cibernetica',
    faction: 'fairies',
    role: 'Difensore',
    hairColor: '#e84393',
    hairStyle: 'bob',
    skinColor: '#fad7c6',
    accentColor: '#22d3ee',
    wingColor: '#67e8f9',
    eyeColor: '#06b6d4',
    powerType: 'techno_warp',
    powerName: 'Teletrasporto Quantico',
    powerDesc: 'Balzo quantico istantaneo verso la palla o verso l’area avversaria.',
    stats: { speed: 8, shot: 8, magic: 9 },
  },
  {
    id: 'alya',
    name: 'Alya',
    title: 'Fata delle Maree',
    faction: 'fairies',
    role: 'Difensore',
    hairColor: '#4a2511',
    hairStyle: 'braids',
    skinColor: '#a66844',
    accentColor: '#2dd4bf',
    wingColor: '#34d399',
    eyeColor: '#0ea5e9',
    powerType: 'crystal_surge',
    powerName: 'Onda Cristallina',
    powerDesc: 'Scudo energetico e tiro a effetto con rimbalzo elastico imprevedibile.',
    stats: { speed: 10, shot: 8, magic: 8 },
  },
];

export const WITCHES_ROSTER: CharacterDef[] = [
  {
    id: 'ixia',
    name: 'Ixia',
    title: 'Strega del Gelo',
    faction: 'witches',
    role: 'Attaccante',
    hairColor: '#bae6fd',
    hairStyle: 'twin_tail',
    skinColor: '#f1f5f9',
    accentColor: '#0ea5e9',
    wingColor: '#7dd3fc',
    eyeColor: '#0284c7',
    powerType: 'glacial_shard',
    powerName: 'Lancia Glaciale',
    powerDesc: 'Tiro congelante che lascia una scia di ghiaccio e blocca i difensori.',
    stats: { speed: 8, shot: 10, magic: 9 },
  },
  {
    id: 'darcia',
    name: 'Darcia',
    title: 'Strega dei Miraggi',
    faction: 'witches',
    role: 'Regista',
    hairColor: '#581c87',
    hairStyle: 'long_wave',
    skinColor: '#ead5cb',
    accentColor: '#a855f7',
    wingColor: '#c084fc',
    eyeColor: '#7e22ce',
    powerType: 'shadow_mirage',
    powerName: 'Miraggio Oscuro',
    powerDesc: 'Scatto ombra spiazzante che confonde la marcatura avversaria.',
    stats: { speed: 9, shot: 7, magic: 10 },
  },
  {
    id: 'stormia',
    name: 'Stormia',
    title: 'Strega dei Lampi',
    faction: 'witches',
    role: 'Attaccante',
    hairColor: '#6d28d9',
    hairStyle: 'spiky',
    skinColor: '#deb295',
    accentColor: '#f43f5e',
    wingColor: '#e879f9',
    eyeColor: '#9333ea',
    powerType: 'thunder_tornado',
    powerName: 'Vortice Fulmineo',
    powerDesc: 'Ciclone elettrico che attira il pallone e sbalza le avversarie.',
    stats: { speed: 9, shot: 9, magic: 8 },
  },
  {
    id: 'selenia',
    name: 'Selenia',
    title: 'Strega dei Grimori',
    faction: 'witches',
    role: 'Regista',
    hairColor: '#10b981',
    hairStyle: 'long_wave',
    skinColor: '#f3cfb8',
    accentColor: '#8b5cf6',
    wingColor: '#34d399',
    eyeColor: '#059669',
    powerType: 'grimoire_curse',
    powerName: 'Sigillo Arcano',
    powerDesc: 'Emana rune d’ombra che rallentano la squadra rivale nella zona.',
    stats: { speed: 7, shot: 8, magic: 10 },
  },
  {
    id: 'diaspra',
    name: 'Diaspra',
    title: 'Incantatrice dei Rubini',
    faction: 'witches',
    role: 'Difensore',
    hairColor: '#f59e0b',
    hairStyle: 'crown_bun',
    skinColor: '#fad7c6',
    accentColor: '#e11d48',
    wingColor: '#fb7185',
    eyeColor: '#be123c',
    powerType: 'prism_bolt',
    powerName: 'Dardo di Rubino',
    powerDesc: 'Rilancio cristallino perforante che attraversa la metà campo.',
    stats: { speed: 8, shot: 9, magic: 8 },
  },
  {
    id: 'kalyra',
    name: 'Kalyra',
    title: 'Custode delle Ombre',
    faction: 'witches',
    role: 'Difensore',
    hairColor: '#7c2d12',
    hairStyle: 'spiky',
    skinColor: '#d99b78',
    accentColor: '#ec4899',
    wingColor: '#f472b6',
    eyeColor: '#f59e0b',
    powerType: 'feral_dash',
    powerName: 'Balzo Ferino',
    powerDesc: 'Scatto fulmineo in grado di intercettare qualsiasi passaggio.',
    stats: { speed: 10, shot: 7, magic: 8 },
  },
];

export const ALL_CHARACTERS: CharacterDef[] = [...FAIRIES_ROSTER, ...WITCHES_ROSTER];

export function getCharacterById(id: string): CharacterDef {
  return ALL_CHARACTERS.find((c) => c.id === id) ?? FAIRIES_ROSTER[0];
}

export function getCharacterDisplayName(
  id: string,
  customCharacterNames?: Record<string, string>,
): string {
  const char = getCharacterById(id);
  const custom = customCharacterNames?.[char.id]?.trim();
  return custom || char.name;
}

export function getFactionDisplayName(
  faction: Faction,
  customFactionNames?: Partial<Record<Faction, string>>,
): string {
  const custom = customFactionNames?.[faction]?.trim();
  return custom || DEFAULT_FACTION_NAMES[faction];
}

export const STADIUMS: StadiumDef[] = [
  {
    id: 'altea',
    name: 'Cortile Celeste di Altea',
    subtitle: 'Accademia delle Fate',
    description: 'Campo smeraldo sospeso tra le nuvole dorate con archi di cristallo rosa e vento leggero.',
    previewImage: alteaPreview,
    turfPrimary: '#15803d',
    turfSecondary: '#16a34a',
    lineColor: '#bbf7d0',
    skyTop: '#1e1b4b',
    skyHorizon: '#4c1d95',
    crystalColor: '#f472b6',
    stoneColor: '#e2d9f3',
    rimLightColor: '#fde68a',
    gravityScale: 1.0,
    ballSpeedBonus: 1.0,
  },
  {
    id: 'nubiluna',
    name: 'Cittadella di Nubiluna',
    subtitle: 'Roccaforte delle Streghe',
    description: 'Arena d’ossidiana tra fulmini violetti e linee runiche fluorescenti per tiri fulminei.',
    previewImage: nubilunaPreview,
    turfPrimary: '#1e1b4b',
    turfSecondary: '#312e81',
    lineColor: '#38bdf8',
    skyTop: '#090a1a',
    skyHorizon: '#3b0764',
    crystalColor: '#a855f7',
    stoneColor: '#1e293b',
    rimLightColor: '#c084fc',
    gravityScale: 0.94,
    ballSpeedBonus: 1.08,
  },
  {
    id: 'fontearsa',
    name: 'Colosseo di Fontearsa',
    subtitle: 'Arena Solare dei Cavalieri',
    description: 'Anfiteatro di bronzo e pietra azzurra circondato da cascate sospese nel cielo terso.',
    previewImage: fontearsaPreview,
    turfPrimary: '#047857',
    turfSecondary: '#059669',
    lineColor: '#fef08a',
    skyTop: '#0c4a6e',
    skyHorizon: '#0284c7',
    crystalColor: '#f59e0b',
    stoneColor: '#d6c3a5',
    rimLightColor: '#fef08a',
    gravityScale: 1.05,
    ballSpeedBonus: 1.02,
  },
  {
    id: 'chiararocca',
    name: 'Lago di Chiararocca',
    subtitle: 'Santuario di Cristallo',
    description: 'Piattaforma luminosa bordata d’acqua turchese e cristalli d’ametista sotto l’aurora.',
    previewImage: chiararoccaPreview,
    turfPrimary: '#0f766e',
    turfSecondary: '#14b8a6',
    lineColor: '#e0f2fe',
    skyTop: '#082f49',
    skyHorizon: '#312e81',
    crystalColor: '#22d3ee',
    stoneColor: '#cbd5e1',
    rimLightColor: '#67e8f9',
    gravityScale: 0.9,
    ballSpeedBonus: 1.05,
  },
  {
    id: 'solaria',
    name: 'Terrazza Dorata di Solaria',
    subtitle: 'Regno del Sole Eterno',
    description: 'Colosseo di marmo bianco sospeso sopra nuvole d’oro, coronato da cristalli d’ambra e campi solari.',
    previewImage: solariaPreview,
    turfPrimary: '#2e7d32',
    turfSecondary: '#3fa34d',
    lineColor: '#fef08a',
    skyTop: '#7c2d12',
    skyHorizon: '#f59e0b',
    crystalColor: '#fbbf24',
    stoneColor: '#f5efe6',
    rimLightColor: '#fde047',
    gravityScale: 1.02,
    ballSpeedBonus: 1.06,
  },
  {
    id: 'gelosfera',
    name: 'Ghiacciaio di Gelosfera',
    subtitle: 'Picco Boreale',
    description: 'Arena di ghiaccio cristallino sotto l’aurora boreale: superficie rapidissima e tiri scivolosi ad alta velocità.',
    previewImage: gelosferaPreview,
    turfPrimary: '#0d6e7a',
    turfSecondary: '#14949f',
    lineColor: '#e0f2fe',
    skyTop: '#04142b',
    skyHorizon: '#0f4c5c',
    crystalColor: '#34d399',
    stoneColor: '#bae6fd',
    rimLightColor: '#67e8f9',
    gravityScale: 0.95,
    ballSpeedBonus: 1.12,
  },
  {
    id: 'selvaverde',
    name: 'Santuario di Selvaverde',
    subtitle: 'Foresta Sospesa',
    description: 'Stadio botanico intrecciato alle radici dell’Albero Antico tra cascate, petali rosa e gravità leggera.',
    previewImage: selvaverdePreview,
    turfPrimary: '#1f7a38',
    turfSecondary: '#329b45',
    lineColor: '#f0fdf4',
    skyTop: '#0369a1',
    skyHorizon: '#7dd3fc',
    crystalColor: '#f472b6',
    stoneColor: '#8d6e63',
    rimLightColor: '#bbf7d0',
    gravityScale: 0.88,
    ballSpeedBonus: 0.99,
  },
  {
    id: 'pyromonte',
    name: 'Cratere di Pyromonte',
    subtitle: 'Forgia della Fenice',
    description: 'Fortezza vulcanica d’ossidiana circondata da cascate di magma: gravità intensa e conclusioni infuocate.',
    previewImage: pyromontePreview,
    turfPrimary: '#1c1917',
    turfSecondary: '#292524',
    lineColor: '#fbbf24',
    skyTop: '#1c0a09',
    skyHorizon: '#9a3412',
    crystalColor: '#f97316',
    stoneColor: '#44403c',
    rimLightColor: '#fb923c',
    gravityScale: 1.08,
    ballSpeedBonus: 1.1,
  },
];

export function getStadiumById(id: string): StadiumDef {
  return STADIUMS.find((s) => s.id === id) ?? STADIUMS[0];
}

export function getStadiumDisplayName(
  id: string,
  customStadiumNames?: Partial<Record<StadiumId, string>>,
): string {
  const stadium = getStadiumById(id);
  const custom = customStadiumNames?.[stadium.id]?.trim();
  return custom || stadium.name;
}

export const KIT_PALETTES: Array<{ label: string; primary: string; secondary: string }> = [
  { label: 'Fiamma Rosa', primary: '#ec4899', secondary: '#fde047' },
  { label: "Cielo d'Altea", primary: '#0ea5e9', secondary: '#f472b6' },
  { label: 'Ghiaccio Lunare', primary: '#38bdf8', secondary: '#1e1b4b' },
  { label: 'Ombra Viola', primary: '#9333ea', secondary: '#f43f5e' },
  { label: 'Foresta Smeraldo', primary: '#10b981', secondary: '#fef08a' },
  { label: 'Oro Solare', primary: '#f59e0b', secondary: '#ffffff' },
];

export const WING_STYLES: Array<{ id: WingStyle; label: string }> = [
  { id: 'iridescent', label: 'Ali Iridescenti' },
  { id: 'crystal', label: 'Cristallo Puro' },
  { id: 'shadow', label: 'Ombra Runica' },
  { id: 'starlight', label: 'Polvere di Stelle' },
];

export const BALL_SKINS: Array<{ id: BallSkin; label: string; color: string; glow: string }> = [
  { id: 'phoenix_orb', label: 'Sfera della Fenice', color: '#fb7185', glow: '#f97316' },
  { id: 'frost_core', label: 'Nucleo Glaciale', color: '#bae6fd', glow: '#0ea5e9' },
  { id: 'solar_sphere', label: 'Astro Solare', color: '#fde047', glow: '#f59e0b' },
  { id: 'star_prism', label: 'Prisma Astrale', color: '#e879f9', glow: '#22d3ee' },
];

export const DIFFICULTIES: Array<{ id: Difficulty; label: string; desc: string; multiplier: number }> = [
  { id: 'apprendista', label: 'Apprendista', desc: 'Ideale per fare pratica con i poteri', multiplier: 1.0 },
  { id: 'incantatore', label: 'Incantatore', desc: 'Sfida bilanciata da torneo', multiplier: 1.35 },
  { id: 'leggenda', label: 'Leggenda', desc: 'IA veloce e reattiva', multiplier: 1.75 },
];

export const DEFAULT_CUSTOMIZATION: TeamCustomization = {
  playerName: 'Estelle Altea',
  faction: 'fairies',
  teamSize: 3,
  captainId: 'bluma',
  squadIds: ['bluma', 'estelle', 'alya'],
  kitPrimary: '#ec4899',
  kitSecondary: '#fde047',
  wingStyle: 'iridescent',
  ballSkin: 'phoenix_orb',
  stadiumId: 'altea',
  difficulty: 'incantatore',
  durationSec: 120,
  customFactionNames: {},
  customCharacterNames: {},
  customStadiumNames: {},
};

const VALID_WING_STYLES: WingStyle[] = ['iridescent', 'crystal', 'shadow', 'starlight'];
const VALID_BALL_SKINS: BallSkin[] = ['phoenix_orb', 'frost_core', 'solar_sphere', 'star_prism'];
const VALID_STADIUM_IDS: StadiumId[] = [
  'altea',
  'nubiluna',
  'fontearsa',
  'chiararocca',
  'solaria',
  'gelosfera',
  'selvaverde',
  'pyromonte',
];

export function sanitizeTeamCustomization(raw: Partial<TeamCustomization>): TeamCustomization {
  const teamSize: TeamSize = raw.teamSize === 6 ? 6 : raw.teamSize === 4 ? 4 : 3;
  const faction: Faction = raw.faction === 'witches' ? 'witches' : 'fairies';
  const roster = faction === 'witches' ? WITCHES_ROSTER : FAIRIES_ROSTER;

  const validCaptain = roster.find((c) => c.id === raw.captainId)?.id ?? roster[0].id;
  const rawSquad = Array.isArray(raw.squadIds)
    ? raw.squadIds.filter((id) => roster.some((c) => c.id === id))
    : [];
  const dedupedSquad = [validCaptain, ...rawSquad.filter((id) => id !== validCaptain)];
  for (const member of roster) {
    if (dedupedSquad.length >= teamSize) break;
    if (!dedupedSquad.includes(member.id)) dedupedSquad.push(member.id);
  }

  const wingStyle = VALID_WING_STYLES.includes(raw.wingStyle as WingStyle)
    ? (raw.wingStyle as WingStyle)
    : faction === 'witches'
    ? 'shadow'
    : 'iridescent';

  const ballSkin = VALID_BALL_SKINS.includes(raw.ballSkin as BallSkin)
    ? (raw.ballSkin as BallSkin)
    : 'phoenix_orb';

  const stadiumId = VALID_STADIUM_IDS.includes(raw.stadiumId as StadiumId)
    ? (raw.stadiumId as StadiumId)
    : 'altea';

  return {
    ...DEFAULT_CUSTOMIZATION,
    ...raw,
    playerName: raw.playerName?.trim() ? raw.playerName : DEFAULT_CUSTOMIZATION.playerName,
    faction,
    teamSize,
    captainId: validCaptain,
    squadIds: dedupedSquad.slice(0, teamSize),
    wingStyle,
    ballSkin,
    stadiumId,
    customFactionNames: raw.customFactionNames ?? {},
    customCharacterNames: raw.customCharacterNames ?? {},
    customStadiumNames: raw.customStadiumNames ?? {},
  };
}
