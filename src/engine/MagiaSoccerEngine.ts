import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BALL_SKINS,
  FAIRIES_ROSTER,
  WITCHES_ROSTER,
  getCharacterById,
  getCharacterDisplayName,
  getStadiumById,
} from '../data/gameData';
import type {
  BallSkin,
  CharacterDef,
  LiveMatchHudState,
  MatchStats,
  StadiumDef,
  TeamCustomization,
  TournamentMatchContext,
} from '../types/game';
import {
  type Character3DRig,
  type SharedCharacterAssets,
  buildHyperRealisticCharacter,
  createSharedCharacterAssets,
} from './character3DBuilder';
import { soundEngine } from './soundEffects';

export interface EngineInputState {
  moveX: number;
  moveY: number;
  passTrigger: boolean;
  shootTrigger: boolean;
  shootHeld: boolean;
  dashTrigger: boolean;
  magicTrigger: boolean;
  slideTrigger: boolean;
  flyHeld: boolean;
}

interface PlayerEntity {
  id: string;
  def: CharacterDef;
  team: 'player' | 'ai';
  role: 'gk' | 'def' | 'mid' | 'fwd';
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  prevYaw: number;
  turnRoll: number;
  animPhase: number;
  kickTimer: number;
  castTimer: number;
  stunTimer: number;
  dashTimer: number;
  dashCooldown: number;
  slideTimer: number;
  slideCooldown: number;
  slideDirX: number;
  slideDirZ: number;
  boostTimer: number;
  slowTimer: number;
  flightFuel: number;
  isFlying: boolean;
  flutterSoundTimer: number;
  jumpCooldown: number;
  superShotTimer: number;
  distractTimer: number;
  distractImmuneTimer: number;
  diveTimer: number;
  diveCooldown: number;
  diveDirZ: number;
  gkHoldTimer: number;
  gkRushCooldown: number;
  gkAction: 'none' | 'dive' | 'smother' | 'punch' | 'throw' | 'dropkick';
  gkActionTimer: number;
  gkActionMaxTime: number;
  gkActionDirX: number;
  gkActionDirZ: number;
  rig: Character3DRig;
}

type FieldHazardType =
  | 'ball_snatcher_monster'
  | 'distraction_wisp'
  | 'chaos_spell';

interface FieldHazardVisuals {
  impGroup: THREE.Group;
  impBodyPivot: THREE.Group;
  impWingL: THREE.Mesh;
  impWingR: THREE.Mesh;
  wispGroup: THREE.Group;
  wispBodyPivot: THREE.Group;
  wispHalo: THREE.Mesh;
  wispOrbiter: THREE.Group;
  spellGroup: THREE.Group;
  spellOuterRing: THREE.Mesh;
  spellInnerRing: THREE.Mesh;
  spellBandA: THREE.Mesh;
  spellBandB: THREE.Mesh;
  spellCrystal: THREE.Mesh;
}

interface FieldHazardState {
  active: boolean;
  type: FieldHazardType;
  color: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  life: number;
  maxLife: number;
  warmupTimer: number;
  phase: number;
  carryingBall: boolean;
  carryTimer: number;
  stealCooldown: number;
}

type FieldBonusType =
  | 'instant_magic'
  | 'super_speed'
  | 'mega_shot'
  | 'freeze_wave'
  | 'magnet_ball';

interface FieldBonusDef {
  type: FieldBonusType;
  label: string;
  color: string;
  accentColor: string;
}

interface FieldBonusSlot {
  active: boolean;
  type: FieldBonusType;
  label: string;
  color: string;
  x: number;
  z: number;
  life: number;
  maxLife: number;
  phase: number;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  floorRingMesh: THREE.Mesh;
  floorRingMat: THREE.MeshBasicMaterial;
  floorGlowMat: THREE.MeshBasicMaterial;
  satellitePivot: THREE.Group;
  satelliteMat: THREE.MeshBasicMaterial;
}

const FIELD_BONUS_DEFS: FieldBonusDef[] = [
  {
    type: 'instant_magic',
    label: 'Sfera Magica',
    color: '#ec4899',
    accentColor: '#fbcfe8',
  },
  {
    type: 'super_speed',
    label: 'Turbine Stellare',
    color: '#22d3ee',
    accentColor: '#a5f3fc',
  },
  {
    type: 'mega_shot',
    label: 'Tiro Meteora',
    color: '#f59e0b',
    accentColor: '#fde68a',
  },
  {
    type: 'freeze_wave',
    label: 'Onda Glaciale',
    color: '#38bdf8',
    accentColor: '#e0f2fe',
  },
  {
    type: 'magnet_ball',
    label: 'Calamita Arcana',
    color: '#10b981',
    accentColor: '#a7f3d0',
  },
];

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface ConfettiPiece {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  life: number;
  maxLife: number;
  scaleX: number;
  scaleY: number;
  swayPhase: number;
  color: THREE.Color;
}

interface ReplayPlayerPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  bodyY: number;
  bodyRoll: number;
  pelvisY: number;
  pelvisZ: number;
  torsoX: number;
  torsoY: number;
  torsoZ: number;
  chestX: number;
  chestY: number;
  chestZ: number;
  neckX: number;
  headX: number;
  headY: number;
  hairX: number;
  hairZ: number;
  legLX: number;
  legRX: number;
  legLZ: number;
  legRZ: number;
  kneeLX: number;
  kneeRX: number;
  ankleLX: number;
  ankleRX: number;
  armLX: number;
  armRX: number;
  armLZ: number;
  armRZ: number;
  elbowLX: number;
  elbowRX: number;
  wristLX: number;
  wristRX: number;
  wingLY: number;
  wingRY: number;
  wingPitch: number;
  auraOpacity: number;
  shadowScale: number;
  shadowOpacity: number;
}

interface ReplayFrame {
  ballX: number;
  ballY: number;
  ballZ: number;
  ballRotX: number;
  ballRotZ: number;
  ballMagicActive: boolean;
  ballMagicHex: number;
  players: ReplayPlayerPose[];
  hazardActive: boolean;
  hazardType: FieldHazardType;
  hazardX: number;
  hazardZ: number;
  hazardYaw: number;
}

const PITCH_HALF_W = 30.0; // 60 units long realistic field
const PITCH_HALF_D = 16.0; // 32 units wide
const GOAL_HALF_W = 3.8;
const GOAL_HEIGHT = 2.95;
const GOAL_DEPTH = 2.1;
const BALL_RADIUS = 0.44;
const PLAYER_RADIUS = 0.72;
const PARTICLE_POOL_SIZE = 96;
const CONFETTI_POOL_SIZE = 160;
const REPLAY_BUFFER_SIZE = 240;
const TRAJECTORY_DOT_COUNT = 20;
const MAX_FIELD_BONUSES = 2;

const CONFETTI_PALETTE = [
  '#fde047',
  '#ec4899',
  '#22d3ee',
  '#4ade80',
  '#ffffff',
  '#fb923c',
  '#c084fc',
  '#f43f5e',
];

const _vec3A = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scaleVec = new THREE.Vector3();
const _colorTmp = new THREE.Color();

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createRealisticPitchTextures(
  stadium: StadiumDef,
  maxAnisotropy: number,
  lowPower: boolean,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = lowPower ? 1024 : 2048;
  const h = lowPower ? 512 : 1024;
  const vW = 2048;
  const vH = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(w / vW, h / vH);

  // Mowed grass stripes
  const stripes = 18;
  const sw = vW / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stadium.turfPrimary : stadium.turfSecondary;
    ctx.fillRect(i * sw, 0, sw + 1, vH);
  }

  // Subtle organic grass variation & penalty box wear
  const speckleCount = lowPower ? 1600 : 6500;
  for (let i = 0; i < speckleCount; i++) {
    const rx = Math.random() * vW;
    const ry = Math.random() * vH;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(rx, ry, 3, 2);
  }

  // Crisp realistic chalk pitch lines
  const pad = 42;
  ctx.strokeStyle = stadium.lineColor;
  ctx.lineWidth = 8;
  if (!lowPower) {
    ctx.shadowColor = stadium.lineColor;
    ctx.shadowBlur = 8;
  }
  ctx.strokeRect(pad, pad, vW - pad * 2, vH - pad * 2);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(vW / 2, pad);
  ctx.lineTo(vW / 2, vH - pad);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(vW / 2, vH / 2, 132, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = stadium.lineColor;
  ctx.beginPath();
  ctx.arc(vW / 2, vH / 2, 11, 0, Math.PI * 2);
  ctx.fill();

  // Penalty areas & goal boxes
  const boxW = 240;
  const boxH = 440;
  ctx.strokeRect(pad, vH / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(vW - pad - boxW, vH / 2 - boxH / 2, boxW, boxH);

  const goalBoxW = 92;
  const goalBoxH = 220;
  ctx.strokeRect(pad, vH / 2 - goalBoxH / 2, goalBoxW, goalBoxH);
  ctx.strokeRect(vW - pad - goalBoxW, vH / 2 - goalBoxH / 2, goalBoxW, goalBoxH);

  // Penalty spots & arcs
  ctx.beginPath();
  ctx.arc(pad + 170, vH / 2, 8, 0, Math.PI * 2);
  ctx.arc(vW - pad - 170, vH / 2, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(pad + 170, vH / 2, 115, -0.62, 0.62);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(vW - pad - 170, vH / 2, 115, Math.PI - 0.62, Math.PI + 0.62);
  ctx.stroke();

  // Corner arcs
  const cr = 34;
  ctx.beginPath();
  ctx.arc(pad, pad, cr, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(vW - pad, pad, cr, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pad, vH - pad, cr, -Math.PI / 2, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(vW - pad, vH - pad, cr, Math.PI, Math.PI * 1.5);
  ctx.stroke();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = lowPower ? Math.min(2, maxAnisotropy) : Math.min(8, maxAnisotropy);
  map.needsUpdate = true;

  // Grass bump map
  const bSize = 256;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = bSize;
  bCanvas.height = bSize;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, bSize, bSize);
  for (let i = 0; i < 4200; i++) {
    const shade = 90 + Math.floor(Math.random() * 80);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(Math.random() * bSize, Math.random() * bSize, 2, 3);
  }
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(24, 14);
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createNetTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  const step = 16;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

function createBallTextures(
  skin: BallSkin,
  lowPower: boolean,
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = lowPower ? 256 : 512;
  const vSize = 512;
  const scale = size / vSize;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.scale(scale, scale);

  const skinDef = BALL_SKINS.find((b) => b.id === skin) ?? BALL_SKINS[0];

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, vSize, vSize);
  bCtx.fillStyle = '#d0d0d0';
  bCtx.fillRect(0, 0, vSize, vSize);

  const grad = ctx.createLinearGradient(0, 0, vSize, vSize);
  grad.addColorStop(0, skinDef.color);
  grad.addColorStop(1, skinDef.glow);

  const cols = 8;
  const rows = 4;
  const cw = vSize / cols;
  const ch = vSize / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * cw + cw * 0.5;
      const py = r * ch + ch * 0.5;
      if ((r + c) % 2 === 0) {
        ctx.fillStyle = grad;
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
          const x = px + Math.cos(ang) * 24;
          const y = py + Math.sin(ang) * 24;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      }
      // Seam groove on bump map
      bCtx.strokeStyle = '#404040';
      bCtx.lineWidth = 4;
      bCtx.beginPath();
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
        const x = px + Math.cos(ang) * 26;
        const y = py + Math.sin(ang) * 26;
        if (k === 0) bCtx.moveTo(x, y);
        else bCtx.lineTo(x, y);
      }
      bCtx.closePath();
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  return { map, bumpMap };
}

function createShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRingTexture(hexColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.strokeStyle = hexColor;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(64, 64, 38, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class MagiaSoccerEngine {
  private container: HTMLElement;
  private config: TeamCustomization;
  private stadium: StadiumDef;
  private onHudUpdate: (hud: LiveMatchHudState) => void;
  private onMatchEnd: (stats: MatchStats) => void;

  private isSoftwareGl: boolean;
  private isTouchDevice: boolean;
  private isLowPowerMode: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();

  private disposableGeos: THREE.BufferGeometry[] = [];
  private disposableMats: THREE.Material[] = [];
  private disposableTexs: THREE.Texture[] = [];
  private sharedCharAssets: SharedCharacterAssets;

  private players: PlayerEntity[] = [];
  private activePlayerIndex = 0;

  private ballGroup!: THREE.Group;
  private ballMesh!: THREE.Mesh;
  private ballShadow!: THREE.Mesh;
  private ballPos = { x: 0, y: BALL_RADIUS, z: 0 };
  private ballVel = { x: 0, y: 0, z: 0 };
  private ballOwner: PlayerEntity | null = null;
  private ballLastActor: PlayerEntity | null = null;
  private ballPickupLock = 0;
  private ballMagicShotTimer = 0;
  private ballMagicColor = new THREE.Color('#fb7185');
  private ballMagnetTarget: PlayerEntity | null = null;
  private ballMagnetTimer = 0;
  private ballDribblePhase = 0;

  // Zero-GC scratch buffers for Tactical AI (Context Steering & Support Spots)
  private aiSpotScratch = { x: 0, z: 0 };
  private aiSteerScratch = { x: 0, z: 0 };

  private particleInstanced!: THREE.InstancedMesh;
  private particlePool: ParticleSlot[] = [];

  // 3D Confetti Cannons & Special Goal Celebration VFX (zero-GC pooled)
  private confettiInstanced!: THREE.InstancedMesh;
  private confettiPool: ConfettiPiece[] = [];
  private goalFxGroup!: THREE.Group;
  private goalBeamOuter!: THREE.Mesh;
  private goalBeamInner!: THREE.Mesh;
  private goalShockRingA!: THREE.Mesh;
  private goalShockRingB!: THREE.Mesh;
  private goalFlashLight!: THREE.PointLight;
  private goalFxTimer = 0;
  private goalFxMaxTime = 1.8;
  private goalFxColor = new THREE.Color('#fde047');

  // Shot & Special Goal Telemetry
  private lastShotTeam: 'player' | 'ai' | null = null;
  private lastShotWasMagic = false;
  private lastShotWasAirborne = false;
  private lastShotSpeed = 0;
  private lastShotDist = 0;
  private lastPassTimer = 0;
  private lastPassTeam: 'player' | 'ai' | null = null;
  private specialGoalTitle: string | null = null;
  private specialGoalSubtitle: string | null = null;
  private lastGoalTeam: 'player' | 'ai' = 'player';
  private lastGoalBallZ = 0;
  private lastGoalWasGoldenGoal = false;

  // Zero-GC Multi-Angle 3D Action Replay System
  private replayBuffer: ReplayFrame[] = [];
  private replayWriteIdx = 0;
  private replayCount = 0;
  private replayOrder = new Int32Array(REPLAY_BUFFER_SIZE);
  private replayTotalFrames = 0;
  private replayGoalFrameIdx = 0;
  private replayCursor = 0;
  private isReplay = false;
  private replayCutIndex = -1;
  private replayGoalBurstTriggered = false;
  private replayCameraLabel: string | null = null;
  private replaySpeedLabel: string | null = null;
  private goalPostRecordTimer = 0;
  private replayCamPosX = 0;
  private replayCamPosY = 12;
  private replayCamPosZ = 18;
  private replayLookX = 0;
  private replayLookY = 1;
  private replayLookZ = 0;
  private replayCurrentBallX = 0;
  private replayCurrentBallY = BALL_RADIUS;
  private replayCurrentBallZ = 0;

  private tournamentMatch: TournamentMatchContext | null = null;
  private isGoldenGoal = false;

  private floatingCrystals: THREE.InstancedMesh | null = null;
  private floatingClouds: THREE.Group[] = [];
  private cornerFlags: THREE.Mesh[] = [];
  private magicRingEffectMesh!: THREE.Mesh;
  private magicRingLife = 0;

  private trajectoryDots!: THREE.InstancedMesh;
  private trajectoryTargetRing!: THREE.Mesh;
  private trajectoryWasVisible = false;
  private shootChargeTime = 0;
  private shotVelScratch = { x: 0, y: 0, z: 0 };
  private fieldBonuses: FieldBonusSlot[] = [];
  private bonusSpawnTimer = 5.5;
  private hazardVisuals!: FieldHazardVisuals;
  private hazard: FieldHazardState = {
    active: false,
    type: 'ball_snatcher_monster',
    color: '#c026d3',
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    yaw: 0,
    life: 0,
    maxLife: 9.5,
    warmupTimer: 0,
    phase: 0,
    carryingBall: false,
    carryTimer: 0,
    stealCooldown: 0,
  };
  private hazardSpawnTimer = 11.5;
  private autoSwitchCooldown = 0;
  private perfFrameCount = 0;
  private perfFrameTimeAcc = 0;
  private perfQualityLevel = 0;

  private input: EngineInputState = {
    moveX: 0,
    moveY: 0,
    passTrigger: false,
    shootTrigger: false,
    shootHeld: false,
    dashTrigger: false,
    magicTrigger: false,
    slideTrigger: false,
    flyHeld: false,
  };

  private stats: MatchStats = {
    playerScore: 0,
    aiScore: 0,
    magicGoals: 0,
    shots: 0,
    passes: 0,
    steals: 0,
  };

  private timeRemaining: number;
  private playerMagicCharge = 65;
  private aiMagicCharge = 35;
  private goalPauseTimer = 0;
  private bannerText: string | null = 'CALCIO D’INIZIO!';
  private bannerTone: LiveMatchHudState['bannerTone'] = 'info';
  private bannerTimer = 1.6;
  private isPaused = false;
  private matchEnded = false;
  private hudSyncTimer = 0;

  private frameId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  private camTargetX = 0;
  private camTargetZ = 0;

  constructor(
    container: HTMLElement,
    config: TeamCustomization,
    onHudUpdate: (hud: LiveMatchHudState) => void,
    onMatchEnd: (stats: MatchStats) => void,
    tournamentMatch?: TournamentMatchContext | null,
  ) {
    this.container = container;
    this.config = config;
    this.tournamentMatch = tournamentMatch ?? null;
    this.stadium = getStadiumById(tournamentMatch?.stadiumId ?? config.stadiumId);
    this.onHudUpdate = onHudUpdate;
    this.onMatchEnd = onMatchEnd;
    this.timeRemaining = config.durationSec;
    if (tournamentMatch) {
      this.bannerText = `${tournamentMatch.roundLabel.toUpperCase()} · VS ${tournamentMatch.opponent.name.toUpperCase()}`;
      this.bannerTimer = 2.4;
    }

    this.isSoftwareGl = detectSoftwareWebGL();
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)')?.matches || navigator.maxTouchPoints > 0);
    this.isLowPowerMode = this.isSoftwareGl || this.isTouchDevice;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isLowPowerMode,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    const targetDpr = this.isSoftwareGl
      ? 1
      : this.isTouchDevice
      ? Math.min(window.devicePixelRatio || 1, 1.25)
      : Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(targetDpr);
    this.renderer.shadowMap.enabled = !this.isLowPowerMode;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.stadium.skyTop);
    this.scene.fog = new THREE.FogExp2(this.stadium.skyHorizon, 0.0062);

    if (!this.isLowPowerMode) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = envTex;
      this.disposableTexs.push(envTex);
      pmrem.dispose();
    }

    const aspect = width / height;
    this.camera = new THREE.PerspectiveCamera(34, aspect, 0.5, 280);
    this.updateCameraTransform(1);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.sharedCharAssets = createSharedCharacterAssets(maxAniso, this.isLowPowerMode);

    this.setupLights();
    this.buildFloatingStadium(maxAniso);
    this.buildBall();
    this.buildParticles();
    this.buildGoalCelebrationFX();
    this.buildTrajectoryPreview();
    this.buildFieldBonuses();
    this.buildFieldHazards();
    this.buildTeams(maxAniso);
    this.initReplayBuffer();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    soundEngine.startStadiumAmbience();
    soundEngine.playWhistle();
    this.emitHud();
    this.clock.start();
    this.startLoop();
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(
      0xe0e7ff,
      0x1e293b,
      this.isLowPowerMode ? 1.18 : 0.85,
    );
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, this.isLowPowerMode ? 1.75 : 1.65);
    keyLight.position.set(22, 36, 24);
    keyLight.castShadow = !this.isLowPowerMode;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 110;
    keyLight.shadow.camera.left = -38;
    keyLight.shadow.camera.right = 38;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      this.stadium.rimLightColor,
      this.isLowPowerMode ? 0.95 : 0.82,
    );
    rimLight.position.set(-24, 18, -26);
    this.scene.add(rimLight);
  }

  private trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    this.disposableGeos.push(g);
    return g;
  };

  private trackMat = <T extends THREE.Material>(m: T): T => {
    this.disposableMats.push(m);
    return m;
  };

  private trackTex = <T extends THREE.Texture>(t: T): T => {
    this.disposableTexs.push(t);
    return t;
  };

  private buildFloatingStadium(maxAniso: number): void {
    const stadiumGroup = new THREE.Group();

    // 1. Realistic 60x32 grass turf with bump map
    const pitchTextures = createRealisticPitchTextures(
      this.stadium,
      maxAniso,
      this.isLowPowerMode,
    );
    this.trackTex(pitchTextures.map);
    this.trackTex(pitchTextures.bumpMap);

    const pitchGeo = this.trackGeo(
      new THREE.BoxGeometry(PITCH_HALF_W * 2 + 4.4, 0.6, PITCH_HALF_D * 2 + 4.4),
    );
    const pitchMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: pitchTextures.map,
        bumpMap: this.isLowPowerMode ? undefined : pitchTextures.bumpMap,
        bumpScale: 0.055,
        roughness: 0.86,
        metalness: 0.02,
      }),
    );
    const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
    pitchMesh.position.y = -0.3;
    pitchMesh.receiveShadow = !this.isLowPowerMode;
    stadiumGroup.add(pitchMesh);

    // 2. Sculpted Floating Stone Platform & Terraced Stadium Stands
    const stoneMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: this.stadium.stoneColor,
        roughness: 0.62,
        metalness: 0.18,
      }),
    );
    const standMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.72,
        metalness: 0.12,
      }),
    );
    const crystalMat = this.trackMat(
      this.isLowPowerMode
        ? new THREE.MeshStandardMaterial({
            color: this.stadium.crystalColor,
            emissive: this.stadium.crystalColor,
            emissiveIntensity: 0.5,
            roughness: 0.2,
            metalness: 0.2,
          })
        : new THREE.MeshPhysicalMaterial({
            color: this.stadium.crystalColor,
            emissive: this.stadium.crystalColor,
            emissiveIntensity: 0.45,
            roughness: 0.15,
            metalness: 0.18,
            clearcoat: 1.0,
          }),
    );

    // Tapered floating rock underside
    const baseIslandGeo = this.trackGeo(
      new THREE.CylinderGeometry(36.0, 10.5, 13.5, 10),
    );
    const baseIsland = new THREE.Mesh(baseIslandGeo, stoneMat);
    baseIsland.position.y = -7.35;
    baseIsland.scale.set(1.06, 1, 0.62);
    stadiumGroup.add(baseIsland);

    // Levitation crystal core underneath
    const coreGeo = this.trackGeo(new THREE.OctahedronGeometry(4.6, 0));
    const coreMesh = new THREE.Mesh(coreGeo, crystalMat);
    coreMesh.position.y = -15.6;
    stadiumGroup.add(coreMesh);

    // Multi-tiered stands along North (-Z) and South (+Z) sidelines (keeping South lower so camera never occludes pitch)
    for (let tier = 0; tier < 3; tier++) {
      const northStandGeo = this.trackGeo(
        new THREE.BoxGeometry(PITCH_HALF_W * 2 + 6 + tier * 2.2, 1.35, 1.8),
      );
      const northTier = new THREE.Mesh(northStandGeo, tier % 2 === 0 ? standMat : stoneMat);
      northTier.position.set(0, 0.68 + tier * 1.15, -PITCH_HALF_D - 3.6 - tier * 1.8);
      northTier.receiveShadow = !this.isSoftwareGl;
      stadiumGroup.add(northTier);

      // Glowing bench accent strip
      const stripGeo = this.trackGeo(
        new THREE.BoxGeometry(PITCH_HALF_W * 2 + 5 + tier * 2.0, 0.14, 0.18),
      );
      const strip = new THREE.Mesh(stripGeo, crystalMat);
      strip.position.set(0, 1.36 + tier * 1.15, -PITCH_HALF_D - 2.75 - tier * 1.8);
      stadiumGroup.add(strip);
    }

    // End-zone curved stands behind both goals
    for (const dir of [-1, 1]) {
      for (let tier = 0; tier < 2; tier++) {
        const endGeo = this.trackGeo(
          new THREE.BoxGeometry(2.0, 1.25, PITCH_HALF_D * 2 + 4 + tier * 2),
        );
        const endTier = new THREE.Mesh(endGeo, tier === 0 ? standMat : stoneMat);
        endTier.position.set(dir * (PITCH_HALF_W + 4.4 + tier * 1.9), 0.62 + tier * 1.1, 0);
        stadiumGroup.add(endTier);
      }
    }

    // 4 Corner Stadium Floodlight Towers
    const towerGeo = this.trackGeo(new THREE.CylinderGeometry(0.28, 0.45, 12.5, 10));
    const headGeo = this.trackGeo(new THREE.BoxGeometry(2.6, 1.2, 0.5));
    const lampMat = this.trackMat(
      new THREE.MeshBasicMaterial({ color: '#fef9c3' }),
    );
    const towerPositions: Array<[number, number]> = [
      [-PITCH_HALF_W - 2.6, -PITCH_HALF_D - 2.6],
      [PITCH_HALF_W + 2.6, -PITCH_HALF_D - 2.6],
      [-PITCH_HALF_W - 2.6, PITCH_HALF_D + 2.6],
      [PITCH_HALF_W + 2.6, PITCH_HALF_D + 2.6],
    ];
    for (const [tx, tz] of towerPositions) {
      const pole = new THREE.Mesh(towerGeo, stoneMat);
      pole.position.set(tx, 6.25, tz);
      stadiumGroup.add(pole);

      const head = new THREE.Mesh(headGeo, lampMat);
      head.position.set(tx, 12.6, tz);
      head.lookAt(0, 0, 0);
      stadiumGroup.add(head);
    }

    // 4 Corner Flags waving gently
    const flagPoleGeo = this.trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 8));
    const flagClothGeo = this.trackGeo(new THREE.PlaneGeometry(0.6, 0.38));
    const flagMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: this.stadium.crystalColor,
        emissive: this.stadium.crystalColor,
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
      }),
    );
    for (const [fx, fz] of [
      [-PITCH_HALF_W + 0.1, -PITCH_HALF_D + 0.1],
      [PITCH_HALF_W - 0.1, -PITCH_HALF_D + 0.1],
      [-PITCH_HALF_W + 0.1, PITCH_HALF_D - 0.1],
      [PITCH_HALF_W - 0.1, PITCH_HALF_D - 0.1],
    ]) {
      const fPole = new THREE.Mesh(flagPoleGeo, stoneMat);
      fPole.position.set(fx, 0.75, fz);
      stadiumGroup.add(fPole);

      const fCloth = new THREE.Mesh(flagClothGeo, flagMat);
      fCloth.position.set(fx + 0.3, 1.28, fz);
      stadiumGroup.add(fCloth);
      this.cornerFlags.push(fCloth);
    }

    // Low perimeter arcade energy rails (ball rebounds cleanly inside the large pitch)
    const wallMat = this.trackMat(
      this.isLowPowerMode
        ? new THREE.MeshStandardMaterial({
            color: this.stadium.crystalColor,
            emissive: this.stadium.crystalColor,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.42,
            roughness: 0.22,
          })
        : new THREE.MeshPhysicalMaterial({
            color: this.stadium.crystalColor,
            emissive: this.stadium.crystalColor,
            emissiveIntensity: 0.32,
            transparent: true,
            opacity: 0.42,
            roughness: 0.18,
          }),
    );
    const railH = 0.65;
    const northWallGeo = this.trackGeo(new THREE.BoxGeometry(PITCH_HALF_W * 2 + 0.5, railH, 0.28));
    const northWall = new THREE.Mesh(northWallGeo, wallMat);
    northWall.position.set(0, railH / 2, -PITCH_HALF_D - 0.14);
    stadiumGroup.add(northWall);

    const southWall = new THREE.Mesh(northWallGeo, wallMat);
    southWall.position.set(0, railH / 2, PITCH_HALF_D + 0.14);
    stadiumGroup.add(southWall);

    const sideSegLen = PITCH_HALF_D - GOAL_HALF_W;
    const sideGeo = this.trackGeo(new THREE.BoxGeometry(0.28, railH, sideSegLen));
    for (const sx of [-PITCH_HALF_W - 0.14, PITCH_HALF_W + 0.14]) {
      for (const sz of [-GOAL_HALF_W - sideSegLen / 2, GOAL_HALF_W + sideSegLen / 2]) {
        const seg = new THREE.Mesh(sideGeo, wallMat);
        seg.position.set(sx, railH / 2, sz);
        stadiumGroup.add(seg);
      }
    }

    // Realistic 3D Goals with woven net texture & stanchions
    const netTex = this.trackTex(createNetTexture());
    this.buildGoal(stadiumGroup, -PITCH_HALF_W, 1, this.config.kitPrimary, netTex);
    const aiColor =
      this.tournamentMatch?.opponent.kitPrimary ??
      (this.config.faction === 'fairies' ? '#a855f7' : '#ec4899');
    this.buildGoal(stadiumGroup, PITCH_HALF_W, -1, aiColor, netTex);

    // Orbiting levitating Magix crystals
    const shardGeo = this.trackGeo(new THREE.OctahedronGeometry(1.15, 0));
    const shardCount = 32;
    const shards = new THREE.InstancedMesh(shardGeo, crystalMat, shardCount);
    shards.frustumCulled = false;
    for (let i = 0; i < shardCount; i++) {
      const ang = (i / shardCount) * Math.PI * 2;
      const radX = 39.5 + (i % 3) * 3.5;
      const radZ = 24.5 + (i % 3) * 2.5;
      _vec3A.set(Math.cos(ang) * radX, -2.5 + Math.sin(i * 1.9) * 3.0, Math.sin(ang) * radZ);
      _quat.setFromEuler(new THREE.Euler(i * 0.4, ang, 0));
      const sc = 0.85 + (i % 4) * 0.25;
      _scaleVec.set(sc, sc * 1.8, sc);
      _mat4.compose(_vec3A, _quat, _scaleVec);
      shards.setMatrixAt(i, _mat4);
    }
    shards.instanceMatrix.needsUpdate = true;
    shards.computeBoundingSphere();
    stadiumGroup.add(shards);
    this.floatingCrystals = shards;

    // Drifting sky clouds below the floating stadium
    const cloudMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.92,
        transparent: true,
        opacity: 0.68,
      }),
    );
    const puffGeo = this.trackGeo(new THREE.SphereGeometry(3.2, 12, 10));
    for (let c = 0; c < 10; c++) {
      const cloud = new THREE.Group();
      const ang = (c / 10) * Math.PI * 2;
      const dist = 48 + (c % 3) * 10;
      cloud.position.set(Math.cos(ang) * dist, -9 - (c % 3) * 3.5, Math.sin(ang) * dist * 0.65);
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set((p - 1) * 3.0, p === 1 ? 0.7 : 0, 0);
        puff.scale.set(1.3, 0.7, 0.95);
        cloud.add(puff);
      }
      this.scene.add(cloud);
      this.floatingClouds.push(cloud);
    }

    this.scene.add(stadiumGroup);

    // Ground spell pulse ring
    const ringTex = this.trackTex(createRingTexture(this.stadium.crystalColor));
    const ringGeo = this.trackGeo(new THREE.PlaneGeometry(1, 1));
    const ringMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: ringTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    this.magicRingEffectMesh = new THREE.Mesh(ringGeo, ringMat);
    this.magicRingEffectMesh.rotation.x = -Math.PI / 2;
    this.magicRingEffectMesh.position.y = 0.06;
    this.scene.add(this.magicRingEffectMesh);
  }

  private buildGoal(
    parent: THREE.Group,
    xPos: number,
    dir: number,
    glowHex: string,
    netTex: THREE.Texture,
  ): void {
    const goalGroup = new THREE.Group();
    goalGroup.position.set(xPos, 0, 0);

    const postMat = this.trackMat(
      this.isLowPowerMode
        ? new THREE.MeshStandardMaterial({
            color: '#f8fafc',
            metalness: 0.78,
            roughness: 0.25,
          })
        : new THREE.MeshPhysicalMaterial({
            color: '#f8fafc',
            metalness: 0.82,
            roughness: 0.2,
            clearcoat: 0.8,
          }),
    );
    const netMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: netTex,
        color: '#ffffff',
        emissive: glowHex,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      }),
    );

    const postGeo = this.trackGeo(
      new THREE.CylinderGeometry(0.13, 0.13, GOAL_HEIGHT, this.isLowPowerMode ? 8 : 12),
    );
    const leftPost = new THREE.Mesh(postGeo, postMat);
    leftPost.position.set(0, GOAL_HEIGHT / 2, -GOAL_HALF_W);
    leftPost.castShadow = !this.isLowPowerMode;
    goalGroup.add(leftPost);

    const rightPost = new THREE.Mesh(postGeo, postMat);
    rightPost.position.set(0, GOAL_HEIGHT / 2, GOAL_HALF_W);
    rightPost.castShadow = !this.isLowPowerMode;
    goalGroup.add(rightPost);

    const barGeo = this.trackGeo(
      new THREE.CylinderGeometry(0.13, 0.13, GOAL_HALF_W * 2 + 0.26, 12),
    );
    const crossbar = new THREE.Mesh(barGeo, postMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(0, GOAL_HEIGHT, 0);
    goalGroup.add(crossbar);

    // Rear stanchions
    const stanchionGeo = this.trackGeo(new THREE.CylinderGeometry(0.06, 0.06, GOAL_DEPTH, 8));
    for (const sz of [-GOAL_HALF_W, GOAL_HALF_W]) {
      const topBar = new THREE.Mesh(stanchionGeo, postMat);
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(-dir * (GOAL_DEPTH / 2), GOAL_HEIGHT, sz);
      goalGroup.add(topBar);

      const backPost = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.06, 0.06, GOAL_HEIGHT, 8)),
        postMat,
      );
      backPost.position.set(-dir * GOAL_DEPTH, GOAL_HEIGHT / 2, sz);
      goalGroup.add(backPost);

      const sideNet = new THREE.Mesh(
        this.trackGeo(new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT)),
        netMat,
      );
      sideNet.position.set(-dir * (GOAL_DEPTH / 2), GOAL_HEIGHT / 2, sz);
      goalGroup.add(sideNet);
    }

    const backNet = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(GOAL_HALF_W * 2, GOAL_HEIGHT)),
      netMat,
    );
    backNet.rotation.y = Math.PI / 2;
    backNet.position.set(-dir * GOAL_DEPTH, GOAL_HEIGHT / 2, 0);
    goalGroup.add(backNet);

    const roofNet = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HALF_W * 2)),
      netMat,
    );
    roofNet.rotation.x = Math.PI / 2;
    roofNet.position.set(-dir * (GOAL_DEPTH / 2), GOAL_HEIGHT, 0);
    goalGroup.add(roofNet);

    parent.add(goalGroup);
  }

  private buildBall(): void {
    this.ballGroup = new THREE.Group();
    const { map, bumpMap } = createBallTextures(this.config.ballSkin, this.isLowPowerMode);
    this.trackTex(map);
    this.trackTex(bumpMap);
    const skinDef = BALL_SKINS.find((b) => b.id === this.config.ballSkin) ?? BALL_SKINS[0];

    const geo = this.trackGeo(
      new THREE.SphereGeometry(
        BALL_RADIUS,
        this.isLowPowerMode ? 18 : 28,
        this.isLowPowerMode ? 14 : 22,
      ),
    );
    const mat = this.trackMat(
      this.isLowPowerMode
        ? new THREE.MeshStandardMaterial({
            map,
            roughness: 0.34,
            metalness: 0.08,
            emissive: skinDef.glow,
            emissiveIntensity: 0.14,
          })
        : new THREE.MeshPhysicalMaterial({
            map,
            bumpMap,
            bumpScale: 0.035,
            roughness: 0.34,
            metalness: 0.08,
            clearcoat: 0.45,
            emissive: skinDef.glow,
            emissiveIntensity: 0.1,
          }),
    );
    this.ballMesh = new THREE.Mesh(geo, mat);
    this.ballMesh.castShadow = !this.isLowPowerMode;
    this.ballGroup.add(this.ballMesh);
    this.scene.add(this.ballGroup);

    const shadowTex = this.trackTex(createShadowTexture());
    const shadowGeo = this.trackGeo(new THREE.PlaneGeometry(1.15, 1.15));
    const shadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
    );
    this.ballShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.y = 0.025;
    this.scene.add(this.ballShadow);
  }

  private buildParticles(): void {
    const geo = this.trackGeo(new THREE.SphereGeometry(0.16, 8, 8));
    const mat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.9,
      }),
    );
    this.particleInstanced = new THREE.InstancedMesh(geo, mat, PARTICLE_POOL_SIZE);
    this.particleInstanced.frustumCulled = false;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particlePool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        scale: 0,
        color: new THREE.Color('#ffffff'),
      });
      _vec3A.set(0, -50, 0);
      _quat.identity();
      _scaleVec.set(0, 0, 0);
      _mat4.compose(_vec3A, _quat, _scaleVec);
      this.particleInstanced.setMatrixAt(i, _mat4);
      this.particleInstanced.setColorAt(i, _colorTmp.set('#ffffff'));
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    if (this.particleInstanced.instanceColor) {
      this.particleInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.particleInstanced);
  }

  private buildGoalCelebrationFX(): void {
    // 160-piece 3D tumbling confetti cannon pool behind both goals
    const confettiGeo = this.trackGeo(new THREE.PlaneGeometry(0.24, 0.14));
    const confettiMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        side: THREE.DoubleSide,
      }),
    );
    this.confettiInstanced = new THREE.InstancedMesh(
      confettiGeo,
      confettiMat,
      CONFETTI_POOL_SIZE,
    );
    this.confettiInstanced.frustumCulled = false;

    _vec3A.set(0, -50, 0);
    _quat.identity();
    _scaleVec.set(0, 0, 0);
    _mat4.compose(_vec3A, _quat, _scaleVec);

    for (let i = 0; i < CONFETTI_POOL_SIZE; i++) {
      this.confettiPool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        life: 0,
        maxLife: 2.2,
        scaleX: 1,
        scaleY: 1,
        swayPhase: Math.random() * Math.PI * 2,
        color: new THREE.Color(CONFETTI_PALETTE[i % CONFETTI_PALETTE.length]),
      });
      this.confettiInstanced.setMatrixAt(i, _mat4);
      this.confettiInstanced.setColorAt(
        i,
        _colorTmp.set(CONFETTI_PALETTE[i % CONFETTI_PALETTE.length]),
      );
    }
    this.confettiInstanced.instanceMatrix.needsUpdate = true;
    if (this.confettiInstanced.instanceColor) {
      this.confettiInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.confettiInstanced);

    // Spectacular Goal Energy Pillar + Twin Shockwave Rings + Stadium Flash
    this.goalFxGroup = new THREE.Group();
    this.goalFxGroup.visible = false;

    const beamOuterGeo = this.trackGeo(new THREE.CylinderGeometry(1.45, 2.35, 16, 18, 1, true));
    const beamOuterMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.goalBeamOuter = new THREE.Mesh(beamOuterGeo, beamOuterMat);
    this.goalBeamOuter.position.y = 8;
    this.goalFxGroup.add(this.goalBeamOuter);

    const beamInnerGeo = this.trackGeo(new THREE.CylinderGeometry(0.55, 0.95, 18, 14, 1, true));
    const beamInnerMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.goalBeamInner = new THREE.Mesh(beamInnerGeo, beamInnerMat);
    this.goalBeamInner.position.y = 9;
    this.goalFxGroup.add(this.goalBeamInner);

    const ringAGeo = this.trackGeo(new THREE.RingGeometry(0.7, 1.35, 28));
    const ringAMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.goalShockRingA = new THREE.Mesh(ringAGeo, ringAMat);
    this.goalShockRingA.rotation.x = -Math.PI / 2;
    this.goalShockRingA.position.y = 0.12;
    this.goalFxGroup.add(this.goalShockRingA);

    const ringBGeo = this.trackGeo(new THREE.RingGeometry(0.45, 0.95, 28));
    const ringBMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.goalShockRingB = new THREE.Mesh(ringBGeo, ringBMat);
    this.goalShockRingB.rotation.x = -Math.PI / 2;
    this.goalShockRingB.position.y = 0.16;
    this.goalFxGroup.add(this.goalShockRingB);

    this.goalFlashLight = new THREE.PointLight('#fde047', 0, 26, 1.4);
    this.goalFlashLight.position.set(0, 3.6, 0);
    this.goalFxGroup.add(this.goalFlashLight);

    this.scene.add(this.goalFxGroup);
  }

  private initReplayBuffer(): void {
    this.replayBuffer = [];
    const playerCount = this.players.length;
    for (let f = 0; f < REPLAY_BUFFER_SIZE; f++) {
      const poses: ReplayPlayerPose[] = [];
      for (let i = 0; i < playerCount; i++) {
        poses.push({
          x: 0,
          y: 0,
          z: 0,
          yaw: 0,
          bodyY: 0,
          bodyRoll: 0,
          pelvisY: 0,
          pelvisZ: 0,
          torsoX: 0,
          torsoY: 0,
          torsoZ: 0,
          chestX: 0,
          chestY: 0,
          chestZ: 0,
          neckX: 0,
          headX: 0,
          headY: 0,
          hairX: 0,
          hairZ: 0,
          legLX: 0,
          legRX: 0,
          legLZ: 0,
          legRZ: 0,
          kneeLX: 0,
          kneeRX: 0,
          ankleLX: 0,
          ankleRX: 0,
          armLX: 0,
          armRX: 0,
          armLZ: -0.18,
          armRZ: 0.18,
          elbowLX: -0.22,
          elbowRX: -0.22,
          wristLX: 0,
          wristRX: 0,
          wingLY: 0.35,
          wingRY: -0.35,
          wingPitch: 0,
          auraOpacity: 0,
          shadowScale: 1,
          shadowOpacity: 0.85,
        });
      }
      this.replayBuffer.push({
        ballX: 0,
        ballY: BALL_RADIUS,
        ballZ: 0,
        ballRotX: 0,
        ballRotZ: 0,
        ballMagicActive: false,
        ballMagicHex: 0xfb7185,
        players: poses,
        hazardActive: false,
        hazardType: 'ball_snatcher_monster',
        hazardX: 0,
        hazardZ: 0,
        hazardYaw: 0,
      });
    }
    this.replayWriteIdx = 0;
    this.replayCount = 0;
  }

  private buildTrajectoryPreview(): void {
    const dotGeo = this.trackGeo(new THREE.SphereGeometry(0.16, 10, 8));
    const dotMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.9,
      }),
    );
    this.trajectoryDots = new THREE.InstancedMesh(dotGeo, dotMat, TRAJECTORY_DOT_COUNT);
    this.trajectoryDots.frustumCulled = false;
    _vec3A.set(0, -50, 0);
    _quat.identity();
    _scaleVec.set(0, 0, 0);
    _mat4.compose(_vec3A, _quat, _scaleVec);
    for (let i = 0; i < TRAJECTORY_DOT_COUNT; i++) {
      this.trajectoryDots.setMatrixAt(i, _mat4);
      this.trajectoryDots.setColorAt(i, _colorTmp.set('#38bdf8'));
    }
    this.trajectoryDots.instanceMatrix.needsUpdate = true;
    if (this.trajectoryDots.instanceColor) {
      this.trajectoryDots.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.trajectoryDots);

    const targetGeo = this.trackGeo(new THREE.RingGeometry(0.45, 0.72, 24));
    const targetMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      }),
    );
    this.trajectoryTargetRing = new THREE.Mesh(targetGeo, targetMat);
    this.trajectoryTargetRing.rotation.x = -Math.PI / 2;
    this.trajectoryTargetRing.position.y = 0.06;
    this.trajectoryTargetRing.visible = false;
    this.scene.add(this.trajectoryTargetRing);
  }

  private buildFieldBonuses(): void {
    const coreGeo = this.trackGeo(new THREE.OctahedronGeometry(0.54, 0));
    const haloGeo = this.trackGeo(new THREE.TorusGeometry(0.84, 0.055, 10, 26));
    const floorRingGeo = this.trackGeo(new THREE.RingGeometry(0.62, 0.9, 24));
    const floorGlowGeo = this.trackGeo(new THREE.CircleGeometry(0.64, 20));
    const satGeo = this.trackGeo(new THREE.IcosahedronGeometry(0.13, 0));

    for (let i = 0; i < MAX_FIELD_BONUSES; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const coreMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#ec4899',
          emissive: '#ec4899',
          emissiveIntensity: 0.72,
          roughness: 0.18,
          metalness: 0.32,
        }),
      );
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.y = 1.05;
      group.add(coreMesh);

      const ringMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#fef08a',
          emissive: '#ec4899',
          emissiveIntensity: 0.45,
          roughness: 0.28,
          metalness: 0.85,
        }),
      );
      const ringMesh = new THREE.Mesh(haloGeo, ringMat);
      ringMesh.position.y = 1.05;
      group.add(ringMesh);

      const satellitePivot = new THREE.Group();
      satellitePivot.position.y = 1.05;
      const satelliteMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#ffffff',
        }),
      );
      const satA = new THREE.Mesh(satGeo, satelliteMat);
      satA.position.set(0.92, 0.16, 0);
      satellitePivot.add(satA);
      const satB = new THREE.Mesh(satGeo, satelliteMat);
      satB.position.set(-0.92, -0.16, 0);
      satellitePivot.add(satB);
      group.add(satellitePivot);

      const floorRingMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#ec4899',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      );
      const floorRingMesh = new THREE.Mesh(floorRingGeo, floorRingMat);
      floorRingMesh.rotation.x = -Math.PI / 2;
      floorRingMesh.position.y = 0.05;
      group.add(floorRingMesh);

      const floorGlowMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#ec4899',
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        }),
      );
      const floorGlow = new THREE.Mesh(floorGlowGeo, floorGlowMat);
      floorGlow.rotation.x = -Math.PI / 2;
      floorGlow.position.y = 0.035;
      group.add(floorGlow);

      this.scene.add(group);
      this.fieldBonuses.push({
        active: false,
        type: 'instant_magic',
        label: 'Sfera Magica',
        color: '#ec4899',
        x: 0,
        z: 0,
        life: 0,
        maxLife: 16,
        phase: i * 2.1,
        group,
        coreMesh,
        coreMat,
        ringMesh,
        ringMat,
        floorRingMesh,
        floorRingMat,
        floorGlowMat,
        satellitePivot,
        satelliteMat,
      });
    }
  }

  private buildFieldHazards(): void {
    const shadowTex = this.trackTex(createShadowTexture());
    const shadowGeo = this.trackGeo(new THREE.PlaneGeometry(1.75, 1.75));
    const shadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.68,
      }),
    );

    // 1. Folletto Rubapalla (composite 10-part mischievous monster)
    const impGroup = new THREE.Group();
    impGroup.visible = false;
    const impShadow = new THREE.Mesh(shadowGeo, shadowMat);
    impShadow.rotation.x = -Math.PI / 2;
    impShadow.position.y = 0.03;
    impGroup.add(impShadow);

    const impBodyPivot = new THREE.Group();
    impGroup.add(impBodyPivot);

    const impSkinMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#581c87',
        emissive: '#9333ea',
        emissiveIntensity: 0.28,
        roughness: 0.72,
        metalness: 0.1,
      }),
    );
    const impAccentMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.4,
        roughness: 0.3,
        metalness: 0.55,
      }),
    );
    const impWingMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#c026d3',
        emissive: '#a21caf',
        emissiveIntensity: 0.35,
        roughness: 0.42,
        metalness: 0.2,
      }),
    );
    const impEyeMat = this.trackMat(new THREE.MeshBasicMaterial({ color: '#fef08a' }));

    const impTorso = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.56, 16, 14)),
      impSkinMat,
    );
    impTorso.scale.set(1.02, 0.92, 0.95);
    impTorso.position.y = 0.68;
    impBodyPivot.add(impTorso);

    const impHead = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.42, 16, 14)),
      impSkinMat,
    );
    impHead.position.set(0, 1.24, 0.08);
    impBodyPivot.add(impHead);

    const hornGeo = this.trackGeo(new THREE.ConeGeometry(0.11, 0.42, 8));
    const hornL = new THREE.Mesh(hornGeo, impAccentMat);
    hornL.position.set(-0.26, 1.62, 0.05);
    hornL.rotation.z = 0.42;
    impBodyPivot.add(hornL);
    const hornR = new THREE.Mesh(hornGeo, impAccentMat);
    hornR.position.set(0.26, 1.62, 0.05);
    hornR.rotation.z = -0.42;
    impBodyPivot.add(hornR);

    const eyeGeo = this.trackGeo(new THREE.SphereGeometry(0.09, 10, 8));
    const eyeL = new THREE.Mesh(eyeGeo, impEyeMat);
    eyeL.position.set(-0.16, 1.28, 0.44);
    impBodyPivot.add(eyeL);
    const eyeR = new THREE.Mesh(eyeGeo, impEyeMat);
    eyeR.position.set(0.16, 1.28, 0.44);
    impBodyPivot.add(eyeR);

    const grin = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(0.14, 0.035, 8, 14, Math.PI)),
      impEyeMat,
    );
    grin.position.set(0, 1.13, 0.43);
    grin.rotation.z = Math.PI;
    impBodyPivot.add(grin);

    const clawGeo = this.trackGeo(new THREE.CapsuleGeometry(0.09, 0.34, 6, 8));
    const clawL = new THREE.Mesh(clawGeo, impAccentMat);
    clawL.position.set(-0.46, 0.82, 0.38);
    clawL.rotation.x = Math.PI / 2.4;
    impBodyPivot.add(clawL);
    const clawR = new THREE.Mesh(clawGeo, impAccentMat);
    clawR.position.set(0.46, 0.82, 0.38);
    clawR.rotation.x = Math.PI / 2.4;
    impBodyPivot.add(clawR);

    const impWingGeo = this.trackGeo(new THREE.BoxGeometry(0.68, 0.34, 0.06));
    const impWingL = new THREE.Mesh(impWingGeo, impWingMat);
    impWingL.position.set(-0.56, 0.96, -0.24);
    impBodyPivot.add(impWingL);
    const impWingR = new THREE.Mesh(impWingGeo, impWingMat);
    impWingR.position.set(0.56, 0.96, -0.24);
    impBodyPivot.add(impWingR);

    this.scene.add(impGroup);

    // 2. Spettro Ipnotico (composite 8-part hypnotic distraction phantom)
    const wispGroup = new THREE.Group();
    wispGroup.visible = false;

    const wispFloorRing = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(0.85, 1.2, 26)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#e879f9',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        }),
      ),
    );
    wispFloorRing.rotation.x = -Math.PI / 2;
    wispFloorRing.position.y = 0.045;
    wispGroup.add(wispFloorRing);

    const wispBodyPivot = new THREE.Group();
    wispGroup.add(wispBodyPivot);

    const wispCloakMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: '#c084fc',
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.15,
        transparent: true,
        opacity: 0.86,
      }),
    );
    const wispCloak = new THREE.Mesh(
      this.trackGeo(new THREE.ConeGeometry(0.58, 1.35, 14)),
      wispCloakMat,
    );
    wispCloak.position.y = 1.05;
    wispBodyPivot.add(wispCloak);

    const wispHead = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.42, 16, 12)),
      wispCloakMat,
    );
    wispHead.position.y = 1.62;
    wispBodyPivot.add(wispHead);

    const wispEyeMat = this.trackMat(new THREE.MeshBasicMaterial({ color: '#67e8f9' }));
    const wEyeL = new THREE.Mesh(eyeGeo, wispEyeMat);
    wEyeL.position.set(-0.15, 1.66, 0.36);
    wispBodyPivot.add(wEyeL);
    const wEyeR = new THREE.Mesh(eyeGeo, wispEyeMat);
    wEyeR.position.set(0.15, 1.66, 0.36);
    wispBodyPivot.add(wEyeR);

    const wispHalo = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(0.62, 0.055, 8, 24)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#fde047',
          emissive: '#f59e0b',
          emissiveIntensity: 0.55,
          roughness: 0.22,
          metalness: 0.8,
        }),
      ),
    );
    wispHalo.rotation.x = Math.PI / 2;
    wispHalo.position.y = 2.15;
    wispBodyPivot.add(wispHalo);

    const wispOrbiter = new THREE.Group();
    wispOrbiter.position.y = 1.35;
    const sparkGeo = this.trackGeo(new THREE.OctahedronGeometry(0.14, 0));
    const sparkMat = this.trackMat(new THREE.MeshBasicMaterial({ color: '#f0abfc' }));
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2;
      const spark = new THREE.Mesh(sparkGeo, sparkMat);
      spark.position.set(Math.cos(ang) * 1.15, Math.sin(k * 1.6) * 0.2, Math.sin(ang) * 1.15);
      wispOrbiter.add(spark);
    }
    wispBodyPivot.add(wispOrbiter);
    this.scene.add(wispGroup);

    // 3. Vortice Caotico (composite 6-part arcane spell cyclone on pitch)
    const spellGroup = new THREE.Group();
    spellGroup.visible = false;

    const spellFloorDisc = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(2.15, 28)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#f43f5e',
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
        }),
      ),
    );
    spellFloorDisc.rotation.x = -Math.PI / 2;
    spellFloorDisc.position.y = 0.035;
    spellGroup.add(spellFloorDisc);

    const spellOuterRing = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(1.85, 2.2, 32)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#fb7185',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
        }),
      ),
    );
    spellOuterRing.rotation.x = -Math.PI / 2;
    spellOuterRing.position.y = 0.05;
    spellGroup.add(spellOuterRing);

    const spellInnerRing = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(0.95, 1.22, 18)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#fde047',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        }),
      ),
    );
    spellInnerRing.rotation.x = -Math.PI / 2;
    spellInnerRing.position.y = 0.055;
    spellGroup.add(spellInnerRing);

    const spellBandMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f43f5e',
        emissive: '#e11d48',
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.45,
        transparent: true,
        opacity: 0.78,
      }),
    );
    const spellBandA = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(1.15, 0.075, 10, 28)),
      spellBandMat,
    );
    spellBandA.rotation.x = Math.PI / 2;
    spellBandA.position.y = 0.75;
    spellGroup.add(spellBandA);

    const spellBandB = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(1.55, 0.065, 10, 28)),
      spellBandMat,
    );
    spellBandB.rotation.x = Math.PI / 2;
    spellBandB.position.y = 1.55;
    spellGroup.add(spellBandB);

    const spellCrystal = new THREE.Mesh(
      this.trackGeo(new THREE.OctahedronGeometry(0.38, 0)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#fde047',
          emissive: '#f59e0b',
          emissiveIntensity: 0.85,
          roughness: 0.16,
          metalness: 0.7,
        }),
      ),
    );
    spellCrystal.position.y = 1.15;
    spellGroup.add(spellCrystal);

    this.scene.add(spellGroup);

    this.hazardVisuals = {
      impGroup,
      impBodyPivot,
      impWingL,
      impWingR,
      wispGroup,
      wispBodyPivot,
      wispHalo,
      wispOrbiter,
      spellGroup,
      spellOuterRing,
      spellInnerRing,
      spellBandA,
      spellBandB,
      spellCrystal,
    };
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    hexColor: string,
    count: number,
    speed: number,
    scale = 1,
  ): void {
    const budgetCount =
      this.perfQualityLevel >= 2 ? Math.max(1, Math.ceil(count * 0.45)) : count;
    let spawned = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE && spawned < budgetCount; i++) {
      const slot = this.particlePool[i];
      if (!slot.active) {
        slot.active = true;
        slot.x = x;
        slot.y = y;
        slot.z = z;
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.4 + Math.random() * 0.8);
        slot.vx = Math.cos(ang) * spd;
        slot.vy = 1.4 + Math.random() * 2.4;
        slot.vz = Math.sin(ang) * spd;
        slot.maxLife = 0.35 + Math.random() * 0.3;
        slot.life = slot.maxLife;
        slot.scale = scale;
        slot.color.set(hexColor);
        spawned++;
      }
    }
  }

  private getFormationSlots(
    teamSize: 3 | 4 | 6,
    side: 'player' | 'ai',
  ): Array<{ x: number; z: number; role: PlayerEntity['role'] }> {
    const sign = side === 'player' ? -1 : 1;
    if (teamSize === 3) {
      return [
        { x: sign * 7.5, z: -3.2 * sign * -1, role: 'fwd' },
        { x: sign * 15.0, z: 3.6 * sign * -1, role: 'mid' },
        { x: sign * (PITCH_HALF_W - 1.8), z: 0, role: 'gk' },
      ];
    }
    if (teamSize === 4) {
      return [
        { x: sign * 6.0, z: -2.8 * sign * -1, role: 'fwd' },
        { x: sign * 12.2, z: 5.0 * sign * -1, role: 'mid' },
        { x: sign * 18.8, z: -3.6 * sign * -1, role: 'def' },
        { x: sign * (PITCH_HALF_W - 1.8), z: 0, role: 'gk' },
      ];
    }
    return [
      { x: sign * 5.2, z: 0, role: 'fwd' },
      { x: sign * 11.5, z: -6.2, role: 'mid' },
      { x: sign * 11.5, z: 6.2, role: 'mid' },
      { x: sign * 20.5, z: -4.8, role: 'def' },
      { x: sign * 20.5, z: 4.8, role: 'def' },
      { x: sign * (PITCH_HALF_W - 1.8), z: 0, role: 'gk' },
    ];
  }

  private buildTeams(maxAniso: number): void {
    void maxAniso;
    const shadowTex = this.trackTex(createShadowTexture());
    const playerRingTex = this.trackTex(createRingTexture(this.config.kitPrimary));
    const aiKitPrimary =
      this.tournamentMatch?.opponent.kitPrimary ??
      (this.config.faction === 'fairies' ? '#7e22ce' : '#ec4899');
    const aiKitSecondary =
      this.tournamentMatch?.opponent.kitSecondary ??
      (this.config.faction === 'fairies' ? '#38bdf8' : '#fde047');
    const aiRingTex = this.trackTex(createRingTexture(aiKitPrimary));

    const teamSize: 3 | 4 | 6 =
      this.config.teamSize === 6 ? 6 : this.config.teamSize === 4 ? 4 : 3;
    const ownRoster = this.config.faction === 'fairies' ? FAIRIES_ROSTER : WITCHES_ROSTER;
    const oppFaction =
      this.tournamentMatch?.opponent.faction ??
      (this.config.faction === 'fairies' ? 'witches' : 'fairies');
    const oppRoster = oppFaction === 'fairies' ? FAIRIES_ROSTER : WITCHES_ROSTER;

    // Build player squad of size 3, 4, or 6
    const playerChars: CharacterDef[] = [];
    for (const id of this.config.squadIds) {
      const found = getCharacterById(id);
      if (!playerChars.some((c) => c.id === found.id)) {
        playerChars.push(found);
      }
    }
    for (const c of ownRoster) {
      if (playerChars.length >= teamSize) break;
      if (!playerChars.some((p) => p.id === c.id)) {
        playerChars.push(c);
      }
    }
    const finalPlayerChars = playerChars.slice(0, teamSize);
    const playerSlots = this.getFormationSlots(teamSize, 'player');

    const squadNumbers = [10, 7, 9, 4, 11, 8];
    finalPlayerChars.forEach((def, idx) => {
      const slot = playerSlots[idx];
      const jerseyNumber = slot.role === 'gk' ? 1 : (squadNumbers[idx] ?? idx + 1);
      const rig = buildHyperRealisticCharacter(
        def,
        this.config.kitPrimary,
        this.config.kitSecondary,
        this.config.wingStyle,
        this.isLowPowerMode,
        this.sharedCharAssets,
        shadowTex,
        playerRingTex,
        this.trackGeo,
        this.trackMat,
        this.trackTex,
        jerseyNumber,
        slot.role === 'gk',
      );
      rig.root.position.set(slot.x, 0, slot.z);
      this.scene.add(rig.root);

      const customDef: CharacterDef = {
        ...def,
        name: getCharacterDisplayName(def.id, this.config.customCharacterNames),
      };

      this.players.push({
        id: `p_${idx}`,
        def: customDef,
        team: 'player',
        role: slot.role,
        homeX: slot.x,
        homeZ: slot.z,
        x: slot.x,
        y: 0,
        z: slot.z,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: Math.PI / 2,
        prevYaw: Math.PI / 2,
        turnRoll: 0,
        animPhase: idx * 0.8,
        kickTimer: 0,
        castTimer: 0,
        stunTimer: 0,
        dashTimer: 0,
        dashCooldown: 0,
        slideTimer: 0,
        slideCooldown: 0,
        slideDirX: 1,
        slideDirZ: 0,
        boostTimer: 0,
        slowTimer: 0,
        flightFuel: 100,
        isFlying: false,
        flutterSoundTimer: 0,
        jumpCooldown: 0,
        superShotTimer: 0,
        distractTimer: 0,
        distractImmuneTimer: 0,
        diveTimer: 0,
        diveCooldown: 0,
        diveDirZ: 1,
        gkHoldTimer: 0,
        gkRushCooldown: 0,
        gkAction: 'none',
        gkActionTimer: 0,
        gkActionMaxTime: 0.45,
        gkActionDirX: 1,
        gkActionDirZ: 0,
        rig,
      });
    });

    // Build AI squad of matching size 3 or 6
    const aiSlots = this.getFormationSlots(teamSize, 'ai');
    const aiChars = oppRoster.slice(0, teamSize);

    aiChars.forEach((def, idx) => {
      const slot = aiSlots[idx];
      const jerseyNumber = slot.role === 'gk' ? 1 : (squadNumbers[idx] ?? idx + 1);
      const rig = buildHyperRealisticCharacter(
        def,
        aiKitPrimary,
        aiKitSecondary,
        this.tournamentMatch?.opponent.wingStyle ??
          (def.faction === 'witches' ? 'shadow' : 'iridescent'),
        this.isLowPowerMode,
        this.sharedCharAssets,
        shadowTex,
        aiRingTex,
        this.trackGeo,
        this.trackMat,
        this.trackTex,
        jerseyNumber,
        slot.role === 'gk',
      );
      rig.root.position.set(slot.x, 0, slot.z);
      this.scene.add(rig.root);

      const customAiDef: CharacterDef = {
        ...def,
        name: getCharacterDisplayName(def.id, this.config.customCharacterNames),
      };

      this.players.push({
        id: `ai_${idx}`,
        def: customAiDef,
        team: 'ai',
        role: slot.role,
        homeX: slot.x,
        homeZ: slot.z,
        x: slot.x,
        y: 0,
        z: slot.z,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: -Math.PI / 2,
        prevYaw: -Math.PI / 2,
        turnRoll: 0,
        animPhase: idx * 0.9,
        kickTimer: 0,
        castTimer: 0,
        stunTimer: 0,
        dashTimer: 0,
        dashCooldown: 0,
        slideTimer: 0,
        slideCooldown: 0,
        slideDirX: -1,
        slideDirZ: 0,
        boostTimer: 0,
        slowTimer: 0,
        flightFuel: 100,
        isFlying: false,
        flutterSoundTimer: 0,
        jumpCooldown: 0,
        superShotTimer: 0,
        distractTimer: 0,
        distractImmuneTimer: 0,
        diveTimer: 0,
        diveCooldown: 0,
        diveDirZ: 1,
        gkHoldTimer: 0,
        gkRushCooldown: 0,
        gkAction: 'none',
        gkActionTimer: 0,
        gkActionMaxTime: 0.45,
        gkActionDirX: -1,
        gkActionDirZ: 0,
        rig,
      });
    });
  }

  public setInput(next: Partial<EngineInputState>): void {
    Object.assign(this.input, next);
  }

  public triggerPass(): void {
    this.input.passTrigger = true;
  }

  public triggerShoot(): void {
    this.input.shootTrigger = true;
  }

  public setShootHeld(held: boolean): void {
    const active = this.players[this.activePlayerIndex];
    if (held) {
      if (this.ballOwner === active) {
        if (!this.input.shootHeld) {
          this.shootChargeTime = 0;
        }
        this.input.shootHeld = true;
      } else {
        this.input.shootHeld = false;
        this.input.slideTrigger = true;
      }
    } else {
      if (this.input.shootHeld) {
        this.input.shootHeld = false;
        this.input.shootTrigger = true;
      }
    }
  }

  public triggerDash(): void {
    this.input.dashTrigger = true;
  }

  public triggerSlide(): void {
    this.input.slideTrigger = true;
  }

  public triggerMagic(): void {
    this.input.magicTrigger = true;
  }

  public setFlyHeld(held: boolean): void {
    if (
      held &&
      !this.input.flyHeld &&
      !this.isPaused &&
      !this.matchEnded &&
      !this.goalPauseTimer &&
      !this.isReplay
    ) {
      this.switchToNearestIfFar();
    }
    const active = this.players[this.activePlayerIndex];
    if (held && !this.input.flyHeld && active) {
      if (
        !this.isPaused &&
        !this.matchEnded &&
        !this.goalPauseTimer &&
        !this.isReplay &&
        active.y <= 0.08 &&
        active.stunTimer <= 0 &&
        active.slideTimer <= 0 &&
        active.flightFuel >= 10
      ) {
        // Universal jump + wing takeoff for all characters (fairies and witches)
        active.vy = 8.95;
        active.y = 0.09;
        active.flightFuel = Math.max(0, active.flightFuel - 8);
        active.isFlying = true;
        active.flutterSoundTimer = 0.26;
        soundEngine.playJump();
        this.spawnParticles(active.x, 0.45, active.z, active.def.wingColor, 12, 4.4, 0.9);
      }
    }
    this.input.flyHeld = held;
  }

  public skipReplay(): void {
    if (!this.isReplay) return;
    this.finishReplay();
  }

  public getIsReplay(): boolean {
    return this.isReplay;
  }

  public getPaused(): boolean {
    return this.isPaused;
  }

  public setPaused(paused: boolean): void {
    if (this.isPaused === paused) return;
    this.isPaused = paused;
    soundEngine.setStadiumPaused(this.isPaused);
    this.emitHud();
  }

  public togglePause(): void {
    this.setPaused(!this.isPaused);
  }

  private resetPositions(): void {
    this.ballPos = { x: 0, y: BALL_RADIUS, z: 0 };
    this.ballVel = { x: 0, y: 0, z: 0 };
    this.ballOwner = null;
    this.ballLastActor = null;
    this.ballMagnetTarget = null;
    this.ballMagnetTimer = 0;
    this.ballMagicShotTimer = 0;
    this.ballPickupLock = 0.4;
    this.input.shootHeld = false;
    this.input.flyHeld = false;
    this.shootChargeTime = 0;

    for (const p of this.players) {
      p.x = p.homeX;
      p.z = p.homeZ;
      p.y = 0;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.stunTimer = 0;
      p.slideTimer = 0;
      p.slideCooldown = 0;
      p.slowTimer = 0;
      p.boostTimer = 0;
      p.flightFuel = 100;
      p.isFlying = false;
      p.jumpCooldown = 0;
      p.superShotTimer = 0;
      p.distractTimer = 0;
      p.distractImmuneTimer = 0;
      p.diveTimer = 0;
      p.diveCooldown = 0;
      p.diveDirZ = 1;
      p.gkHoldTimer = 0;
      p.gkRushCooldown = 0;
      p.gkAction = 'none';
      p.gkActionTimer = 0;
      p.yaw = p.team === 'player' ? Math.PI / 2 : -Math.PI / 2;
      p.prevYaw = p.yaw;
      p.turnRoll = 0;
    }
    this.activePlayerIndex = 0;
    this.autoSwitchCooldown = 0.8;
    this.lastPassTimer = 0;
    this.goalFxTimer = 0;
    this.goalFxGroup.visible = false;
    this.goalFlashLight.intensity = 0;
    this.dismissHazard(false);
    this.hazardSpawnTimer = 10.5;
  }

  private updateCameraTransform(dt: number): void {
    if (this.isReplay) {
      this.updateReplayCamera(dt);
      return;
    }

    if (Math.abs(this.camera.fov - 34) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 34, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    const aspect = this.camera.aspect || 1.6;
    // Horizontal scrolling camera smoothly follows ball across the 60-unit pitch
    const targetX = THREE.MathUtils.clamp(this.ballPos.x * 0.72, -19.5, 19.5);
    const targetZ = THREE.MathUtils.clamp(this.ballPos.z * 0.45, -6.5, 6.5);

    this.camTargetX = THREE.MathUtils.damp(this.camTargetX, targetX, 4.2, dt);
    this.camTargetZ = THREE.MathUtils.damp(this.camTargetZ, targetZ, 4.2, dt);

    const zoomFactor = aspect < 1.0 ? 1.48 : aspect < 1.35 ? 1.2 : 1.0;
    const goalZoom = this.goalPauseTimer > 0 ? 0.88 : 1.0;
    this.camera.position.set(
      this.camTargetX,
      23.5 * zoomFactor * goalZoom,
      this.camTargetZ + 25.5 * zoomFactor * goalZoom,
    );
    this.camera.lookAt(this.camTargetX, this.goalPauseTimer > 0 ? 1.1 : 0, this.camTargetZ);
  }

  private stepSimulation(dt: number): void {
    if (this.isPaused || this.matchEnded) return;

    if (this.isReplay) {
      this.stepReplay(dt);
      return;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) {
        this.bannerText = null;
      }
    }

    if (this.lastPassTimer > 0) {
      this.lastPassTimer = Math.max(0, this.lastPassTimer - dt);
    }

    if (this.goalPauseTimer > 0) {
      this.goalPauseTimer = Math.max(0, this.goalPauseTimer - dt);

      // Let the ball realistically settle inside the net during live celebration
      this.ballVel.y -= 20 * this.stadium.gravityScale * dt;
      this.ballPos.x += this.ballVel.x * dt;
      this.ballPos.y += this.ballVel.y * dt;
      this.ballPos.z += this.ballVel.z * dt;
      const goalSign = this.lastGoalTeam === 'player' ? 1 : -1;
      const maxNetX = PITCH_HALF_W + GOAL_DEPTH - BALL_RADIUS - 0.1;
      const minNetX = PITCH_HALF_W + BALL_RADIUS * 0.35;
      if (goalSign > 0) {
        this.ballPos.x = THREE.MathUtils.clamp(this.ballPos.x, minNetX, maxNetX);
      } else {
        this.ballPos.x = THREE.MathUtils.clamp(this.ballPos.x, -maxNetX, -minNetX);
      }
      this.ballPos.z = THREE.MathUtils.clamp(
        this.ballPos.z,
        -GOAL_HALF_W + BALL_RADIUS,
        GOAL_HALF_W - BALL_RADIUS,
      );
      if (this.ballPos.y < BALL_RADIUS) {
        this.ballPos.y = BALL_RADIUS;
        this.ballVel.y = Math.abs(this.ballVel.y) * 0.35;
        this.ballVel.x *= 0.85;
        this.ballVel.z *= 0.85;
      }
      this.ballVel.x *= Math.exp(-2.8 * dt);
      this.ballVel.z *= Math.exp(-2.8 * dt);
      this.ballGroup.position.set(this.ballPos.x, this.ballPos.y, this.ballPos.z);
      this.ballShadow.position.set(this.ballPos.x, 0.025, this.ballPos.z);

      this.updateParticles(dt);
      this.updateConfetti(dt);
      this.updateGoalCelebrationFX(dt);

      if (this.goalPostRecordTimer > 0) {
        this.goalPostRecordTimer = Math.max(0, this.goalPostRecordTimer - dt);
        this.recordReplayFrame();
      }

      if (this.goalPauseTimer === 0) {
        if (this.replayCount >= 22) {
          this.startGoalReplay();
        } else {
          this.afterGoalSequenceComplete();
        }
      }
      return;
    }

    if (!this.isGoldenGoal) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        if (
          this.tournamentMatch?.isKnockout &&
          this.stats.playerScore === this.stats.aiScore
        ) {
          // Knockout tournament tie -> thrilling Golden Goal sudden death!
          this.isGoldenGoal = true;
          this.bannerText = 'GOLDEN GOAL! Chi segna ora vince!';
          this.bannerTone = 'magic';
          this.bannerTimer = 3.2;
          soundEngine.playWhistle();
          this.emitHud();
        } else {
          this.matchEnded = true;
          soundEngine.playWhistle();
          this.emitHud();
          this.onMatchEnd({ ...this.stats });
          return;
        }
      }
    }

    const aiScale = this.getTournamentAiScale();
    this.playerMagicCharge = Math.min(100, this.playerMagicCharge + dt * 7.0);
    this.aiMagicCharge = Math.min(100, this.aiMagicCharge + dt * 4.8 * aiScale.magicChargeMult);

    if (this.ballPickupLock > 0) {
      this.ballPickupLock = Math.max(0, this.ballPickupLock - dt);
      if (this.ballPickupLock === 0) {
        this.ballLastActor = null;
      }
    }
    if (this.ballMagicShotTimer > 0) {
      this.ballMagicShotTimer = Math.max(0, this.ballMagicShotTimer - dt);
    }
    if (this.autoSwitchCooldown > 0) {
      this.autoSwitchCooldown = Math.max(0, this.autoSwitchCooldown - dt);
    }

    const doPass = this.input.passTrigger;
    const doShoot = this.input.shootTrigger;
    const doDash = this.input.dashTrigger;
    const doSlide = this.input.slideTrigger;
    const doMagic = this.input.magicTrigger;
    this.input.passTrigger = false;
    this.input.shootTrigger = false;
    this.input.dashTrigger = false;
    this.input.slideTrigger = false;
    this.input.magicTrigger = false;

    if (doShoot || doDash || doSlide || doMagic) {
      this.switchToNearestIfFar();
    }

    const activePlayer = this.players[this.activePlayerIndex];

    if (activePlayer && activePlayer.stunTimer <= 0) {
      if (doDash && activePlayer.dashCooldown <= 0 && activePlayer.slideTimer <= 0) {
        activePlayer.dashTimer = 0.34;
        activePlayer.dashCooldown = 1.45;
        soundEngine.playDash();
        this.spawnParticles(
          activePlayer.x,
          0.6,
          activePlayer.z,
          activePlayer.def.accentColor,
          8,
          3.8,
          0.8,
        );
      }

      if (doMagic && this.playerMagicCharge >= 100) {
        this.castMagicPower(activePlayer);
        this.playerMagicCharge = 0;
      }

      if (this.ballOwner === activePlayer) {
        if (this.input.shootHeld && !doShoot) {
          this.shootChargeTime = Math.min(0.85, this.shootChargeTime + dt);
        }
        if (doShoot) {
          const powerFactor = 0.92 + Math.min(1, this.shootChargeTime / 0.85) * 0.42;
          this.input.shootHeld = false;
          this.shootChargeTime = 0;
          this.shootBall(activePlayer, powerFactor, false);
        } else if (doPass) {
          this.input.shootHeld = false;
          this.shootChargeTime = 0;
          this.passBall(activePlayer);
        }
      } else {
        this.input.shootHeld = false;
        this.shootChargeTime = 0;
        if (doSlide || doShoot) {
          this.startSlideTackle(activePlayer, true);
        } else if (doPass) {
          this.switchToNearestPlayer();
        }
      }
    }

    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      p.kickTimer = Math.max(0, p.kickTimer - dt);
      p.castTimer = Math.max(0, p.castTimer - dt);
      p.stunTimer = Math.max(0, p.stunTimer - dt);
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      p.slideTimer = Math.max(0, p.slideTimer - dt);
      p.slideCooldown = Math.max(0, p.slideCooldown - dt);
      p.boostTimer = Math.max(0, p.boostTimer - dt);
      p.slowTimer = Math.max(0, p.slowTimer - dt);
      p.jumpCooldown = Math.max(0, p.jumpCooldown - dt);
      p.superShotTimer = Math.max(0, p.superShotTimer - dt);
      p.distractTimer = Math.max(0, p.distractTimer - dt);
      p.distractImmuneTimer = Math.max(0, p.distractImmuneTimer - dt);
      p.diveTimer = Math.max(0, p.diveTimer - dt);
      p.diveCooldown = Math.max(0, p.diveCooldown - dt);
      p.gkHoldTimer = Math.max(0, p.gkHoldTimer - dt);
      p.gkRushCooldown = Math.max(0, p.gkRushCooldown - dt);
      if (p.gkActionTimer > 0) {
        p.gkActionTimer = Math.max(0, p.gkActionTimer - dt);
        if (p.gkActionTimer === 0) {
          p.gkAction = 'none';
        }
      }

      if (p.stunTimer > 0) {
        p.vx *= 0.86;
        p.vz *= 0.86;
      } else if (p.role === 'gk' && p.gkAction === 'smother' && p.gkActionTimer > 0) {
        // Active goalkeeper low forward 1v1 smothering dive at attacker's feet
        const smotherSpeed = (p.gkActionTimer / Math.max(0.1, p.gkActionMaxTime)) * 10.8 + 2.4;
        p.vx = p.gkActionDirX * smotherSpeed;
        p.vz = p.gkActionDirZ * smotherSpeed;
        p.yaw = Math.atan2(p.gkActionDirX, p.gkActionDirZ);
        if (Math.random() < 0.65) {
          this.spawnParticles(p.x, 0.22, p.z, '#bae6fd', 1, 2.6, 0.72);
        }
        this.checkGoalkeeperSmotherSteal(p);
      } else if (p.diveTimer > 0 && p.role === 'gk') {
        // Active goalkeeper horizontal/diagonal diving lunge
        const diveDecay = Math.exp(-2.4 * dt);
        p.vx *= diveDecay;
        p.vz *= Math.exp(-1.45 * dt);
        const frontDir = p.team === 'player' ? 1 : -1;
        p.yaw = frontDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (Math.random() < 0.55) {
          this.spawnParticles(p.x, p.y + 0.55, p.z, p.def.wingColor, 1, 2.2, 0.72);
        }
        this.checkGoalkeeperAerialClash(p);
      } else if (p.role === 'gk' && p.gkAction === 'punch' && p.gkActionTimer > 0) {
        // Active goalkeeper aerial box intercept / fist punch against airborne attacker or cross
        this.controlAiPlayer(p, dt);
        this.checkGoalkeeperAerialClash(p);
      } else if (p.slideTimer > 0) {
        const slideSpeed = (p.slideTimer / 0.44) * 11.4 + 2.2;
        p.vx = p.slideDirX * slideSpeed;
        p.vz = p.slideDirZ * slideSpeed;
        if (Math.random() < 0.65) {
          this.spawnParticles(p.x, 0.14, p.z, '#bbf7d0', 1, 2.2, 0.72);
        }
        this.checkSlideSteal(p, i);
      } else if (p.team === 'player' && i === this.activePlayerIndex) {
        this.controlHumanPlayer(p, dt);
      } else {
        this.controlAiPlayer(p, dt);
      }

      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.x = THREE.MathUtils.clamp(p.x, -PITCH_HALF_W + 0.7, PITCH_HALF_W - 0.7);
      p.z = THREE.MathUtils.clamp(p.z, -PITCH_HALF_D + 0.7, PITCH_HALF_D - 0.7);

      // Jump & Fairy Wing Flight vertical physics (enabled for both teams & factions)
      const isHumanControlled = p.team === 'player' && i === this.activePlayerIndex;
      const distToBall = Math.hypot(this.ballPos.x - p.x, this.ballPos.z - p.z);
      const aiJumpDiffFactor =
        p.team === 'player'
          ? 0.92
          : (this.config.difficulty === 'leggenda'
              ? 1.25
              : this.config.difficulty === 'incantatore'
              ? 0.95
              : 0.65) * aiScale.jumpMult;

      const aiSeesHighBall =
        !this.ballOwner &&
        this.ballPos.y > (p.role === 'gk' ? 1.22 : 1.05) &&
        distToBall < (p.role === 'gk' ? 3.8 : 4.6);

      const aiDodgesSlide =
        this.ballOwner === p &&
        p.role !== 'gk' &&
        this.players.some(
          (other) =>
            other.team !== p.team &&
            other.slideTimer > 0 &&
            Math.hypot(other.x - p.x, other.z - p.z) < 3.4,
        );

      const ownGoalXForGk = p.team === 'player' ? -PITCH_HALF_W : PITCH_HALF_W;
      const gkFrontDir = p.team === 'player' ? 1 : -1;
      const ballDistToOwnLine = (this.ballPos.x - ownGoalXForGk) * gkFrontDir;

      const gkChallengesAirCarrier =
        p.role === 'gk' &&
        this.ballOwner !== null &&
        this.ballOwner.team !== p.team &&
        this.ballOwner.y > 0.42 &&
        ballDistToOwnLine > 0.3 &&
        ballDistToOwnLine < 7.2 &&
        Math.abs(this.ballPos.z) < 5.4 &&
        Math.hypot(this.ballOwner.x - p.x, this.ballOwner.z - p.z) < 4.4;

      const aiChallengesAirCarrier =
        (p.role !== 'gk' &&
          this.ballOwner !== null &&
          this.ballOwner.team !== p.team &&
          this.ballOwner.y > 0.55 &&
          Math.hypot(this.ballOwner.x - p.x, this.ballOwner.z - p.z) < 3.8) ||
        gkChallengesAirCarrier;

      const aiAthleticHop =
        p.team === 'ai' &&
        p.role !== 'gk' &&
        this.ballOwner === p &&
        Math.random() < dt * 0.45 * aiJumpDiffFactor &&
        this.players.some(
          (other) =>
            other.team !== p.team &&
            Math.hypot(other.x - p.x, other.z - p.z) < 2.8,
        );

      const aiWantsAerial =
        !isHumanControlled &&
        p.stunTimer <= 0 &&
        p.slideTimer <= 0 &&
        (aiSeesHighBall || aiDodgesSlide || aiChallengesAirCarrier || aiAthleticHop);

      // Universal Jump & Wing Flight vertical physics (both fairies and witches can jump AND fly!)
      const wantsFly =
        p.stunTimer <= 0 &&
        p.slideTimer <= 0 &&
        (isHumanControlled ? this.input.flyHeld : aiWantsAerial && p.flightFuel > 20);

      if (wantsFly && p.flightFuel > 0) {
        if (p.y <= 0.05 && p.vy <= 0 && p.flightFuel >= 10) {
          if (p.role === 'gk' && gkChallengesAirCarrier && this.ballOwner) {
            p.vy = THREE.MathUtils.clamp(7.4 + this.ballOwner.y * 1.45, 7.8, 10.6);
            p.gkAction = 'punch';
            p.gkActionTimer = 0.52;
            p.gkActionMaxTime = 0.52;
          } else {
            p.vy = p.role === 'gk' ? 8.85 : 8.95;
          }
          p.y = 0.07;
          p.flightFuel = Math.max(0, p.flightFuel - 8);
          p.isFlying = true;
          p.flutterSoundTimer = 0.26;
          if (isHumanControlled || distToBall < 9) soundEngine.playJump();
          this.spawnParticles(p.x, 0.45, p.z, p.def.wingColor, 10, 4.2, 0.85);
        } else if (p.y > 0.05 && (p.role !== 'gk' || gkChallengesAirCarrier)) {
          p.isFlying = true;
          p.flightFuel = Math.max(0, p.flightFuel - dt * (p.role === 'gk' ? 38 : 26));
          const targetHoverY =
            p.role === 'gk' && this.ballOwner
              ? THREE.MathUtils.clamp(this.ballOwner.y + 0.15, 1.15, 2.8)
              : 2.6;
          const targetVy =
            p.y < targetHoverY
              ? THREE.MathUtils.clamp((targetHoverY - p.y) * 4.2, 0.75, 6.8)
              : -0.35;
          p.vy = THREE.MathUtils.damp(p.vy, targetVy, 6.8, dt);
          p.flutterSoundTimer -= dt;
          if (p.flutterSoundTimer <= 0) {
            p.flutterSoundTimer = 0.28;
            if (isHumanControlled) soundEngine.playWingFlutter();
          }
          if (Math.random() < 0.48) {
            this.spawnParticles(p.x, p.y + 0.75, p.z, p.def.wingColor, 1, 1.8, 0.65);
          }
        }
      } else {
        p.isFlying = false;
      }

      if (p.role === 'gk' && p.stunTimer <= 0 && this.ballOwner && this.ballOwner.team !== p.team && this.ballOwner.y > 0.35) {
        this.checkGoalkeeperAerialClash(p);
      }

      if (p.y > 0 || p.vy !== 0) {
        if (!p.isFlying) {
          p.vy -= 19.5 * this.stadium.gravityScale * dt;
        }
        p.y += p.vy * dt;
        if (p.y <= 0) {
          if (p.vy < -3.4 && isHumanControlled) {
            soundEngine.playBounce(0.32);
          }
          p.y = 0;
          p.vy = 0;
          p.isFlying = false;
        } else if (p.y > 3.35) {
          p.y = 3.35;
          if (p.vy > 0) p.vy = 0;
        }
      }

      if (p.y <= 0.02) {
        p.flightFuel = Math.min(100, p.flightFuel + dt * 36);
      }

      const isAiming = p.team === 'player' && i === this.activePlayerIndex && this.input.shootHeld && this.ballOwner === p;
      const spd = Math.hypot(p.vx, p.vz);
      if (isAiming) {
        this.computeAimedShotVelocity(p, 1.0, false, this.shotVelScratch);
        const aimYaw = Math.atan2(this.shotVelScratch.x, this.shotVelScratch.z);
        let diff = aimYaw - p.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.yaw += diff * Math.min(1, dt * 14);
      } else if (spd > 0.35 && p.slideTimer <= 0) {
        const targetYaw = Math.atan2(p.vx, p.vz);
        let diff = targetYaw - p.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.yaw += diff * Math.min(1, dt * 11);
      }
    }

    this.resolvePlayerCollisions();
    this.updateFieldHazard(dt);
    this.updateBall(dt);
    this.updateFieldBonuses(dt);
    this.updateParticles(dt);
    this.updateConfetti(dt);
    this.updateGoalCelebrationFX(dt);
  }

  private startSlideTackle(p: PlayerEntity, isHuman: boolean): void {
    if (
      p.slideTimer > 0 ||
      p.slideCooldown > 0 ||
      p.stunTimer > 0 ||
      p.y > 0.35 ||
      this.ballOwner === p
    ) {
      return;
    }

    let dirX = Math.sin(p.yaw);
    let dirZ = Math.cos(p.yaw);

    if (isHuman && Math.hypot(this.input.moveX, this.input.moveY) > 0.12) {
      const m = Math.hypot(this.input.moveX, this.input.moveY);
      dirX = this.input.moveX / m;
      dirZ = this.input.moveY / m;
    } else {
      const bx = this.ballPos.x - p.x;
      const bz = this.ballPos.z - p.z;
      const bd = Math.hypot(bx, bz);
      if (bd > 0.15 && bd < 6.0) {
        dirX = bx / bd;
        dirZ = bz / bd;
      }
    }

    p.slideDirX = dirX;
    p.slideDirZ = dirZ;
    p.yaw = Math.atan2(dirX, dirZ);
    p.slideTimer = 0.44;
    p.slideCooldown = 1.2;
    p.dashTimer = 0;

    soundEngine.playSlideTackle();
    this.spawnParticles(p.x, 0.25, p.z, p.def.accentColor, 8, 4.0, 0.85);
  }

  private checkSlideSteal(tackler: PlayerEntity, tacklerIndex: number): void {
    if (this.ballPickupLock > 0 || tackler.stunTimer > 0) return;

    // Allow slide-tackling the ball-snatcher monster to banish it and win the ball!
    if (
      this.hazard.active &&
      this.hazard.type === 'ball_snatcher_monster'
    ) {
      const distImp = Math.hypot(tackler.x - this.hazard.x, tackler.z - this.hazard.z);
      if (distImp < 2.15) {
        const hadBall = this.hazard.carryingBall;
        this.dismissHazard(true);
        if (hadBall) {
          this.ballOwner = tackler;
          this.ballPickupLock = 0.35;
          if (tackler.team === 'player' && tackler.role !== 'gk') {
            this.activePlayerIndex = tacklerIndex;
            this.stats.steals++;
            this.playerMagicCharge = Math.min(100, this.playerMagicCharge + 15);
            this.bannerText = 'FOLLETTO SCONFITTO! PALLA RECUPERATA!';
            this.bannerTone = 'magic';
            this.bannerTimer = 1.4;
          }
        }
        soundEngine.playSteal();
        return;
      }
    }

    const owner = this.ballOwner;
    if (owner && owner.team !== tackler.team && owner.y < 0.85) {
      const distOwner = Math.hypot(tackler.x - owner.x, tackler.z - owner.z);
      const distBall = Math.hypot(tackler.x - this.ballPos.x, tackler.z - this.ballPos.z);
      if (distOwner < 2.05 || distBall < 1.85) {
        owner.stunTimer = 0.85;
        owner.vx = tackler.slideDirX * 3.5;
        owner.vz = tackler.slideDirZ * 3.5;
        this.ballOwner = tackler;
        this.ballPickupLock = 0.36;
        if (tackler.team === 'player') {
          this.activePlayerIndex = tacklerIndex;
          this.stats.steals++;
          this.playerMagicCharge = Math.min(100, this.playerMagicCharge + 10);
          this.bannerText = 'SCIVOLATA! PALLA RUBATA!';
          this.bannerTone = 'info';
          this.bannerTimer = 1.1;
        }
        soundEngine.playSteal();
        this.spawnParticles(
          this.ballPos.x,
          0.55,
          this.ballPos.z,
          tackler.def.accentColor,
          14,
          5.2,
          1.0,
        );
      }
    } else if (!owner && this.ballPos.y < 1.65) {
      const distBall = Math.hypot(tackler.x - this.ballPos.x, tackler.z - this.ballPos.z);
      if (distBall < 1.75) {
        this.ballOwner = tackler;
        this.ballPickupLock = 0.28;
        if (tackler.team === 'player' && tackler.role !== 'gk') {
          this.activePlayerIndex = tacklerIndex;
        }
        soundEngine.playSteal();
      }
    }
  }

  private controlHumanPlayer(p: PlayerEntity, dt: number): void {
    const baseSpeed = 6.0 + p.def.stats.speed * 0.28;
    const isAiming = this.input.shootHeld && this.ballOwner === p;
    const mult =
      (p.dashTimer > 0 ? 1.55 : 1.0) *
      (p.boostTimer > 0 ? 1.28 : 1.0) *
      (p.y > 0.25 ? (p.isFlying ? 1.24 : 1.08) : 1.0) *
      (p.slowTimer > 0 ? 0.58 : 1.0) *
      (p.distractTimer > 0 ? 0.72 : 1.0) *
      (isAiming ? 0.55 : 1.0);

    const mx = this.input.moveX;
    const mz = this.input.moveY;
    const mag = Math.hypot(mx, mz);
    let targetVx = 0;
    let targetVz = 0;
    if (mag > 0.08) {
      let nx = mx / Math.max(1, mag);
      let nz = mz / Math.max(1, mag);
      if (p.distractTimer > 0) {
        // Playful hypnotic sway while distracted
        const swayAngle = Math.sin(p.distractTimer * 7.5) * 0.65;
        const c = Math.cos(swayAngle);
        const s = Math.sin(swayAngle);
        const rx = nx * c - nz * s;
        const rz = nx * s + nz * c;
        nx = rx;
        nz = rz;
      }
      targetVx = nx * baseSpeed * mult;
      targetVz = nz * baseSpeed * mult;
    } else if (p.distractTimer > 0) {
      targetVx = Math.cos(p.distractTimer * 6.5) * 2.4;
      targetVz = Math.sin(p.distractTimer * 6.5) * 2.4;
    }

    p.vx = THREE.MathUtils.damp(p.vx, targetVx, 11, dt);
    p.vz = THREE.MathUtils.damp(p.vz, targetVz, 11, dt);
  }

  private getTournamentAiScale(): {
    speedMult: number;
    shotRateMult: number;
    slideRateMult: number;
    magicRateMult: number;
    gkReflexMult: number;
    jumpMult: number;
    shotPowerMult: number;
    magicChargeMult: number;
    cornerAimPrecision: number;
    roundLevel: number;
  } {
    if (!this.tournamentMatch) {
      return {
        speedMult: 1,
        shotRateMult: 1,
        slideRateMult: 1,
        magicRateMult: 1,
        gkReflexMult: 1,
        jumpMult: 1,
        shotPowerMult: 1,
        magicChargeMult: 1,
        cornerAimPrecision: this.config.difficulty === 'leggenda' ? 0.55 : 0.2,
        roundLevel: 0,
      };
    }

    const r = this.tournamentMatch.round;
    const ratingDelta = (this.tournamentMatch.opponent.rating - 86) * 0.004;
    const roundProfiles = [
      // Round 0: Ottavi di Finale — welcoming opening challenge
      {
        speedMult: 0.94,
        shotRateMult: 0.9,
        slideRateMult: 0.78,
        magicRateMult: 0.85,
        gkReflexMult: 0.96,
        jumpMult: 0.9,
        shotPowerMult: 0.96,
        magicChargeMult: 0.92,
        cornerAimPrecision: 0.22,
      },
      // Round 1: Quarti di Finale — sharper pressing & quicker tackles
      {
        speedMult: 1.03,
        shotRateMult: 1.14,
        slideRateMult: 1.12,
        magicRateMult: 1.12,
        gkReflexMult: 1.06,
        jumpMult: 1.08,
        shotPowerMult: 1.03,
        magicChargeMult: 1.08,
        cornerAimPrecision: 0.44,
      },
      // Round 2: Semifinali — elite reactions, corner shooting & active spells
      {
        speedMult: 1.11,
        shotRateMult: 1.34,
        slideRateMult: 1.38,
        magicRateMult: 1.34,
        gkReflexMult: 1.16,
        jumpMult: 1.24,
        shotPowerMult: 1.09,
        magicChargeMult: 1.22,
        cornerAimPrecision: 0.68,
      },
      // Round 3: Finale — championship boss intensity
      {
        speedMult: 1.19,
        shotRateMult: 1.56,
        slideRateMult: 1.65,
        magicRateMult: 1.58,
        gkReflexMult: 1.26,
        jumpMult: 1.4,
        shotPowerMult: 1.15,
        magicChargeMult: 1.36,
        cornerAimPrecision: 0.88,
      },
    ];
    const p = roundProfiles[r] ?? roundProfiles[0];
    return {
      speedMult: p.speedMult + ratingDelta,
      shotRateMult: p.shotRateMult + ratingDelta * 1.5,
      slideRateMult: p.slideRateMult + ratingDelta * 1.5,
      magicRateMult: p.magicRateMult + ratingDelta * 1.4,
      gkReflexMult: p.gkReflexMult + ratingDelta * 1.2,
      jumpMult: p.jumpMult + ratingDelta,
      shotPowerMult: p.shotPowerMult + ratingDelta * 0.6,
      magicChargeMult: p.magicChargeMult + ratingDelta,
      cornerAimPrecision: Math.min(0.95, p.cornerAimPrecision + Math.max(0, ratingDelta * 2)),
      roundLevel: r + 1,
    };
  }

  private checkGoalkeeperSmotherSteal(gk: PlayerEntity): void {
    if (this.ballPickupLock > 0 || gk.stunTimer > 0) return;

    const owner = this.ballOwner;
    if (owner && owner.team !== gk.team && owner.y < 1.15) {
      const distOwner = Math.hypot(gk.x - owner.x, gk.z - owner.z);
      const distBall = Math.hypot(gk.x - this.ballPos.x, gk.z - this.ballPos.z);
      if (distOwner < 2.25 || distBall < 2.05) {
        owner.stunTimer = 0.72;
        owner.vx = gk.gkActionDirX * 3.2;
        owner.vz = gk.gkActionDirZ * 3.2;
        this.ballOwner = gk;
        this.ballLastActor = gk;
        this.ballMagicShotTimer = 0;
        this.ballPickupLock = 0.34;
        gk.gkHoldTimer = 0.44;
        gk.gkAction = 'none';
        gk.gkActionTimer = 0;
        soundEngine.playSave(true);
        this.spawnParticles(this.ballPos.x, 0.7, this.ballPos.z, '#fde047', 20, 5.8, 1.05);
        this.bannerText = `USCITA DECISIVA DI ${gk.def.name.toUpperCase()}!`;
        this.bannerTone = 'magic';
        this.bannerTimer = 1.25;
      }
    } else if (!owner && this.ballPos.y < 1.85) {
      const distBall = Math.hypot(gk.x - this.ballPos.x, gk.z - this.ballPos.z);
      if (distBall < 2.15) {
        this.ballOwner = gk;
        this.ballLastActor = gk;
        this.ballMagicShotTimer = 0;
        this.ballPickupLock = 0.3;
        gk.gkHoldTimer = 0.4;
        gk.gkAction = 'none';
        gk.gkActionTimer = 0;
        soundEngine.playSave(false);
        this.spawnParticles(this.ballPos.x, 0.65, this.ballPos.z, '#38bdf8', 14, 4.4, 0.9);
      }
    }
  }

  /**
   * Resolves 3D mid-air clashes when a jumping or flying attacker enters the goalkeeper's reach.
   * Uses true vertical glove reach (overhead arms + jump/wing altitude) so flying players can
   * cleanly vault over a grounded keeper if high enough, while an intercepting keeper can punch
   * or catch the ball in mid-air with realistic physical recoil.
   */
  private checkGoalkeeperAerialClash(gk: PlayerEntity): void {
    if (this.ballPickupLock > 0 || gk.stunTimer > 0) return;

    const owner = this.ballOwner;
    if (!owner || owner.team === gk.team || owner.y <= 0.32) return;

    const frontDir = gk.team === 'player' ? 1 : -1;
    const horizDist = Math.hypot(gk.x - owner.x, gk.z - owner.z);
    const ballDist = Math.hypot(gk.x - this.ballPos.x, gk.z - this.ballPos.z);
    const reachXZ = gk.gkAction === 'punch' || gk.diveTimer > 0 ? 2.15 : 1.75;
    if (horizDist > reachXZ && ballDist > reachXZ - 0.15) return;

    const ballY = owner.y + BALL_RADIUS + 0.14;
    const isAirIntercept = gk.y > 0.28 || gk.gkAction === 'punch' || gk.diveTimer > 0;
    const gkHandTopY = gk.y + (isAirIntercept ? 2.48 : 2.05);
    const gkLowY = Math.max(0, gk.y - 0.35);

    // If the flying attacker is clearly soaring above the keeper's outstretched gloves, they vault cleanly over!
    if (ballY > gkHandTopY + 0.28) return;
    if (ballY < gkLowY) return;

    const aiScale = this.getTournamentAiScale();
    const gkSkill =
      gk.team === 'player'
        ? 1.08
        : (this.config.difficulty === 'leggenda'
            ? 1.16
            : this.config.difficulty === 'incantatore'
            ? 1.04
            : 0.9) * aiScale.gkReflexMult;

    // Height & momentum duel score
    const heightDiff = owner.y - gk.y; // > 0 means attacker is higher
    const ownerSpeed = Math.hypot(owner.vx, owner.vz);
    const gkWinProb = THREE.MathUtils.clamp(
      (isAirIntercept ? 0.82 : 0.56) * gkSkill -
        Math.max(0, heightDiff - 0.45) * 0.28 -
        (owner.dashTimer > 0 ? 0.12 : 0) -
        (owner.boostTimer > 0 ? 0.1 : 0),
      0.24,
      0.94,
    );

    const sideSign =
      Math.abs(owner.z - gk.z) > 0.2
        ? Math.sign(owner.z - gk.z)
        : Math.abs(owner.z) > 0.3
        ? Math.sign(owner.z)
        : Math.random() < 0.5
        ? -1
        : 1;

    if (Math.random() < gkWinProb) {
      // Keeper wins the aerial clash!
      const canCleanCatch = ownerSpeed < 4.8 && owner.y < 1.25 && gk.y <= 0.8;

      // Realistic mid-air collision knockback on attacker (prevents clipping straight into the net)
      owner.vx = frontDir * (canCleanCatch ? 4.2 : 6.0);
      owner.vz = owner.vz * 0.3 + sideSign * 3.2;
      owner.vy = Math.max(owner.vy * 0.35, 2.3);
      owner.isFlying = false;
      owner.flightFuel = Math.max(0, owner.flightFuel - 30);
      owner.stunTimer = Math.max(owner.stunTimer, canCleanCatch ? 0.48 : 0.58);
      owner.x = THREE.MathUtils.clamp(gk.x + frontDir * 1.45, -PITCH_HALF_W + 1.2, PITCH_HALF_W - 1.2);

      if (canCleanCatch) {
        this.ballOwner = gk;
        this.ballLastActor = gk;
        this.ballMagicShotTimer = 0;
        this.ballPickupLock = 0.38;
        gk.gkHoldTimer = 0.52;
        gk.gkAction = 'none';
        gk.gkActionTimer = 0;
        soundEngine.playSave(true);
        this.spawnParticles(this.ballPos.x, ballY, this.ballPos.z, '#38bdf8', 22, 6.2, 1.05);
        this.bannerText = `PRESA IN VOLO DI ${gk.def.name.toUpperCase()}!`;
        this.bannerTone = 'magic';
        this.bannerTimer = 1.25;
      } else {
        // Explosive fist punch-out from the ball's exact continuous position (no snapping!)
        this.ballOwner = null;
        this.ballLastActor = gk;
        this.ballMagnetTarget = null;
        this.ballMagnetTimer = 0;
        this.ballMagicShotTimer = 0;
        this.ballPickupLock = 0.34;
        this.ballVel.x = frontDir * (13.8 + Math.random() * 3.4);
        this.ballVel.z = sideSign * (5.2 + Math.random() * 3.4);
        this.ballVel.y = 5.6 + Math.random() * 2.1;
        gk.gkAction = 'punch';
        gk.gkActionTimer = 0.42;
        gk.gkActionMaxTime = 0.42;
        gk.gkRushCooldown = Math.max(gk.gkRushCooldown, 4.5);
        soundEngine.playSave(true);
        this.spawnParticles(this.ballPos.x, this.ballPos.y, this.ballPos.z, '#fde047', 26, 7.0, 1.15);
        this.bannerText = `CONTRASTO AEREO DI ${gk.def.name.toUpperCase()}!`;
        this.bannerTone = 'magic';
        this.bannerTimer = 1.3;
      }
    } else {
      // Attacker narrowly powers through glancing contact in mid-air (avoid per-frame collision spam)
      this.ballLastActor = gk;
      this.ballPickupLock = 0.24;
      owner.vx = owner.vx * 0.72;
      owner.vz += sideSign * 1.6;
      gk.vx = -frontDir * 1.4;
      gk.gkAction = 'punch';
      gk.gkActionTimer = 0.32;
      gk.gkActionMaxTime = 0.32;
      soundEngine.playBounce(0.42);
      this.spawnParticles(this.ballPos.x, ballY, this.ballPos.z, '#e0f2fe', 12, 4.5, 0.85);
    }
  }

  /**
   * Passing/shooting lane clearance evaluator (0 = blocked by opponent, 1 = wide open).
   * Projects opposing players onto segment A -> B with zero heap allocations.
   */
  private evaluatePassingLane(
    ax: number,
    az: number,
    bx: number,
    bz: number,
    defendingTeam: 'player' | 'ai',
    ignoreGk = false,
  ): number {
    const abx = bx - ax;
    const abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    if (lenSq < 0.25) return 1;
    const len = Math.sqrt(lenSq);
    let clearance = 1.0;

    for (let i = 0; i < this.players.length; i++) {
      const opp = this.players[i];
      if (opp.team !== defendingTeam || opp.stunTimer > 0.2) continue;
      if (ignoreGk && opp.role === 'gk') continue;
      const apx = opp.x - ax;
      const apz = opp.z - az;
      const t = (apx * abx + apz * abz) / lenSq;
      if (t < 0.05 || t > 0.96) continue;
      const projX = ax + abx * t;
      const projZ = az + abz * t;
      const perpDist = Math.hypot(opp.x - projX, opp.z - projZ);
      // Cone widens slightly farther down the lane so defenders near target matter more
      const dangerRadius = 1.45 + t * Math.min(1.85, len * 0.08);
      if (perpDist < dangerRadius) {
        const localClear = THREE.MathUtils.clamp((perpDist - 0.55) / (dangerRadius - 0.55), 0, 1);
        if (localClear < clearance) clearance = localClear;
      }
    }

    if (this.hazard.active && this.hazard.warmupTimer <= 0.2) {
      const apx = this.hazard.x - ax;
      const apz = this.hazard.z - az;
      const t = (apx * abx + apz * abz) / lenSq;
      if (t > 0.05 && t < 0.95) {
        const perpDist = Math.hypot(this.hazard.x - (ax + abx * t), this.hazard.z - (az + abz * t));
        if (perpDist < 2.2) {
          clearance = Math.min(clearance, 0.35);
        }
      }
    }

    return clearance;
  }

  /**
   * Context Steering for AI ball carriers: evaluates 7 candidate angles balancing
   * Interest Map (toward goal & prime shooting pocket) minus Danger Map (defenders,
   * sidelines, and active field hazards). Zero-GC.
   */
  private computeDribbleSteering(
    p: PlayerEntity,
    goalX: number,
    attackDir: number,
    out: { x: number; z: number },
  ): { nearestThreat: number; openAhead: number } {
    const oppTeam: 'player' | 'ai' = p.team === 'player' ? 'ai' : 'player';
    const aimGoalZ = THREE.MathUtils.clamp(p.z * 0.42, -2.8, 2.8);
    const toGoalX = goalX - p.x;
    const toGoalZ = aimGoalZ - p.z;
    const baseAngle = Math.atan2(toGoalZ, toGoalX);

    let nearestThreat = 99;
    for (let i = 0; i < this.players.length; i++) {
      const o = this.players[i];
      if (o.team !== oppTeam || o.stunTimer > 0.2) continue;
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d < nearestThreat) nearestThreat = d;
    }

    let bestScore = -999;
    let bestDirX = attackDir;
    let bestDirZ = 0;

    // 7 candidate rays from -72 deg to +72 deg around goal direction
    for (let ray = -3; ray <= 3; ray++) {
      const ang = baseAngle + ray * 0.42; // ~24 deg step
      const dirX = Math.cos(ang);
      const dirZ = Math.sin(ang);

      // Interest: prefer progressing toward goal & cutting inside if near sidelines
      let score = 1.6 - Math.abs(ray) * 0.24;
      score += dirX * attackDir * 0.85;
      if (Math.abs(p.z) > 8.5 && dirZ * Math.sign(p.z) < 0) {
        score += 0.55; // Cut back inside from wing
      }

      // Sideline & endline boundary danger
      const probeX = p.x + dirX * 4.2;
      const probeZ = p.z + dirZ * 4.2;
      if (Math.abs(probeZ) > PITCH_HALF_D - 1.6) score -= 2.4;
      if (probeX * attackDir > PITCH_HALF_W - 1.6 || probeX * attackDir < -PITCH_HALF_W + 2.2) {
        score -= 1.8;
      }

      // Opponent danger map along this steering ray
      for (let i = 0; i < this.players.length; i++) {
        const o = this.players[i];
        if (o.team !== oppTeam || o.stunTimer > 0.25) continue;
        const ox = o.x - p.x;
        const oz = o.z - p.z;
        const dist = Math.hypot(ox, oz);
        if (dist > 7.5 || dist < 0.01) continue;
        const align = (ox / dist) * dirX + (oz / dist) * dirZ;
        if (align > 0.12) {
          const proximity = (7.5 - dist) / 7.5;
          score -= align * align * proximity * (o.role === 'gk' ? 1.8 : 3.2);
        }
      }

      // Avoid active field hazards (snatcher monster / chaos spell)
      if (this.hazard.active) {
        const hx = this.hazard.x - p.x;
        const hz = this.hazard.z - p.z;
        const hDist = Math.hypot(hx, hz);
        if (hDist < 7.0 && hDist > 0.01) {
          const hAlign = (hx / hDist) * dirX + (hz / hDist) * dirZ;
          if (hAlign > 0.1) {
            score -= hAlign * ((7.0 - hDist) / 7.0) * 3.5;
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestDirX = dirX;
        bestDirZ = dirZ;
      }
    }

    out.x = THREE.MathUtils.clamp(p.x + bestDirX * 5.2, -PITCH_HALF_W + 1.8, PITCH_HALF_W - 1.8);
    out.z = THREE.MathUtils.clamp(p.z + bestDirZ * 5.2, -PITCH_HALF_D + 1.6, PITCH_HALF_D - 1.6);
    const openAhead = THREE.MathUtils.clamp((bestScore + 1.2) / 3.4, 0, 1);
    return { nearestThreat, openAhead };
  }

  /**
   * Support Spot Calculator for off-ball attacking teammates:
   * Evaluates 5 dynamic tactical spots (wing run, opposite back-post, central pocket,
   * wide overlap, deep support) using passing-lane clearance, open space, and spacing.
   */
  private computeBestSupportSpot(
    p: PlayerEntity,
    carrier: PlayerEntity,
    attackDir: number,
    out: { x: number; z: number },
  ): void {
    const oppTeam: 'player' | 'ai' = p.team === 'player' ? 'ai' : 'player';
    const oppSideZ = carrier.z >= 0 ? -1 : 1;
    const homeSign = p.homeZ >= 0 ? 1 : -1;
    const roleAdvance = p.role === 'fwd' ? 10.5 : p.role === 'mid' ? 5.2 : -3.8;

    let bestScore = -999;
    let bestX = p.homeX;
    let bestZ = p.homeZ;

    for (let s = 0; s < 5; s++) {
      let cx = carrier.x + attackDir * roleAdvance;
      let cz = p.homeZ;

      if (s === 0) {
        // Forward diagonal run on natural channel
        cx = carrier.x + attackDir * (roleAdvance + 2.2);
        cz = p.homeZ * 0.92;
      } else if (s === 1) {
        // Opposite wing / back-post switch run
        cx = carrier.x + attackDir * (p.role === 'def' ? 1.0 : 8.5);
        cz = oppSideZ * 6.8;
      } else if (s === 2) {
        // Central attacking pocket / edge of penalty area
        cx = carrier.x + attackDir * (p.role === 'fwd' ? 9.5 : 4.2);
        cz = THREE.MathUtils.clamp(-carrier.z * 0.35, -3.4, 3.4);
      } else if (s === 3) {
        // Wide touchline overlap to stretch defense
        cx = carrier.x + attackDir * (p.role === 'def' ? 2.8 : 6.2);
        cz = homeSign * 10.2;
      } else {
        // Safe recycling / deep support pivot (defensive balance)
        cx = carrier.x - attackDir * (p.role === 'def' ? 6.5 : 3.2);
        cz = THREE.MathUtils.clamp(p.homeZ * 0.7 - carrier.z * 0.25, -8.5, 8.5);
      }

      cx = THREE.MathUtils.clamp(cx, -PITCH_HALF_W + 3.8, PITCH_HALF_W - 3.8);
      cz = THREE.MathUtils.clamp(cz, -PITCH_HALF_D + 2.0, PITCH_HALF_D - 2.0);

      // Don't stray too deep into attack if defender
      if (p.role === 'def' && cx * attackDir > 11.5) {
        cx = 11.5 * attackDir;
      }

      const distToCarrier = Math.hypot(cx - carrier.x, cz - carrier.z);
      if (distToCarrier < 3.6) continue;

      // 1. Passing lane clearance from ball carrier
      const laneClear = this.evaluatePassingLane(carrier.x, carrier.z, cx, cz, oppTeam, true);

      // 2. Open space from nearest opposing defender
      let minOppDist = 12;
      for (let i = 0; i < this.players.length; i++) {
        const o = this.players[i];
        if (o.team !== oppTeam) continue;
        const d = Math.hypot(o.x - cx, o.z - cz);
        if (d < minOppDist) minOppDist = d;
      }

      // 3. Anti-clumping spacing from other friendly teammates
      let clumpPenalty = 0;
      for (let i = 0; i < this.players.length; i++) {
        const mate = this.players[i];
        if (mate.team !== p.team || mate.id === p.id || mate.role === 'gk') continue;
        const d = Math.hypot(mate.x - cx, mate.z - cz);
        if (d < 5.2) clumpPenalty += (5.2 - d) * 0.85;
      }

      // 4. Attacking progression & shooting sightline bonus
      const forwardGain = (cx - carrier.x) * attackDir;
      const idealDistScore = -Math.abs(distToCarrier - 10.5) * 0.14;
      const travelStability = -Math.hypot(cx - p.x, cz - p.z) * 0.055; // Prevent jitter
      const roleProgressWeight = p.role === 'fwd' ? 0.22 : p.role === 'mid' ? 0.12 : -0.04;

      const score =
        laneClear * 3.6 +
        Math.min(7.5, minOppDist) * 0.65 +
        forwardGain * roleProgressWeight +
        idealDistScore +
        travelStability -
        clumpPenalty;

      if (score > bestScore) {
        bestScore = score;
        bestX = cx;
        bestZ = cz;
      }
    }

    out.x = bestX;
    out.z = bestZ;
  }

  /**
   * Evaluates all teammates for an AI passer using Passing Lane Clearance +
   * Open Space + Forward Attacking Value.
   */
  private findBestPassOption(passer: PlayerEntity): {
    target: PlayerEntity | null;
    score: number;
    laneClearance: number;
  } {
    const oppTeam: 'player' | 'ai' = passer.team === 'player' ? 'ai' : 'player';
    const attackDir = passer.team === 'player' ? 1 : -1;
    let bestTarget: PlayerEntity | null = null;
    let bestScore = -Infinity;
    let bestLane = 0;

    for (let i = 0; i < this.players.length; i++) {
      const tm = this.players[i];
      if (tm.team !== passer.team || tm.id === passer.id || tm.role === 'gk') continue;
      if (tm.stunTimer > 0.2) continue;

      const dist = Math.hypot(tm.x - passer.x, tm.z - passer.z);
      if (dist < 2.6 || dist > 26.0) continue;

      const lane = this.evaluatePassingLane(passer.x, passer.z, tm.x, tm.z, oppTeam, true);
      if (lane < 0.28) continue;

      let minOppDist = 10;
      for (let j = 0; j < this.players.length; j++) {
        const o = this.players[j];
        if (o.team !== oppTeam) continue;
        const d = Math.hypot(o.x - tm.x, o.z - tm.z);
        if (d < minOppDist) minOppDist = d;
      }

      const forwardAdv = (tm.x - passer.x) * attackDir;
      const goalDist = Math.hypot(attackDir * PITCH_HALF_W - tm.x, tm.z);
      const goalThreatBonus = goalDist < 14 ? (14 - goalDist) * 0.18 : 0;
      const idealDistPenalty = Math.abs(dist - 10.5) * 0.08;

      const score =
        lane * 4.4 +
        Math.min(6.5, minOppDist) * 0.55 +
        forwardAdv * 0.22 +
        goalThreatBonus -
        idealDistPenalty;

      if (score > bestScore) {
        bestScore = score;
        bestTarget = tm;
        bestLane = lane;
      }
    }

    return { target: bestTarget, score: bestScore, laneClearance: bestLane };
  }

  private controlAiPlayer(p: PlayerEntity, dt: number): void {
    const aiScale = this.getTournamentAiScale();
    const diffSpeed =
      p.team === 'player'
        ? 0.96
        : (this.config.difficulty === 'leggenda'
            ? 1.08
            : this.config.difficulty === 'incantatore'
            ? 0.92
            : 0.76) * aiScale.speedMult;
    const baseSpeed = (5.4 + p.def.stats.speed * 0.25) * diffSpeed;
    const mult =
      (p.dashTimer > 0 ? 1.48 : 1.0) *
      (p.boostTimer > 0 ? 1.25 : 1.0) *
      (p.y > 0.25 ? (p.isFlying ? 1.2 : 1.06) : 1.0) *
      (p.slowTimer > 0 ? 0.58 : 1.0) *
      (p.distractTimer > 0 ? 0.65 : 1.0);

    if (p.distractTimer > 0 && p.role !== 'gk') {
      const angle = p.distractTimer * 5.2 + p.homeZ;
      p.vx = THREE.MathUtils.damp(p.vx, Math.cos(angle) * baseSpeed * 0.55, 7, dt);
      p.vz = THREE.MathUtils.damp(p.vz, Math.sin(angle) * baseSpeed * 0.55, 7, dt);
      return;
    }

    let targetX = p.homeX;
    let targetZ = p.homeZ;
    const attackDir = p.team === 'player' ? 1 : -1;
    const oppTeam: 'player' | 'ai' = p.team === 'player' ? 'ai' : 'player';

    if (p.role === 'gk') {
      const ownGoalX = p.team === 'player' ? -PITCH_HALF_W : PITCH_HALF_W;
      const frontDir = p.team === 'player' ? 1 : -1;
      const gkSkill =
        p.team === 'player'
          ? 1.08
          : (this.config.difficulty === 'leggenda'
              ? 1.15
              : this.config.difficulty === 'incantatore'
              ? 1.04
              : 0.92) * aiScale.gkReflexMult;

      // Held ball: stay disciplined near goal area (max 2.6u off line) before distributing
      if (this.ballOwner === p) {
        const launchX = ownGoalX + frontDir * 2.6;
        const stepDir = Math.sign(launchX - p.x);
        p.vx = THREE.MathUtils.damp(p.vx, Math.abs(launchX - p.x) > 0.45 ? stepDir * 3.2 : 0, 9, dt);
        p.vz = THREE.MathUtils.damp(p.vz, -p.z * 0.55, 9, dt);
        p.yaw = frontDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (p.gkHoldTimer <= 0) {
          this.distributeFromGoalkeeper(p);
        }
        return;
      }

      const distBallToGoalLine = (this.ballPos.x - ownGoalX) * frontDir;
      const ballSpeed = Math.hypot(this.ballVel.x, this.ballVel.z);
      const ballTowardGoalSpeed = -this.ballVel.x * frontDir;
      const distToBall = Math.hypot(this.ballPos.x - p.x, this.ballPos.z - p.z);
      const isIncomingShot =
        !this.ballOwner &&
        ballTowardGoalSpeed > 4.6 &&
        distBallToGoalLine > 0.3 &&
        distBallToGoalLine < 27.0;

      // Check whether a friendly field defender is already covering the threat/ball
      let hasCoveringDefender = false;
      let nearestOppDistToBall = 99;
      for (let i = 0; i < this.players.length; i++) {
        const other = this.players[i];
        if (other.id === p.id || other.stunTimer > 0.25) continue;
        if (other.team === p.team) {
          const defDistToGoal = (other.x - ownGoalX) * frontDir;
          const defDistToBall = Math.hypot(other.x - this.ballPos.x, other.z - this.ballPos.z);
          if (defDistToBall < 4.6 || (defDistToGoal > 0.5 && defDistToGoal < distBallToGoalLine + 1.4 && Math.abs(other.z - this.ballPos.z) < 4.2)) {
            hasCoveringDefender = true;
          }
        } else {
          const oppDist = Math.hypot(other.x - this.ballPos.x, other.z - this.ballPos.z);
          if (oppDist < nearestOppDistToBall) nearestOppDistToBall = oppDist;
        }
      }

      // RARE EXIT 1: High cross / lob dropping directly inside the 6-yard goal box
      const isRareHighCross =
        !this.ballOwner &&
        p.gkRushCooldown <= 0 &&
        this.ballPos.y > 1.65 &&
        distBallToGoalLine > 0.8 &&
        distBallToGoalLine < 5.4 &&
        Math.abs(this.ballPos.z) < 4.6;

      // RARE EXIT 2A: Opposing attacker flying or jumping into the goal danger zone -> Aerial Box Intercept!
      const isAirborneAttackerThreat =
        this.ballOwner !== null &&
        this.ballOwner.team !== p.team &&
        this.ballOwner.y > 0.42 &&
        distBallToGoalLine > 0.5 &&
        distBallToGoalLine < 7.2 &&
        Math.abs(this.ballPos.z) < 5.2;

      // RARE EXIT 2B: True uncontested grounded 1v1 breakaway right in front of goal (no defender covering!)
      const isRareBreakaway1v1 =
        this.ballOwner !== null &&
        this.ballOwner.team !== p.team &&
        this.ballOwner.y <= 0.42 &&
        !hasCoveringDefender &&
        p.gkRushCooldown <= 0 &&
        distBallToGoalLine > 0.8 &&
        distBallToGoalLine < 6.4 &&
        Math.abs(this.ballPos.z) < 4.5;

      // RARE EXIT 3: Safe slow loose ball inside 6-yard box where GK clearly arrives first
      const isRareSafeLooseClaim =
        !this.ballOwner &&
        p.gkRushCooldown <= 0 &&
        distBallToGoalLine > 0.4 &&
        distBallToGoalLine < 5.4 &&
        Math.abs(this.ballPos.z) < 4.6 &&
        ballSpeed < 5.2 &&
        distToBall + 1.5 < nearestOppDistToBall;

      if (isIncomingShot) {
        // Predictive trajectory interception tightly protecting the goal line
        const distToKeeperX = Math.max(0.25, (this.ballPos.x - p.x) * frontDir);
        const timeToLine = THREE.MathUtils.clamp(
          distToKeeperX / Math.max(4.5, ballTowardGoalSpeed),
          0.04,
          1.25,
        );
        const gravity = 20 * this.stadium.gravityScale;
        const predZ = this.ballPos.z + this.ballVel.z * timeToLine * 0.94;
        const predY = Math.max(
          BALL_RADIUS,
          this.ballPos.y + this.ballVel.y * timeToLine - 0.5 * gravity * timeToLine * timeToLine,
        );

        const isShotOnFrame = Math.abs(predZ) < GOAL_HALF_W + 1.4;
        targetX =
          ownGoalX +
          frontDir * THREE.MathUtils.clamp(1.25 + distBallToGoalLine * 0.045, 1.25, 2.35);
        targetZ = THREE.MathUtils.clamp(
          isShotOnFrame ? predZ : this.ballPos.z * 0.62,
          -GOAL_HALF_W - 0.3,
          GOAL_HALF_W + 0.3,
        );

        // Trigger acrobatic diving lunge to reach corner & top-bin shots!
        const lateralDelta = predZ - p.z;
        const needsDive =
          isShotOnFrame &&
          timeToLine < 0.72 &&
          p.diveTimer <= 0 &&
          p.diveCooldown <= 0 &&
          (Math.abs(lateralDelta) > 0.64 || predY > 1.48);

        if (needsDive) {
          const diveDir =
            Math.abs(lateralDelta) > 0.15 ? Math.sign(lateralDelta) : Math.sign(predZ) || 1;
          p.diveTimer = 0.52;
          p.diveCooldown = 0.76;
          p.diveDirZ = diveDir;
          p.gkAction = 'dive';
          p.gkActionTimer = 0.52;
          p.gkActionMaxTime = 0.52;
          const requiredLatSpeed = Math.abs(lateralDelta) / Math.max(0.18, timeToLine);
          const diveLatSpeed = THREE.MathUtils.clamp(requiredLatSpeed * 1.1, 7.8, 14.2 * gkSkill);
          p.vz = diveDir * diveLatSpeed;
          p.vx = frontDir * 1.1;
          if (predY > 1.0 || Math.abs(lateralDelta) > 1.3) {
            p.vy = THREE.MathUtils.clamp((predY - 0.42) * 4.3 + 1.9, 2.7, 8.5);
            p.y = Math.max(p.y, 0.08);
          }
          p.yaw = frontDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          soundEngine.playJump();
          this.spawnParticles(p.x, p.y + 0.6, p.z, p.def.wingColor, 10, 4.6, 0.9);
          return;
        }
      } else if (isAirborneAttackerThreat && this.ballOwner) {
        // Hold goal-side intercept point and leap upward to contest jumping/flying attacker in mid-air (never slide beneath them!)
        const airTargetOffset = THREE.MathUtils.clamp(distBallToGoalLine - 0.9, 1.25, 3.85);
        targetX = ownGoalX + frontDir * airTargetOffset;
        targetZ = THREE.MathUtils.clamp(
          this.ballOwner.z + this.ballOwner.vz * 0.16,
          -GOAL_HALF_W - 0.35,
          GOAL_HALF_W + 0.35,
        );

        if (distToBall < 3.65 && p.y <= 0.14 && p.diveCooldown <= 0) {
          p.vy = THREE.MathUtils.clamp(7.4 + this.ballOwner.y * 1.45, 7.8, 10.6);
          p.y = 0.08;
          p.gkAction = 'punch';
          p.gkActionTimer = 0.52;
          p.gkActionMaxTime = 0.52;
          p.diveCooldown = 0.85;
          soundEngine.playJump();
          this.spawnParticles(p.x, 0.55, p.z, p.def.wingColor, 12, 4.6, 0.9);
        }
      } else if (isRareHighCross) {
        // Rare decisive aerial punch-out inside the 6-yard box
        targetX =
          frontDir > 0
            ? THREE.MathUtils.clamp(this.ballPos.x + this.ballVel.x * 0.16, ownGoalX + 1.1, ownGoalX + 4.8)
            : THREE.MathUtils.clamp(this.ballPos.x + this.ballVel.x * 0.16, ownGoalX - 4.8, ownGoalX - 1.1);
        targetZ = THREE.MathUtils.clamp(this.ballPos.z + this.ballVel.z * 0.16, -4.4, 4.4);

        if (distToBall < 2.55 && p.y <= 0.12 && p.diveCooldown <= 0) {
          p.vy = 8.4;
          p.y = 0.08;
          p.gkAction = 'punch';
          p.gkActionTimer = 0.48;
          p.gkActionMaxTime = 0.48;
          p.diveCooldown = 0.85;
          p.gkRushCooldown = 6.5;
          soundEngine.playJump();
          this.spawnParticles(p.x, 0.5, p.z, '#bae6fd', 10, 4.2, 0.85);
        }
      } else if (isRareBreakaway1v1) {
        // Rare 1v1 smother exit ONLY when uncontested grounded attacker is inside 6-yard danger zone
        targetX =
          frontDir > 0
            ? THREE.MathUtils.clamp(this.ballPos.x - 0.9, ownGoalX + 1.3, ownGoalX + 4.6)
            : THREE.MathUtils.clamp(this.ballPos.x + 0.9, ownGoalX - 4.6, ownGoalX - 1.3);
        targetZ = THREE.MathUtils.clamp(this.ballPos.z * 0.78, -3.9, 3.9);

        if (distToBall < 3.1 && distToBall > 1.0 && p.diveCooldown <= 0 && p.y <= 0.15) {
          const dxS = this.ballPos.x - p.x;
          const dzS = this.ballPos.z - p.z;
          const dS = Math.hypot(dxS, dzS) || 1;
          p.gkAction = 'smother';
          p.gkActionTimer = 0.42;
          p.gkActionMaxTime = 0.42;
          p.gkActionDirX = dxS / dS;
          p.gkActionDirZ = dzS / dS;
          p.diveCooldown = 1.05;
          p.gkRushCooldown = 7.8;
          p.yaw = Math.atan2(p.gkActionDirX, p.gkActionDirZ);
          soundEngine.playSlideTackle();
          this.spawnParticles(p.x, 0.35, p.z, '#38bdf8', 10, 4.2, 0.85);
          return;
        }
      } else if (isRareSafeLooseClaim) {
        // Rare safe 6-yard loose ball claim when GK clearly wins the race
        targetX =
          frontDir > 0
            ? THREE.MathUtils.clamp(this.ballPos.x, ownGoalX + 1.1, ownGoalX + 5.0)
            : THREE.MathUtils.clamp(this.ballPos.x, ownGoalX - 5.0, ownGoalX - 1.1);
        targetZ = THREE.MathUtils.clamp(this.ballPos.z, -4.4, 4.4);
      } else {
        // Disciplined goal-line protection along the angle bisector (NEVER leaves goal open!)
        const dangerProximity = THREE.MathUtils.clamp(1 - distBallToGoalLine / 24, 0, 1);
        const stepOffLine =
          distBallToGoalLine > 26
            ? 1.65 // Stay safely near the line so long shots never find an empty net
            : 1.25 + dangerProximity * 1.15; // Tight 1.25..2.40 units off goal line
        targetX = ownGoalX + frontDir * stepOffLine;

        const maxArcZ = GOAL_HALF_W - 0.42;
        const zRatio = distBallToGoalLine < 15 ? 0.62 : 0.38;
        targetZ = THREE.MathUtils.clamp(this.ballPos.z * zRatio, -maxArcZ, maxArcZ);
      }

      // High-agility disciplined goalkeeper footwork
      const gkDx = targetX - p.x;
      const gkDz = targetZ - p.z;
      const gkDist = Math.hypot(gkDx, gkDz);
      const gkUrgent =
        isIncomingShot ||
        isAirborneAttackerThreat ||
        isRareBreakaway1v1 ||
        isRareSafeLooseClaim ||
        isRareHighCross;
      const gkMaxSpeed = (gkUrgent ? 11.6 : 9.4) * gkSkill * (p.slowTimer > 0 ? 0.72 : 1.0);
      let gkVx = 0;
      let gkVz = 0;
      if (gkDist > 0.12) {
        const ramp = Math.min(1, gkDist / 0.75);
        gkVx = (gkDx / gkDist) * gkMaxSpeed * ramp;
        gkVz = (gkDz / gkDist) * gkMaxSpeed * ramp;
      }
      const gkDamp = gkUrgent ? 17 : 13;
      p.vx = THREE.MathUtils.damp(p.vx, gkVx, gkDamp, dt);
      p.vz = THREE.MathUtils.damp(p.vz, gkVz, gkDamp, dt);
      p.yaw = Math.atan2(this.ballPos.x - p.x, this.ballPos.z - p.z);
      return;
    } else if (this.ballOwner === p) {
      const goalX = attackDir * PITCH_HALF_W;
      const steerInfo = this.computeDribbleSteering(p, goalX, attackDir, this.aiSteerScratch);
      targetX = this.aiSteerScratch.x;
      targetZ = this.aiSteerScratch.z;

      const distToGoal = Math.hypot(goalX - p.x, 0 - p.z);
      const shotLane = this.evaluatePassingLane(p.x, p.z, goalX, 0, oppTeam, true);
      const magicRate = 1.65 * (p.team === 'ai' ? aiScale.magicRateMult : 1);
      const shotRate = 2.35 * (p.team === 'ai' ? aiScale.shotRateMult : 1);
      const shotPower = p.team === 'ai' ? 0.94 * aiScale.shotPowerMult : 0.92;

      // Tactical sprint burst into wide-open dribbling lanes or to break free of close pressure
      if (
        p.team === 'ai' &&
        p.dashCooldown <= 0 &&
        p.slideTimer <= 0 &&
        ((steerInfo.nearestThreat > 3.6 && steerInfo.openAhead > 0.56 && distToGoal > 11.5) ||
          (steerInfo.nearestThreat < 2.8 && steerInfo.openAhead > 0.42))
      ) {
        const dashChance =
          (this.config.difficulty === 'leggenda' ? 1.4 : this.config.difficulty === 'incantatore' ? 0.85 : 0.45) *
          aiScale.speedMult;
        if (Math.random() < dt * dashChance) {
          p.dashTimer = 0.34;
          p.dashCooldown = 2.2;
          soundEngine.playDash();
          this.spawnParticles(p.x, 0.55, p.z, p.def.accentColor, 6, 3.2, 0.72);
        }
      }

      // Utility-based Ball Carrier Decision Making (Magic -> Clear Shot -> Smart Pass -> Dribble)
      const bestPass = this.findBestPassOption(p);
      const underHeavyPressure = steerInfo.nearestThreat < 3.35;
      const hasPrimeShot =
        distToGoal < (p.superShotTimer > 0 ? 19.5 : 15.8) &&
        Math.abs(p.z) < 8.4 &&
        (shotLane > 0.42 || distToGoal < 9.5);

      if (
        p.team === 'ai' &&
        this.aiMagicCharge >= 100 &&
        distToGoal < 18.5 &&
        shotLane > 0.38 &&
        Math.random() < dt * magicRate
      ) {
        this.castMagicPower(p);
        this.aiMagicCharge = 0;
      } else if (hasPrimeShot) {
        // Higher shooting probability when sightline is clean and close to box
        const angleFactor = THREE.MathUtils.clamp(1.25 - Math.abs(p.z) / 11.5, 0.45, 1.2);
        const effectiveShotRate = shotRate * (0.65 + shotLane * 0.85) * angleFactor;
        if (Math.random() < dt * effectiveShotRate) {
          this.shootBall(p, shotPower, false);
        } else if (
          bestPass.target &&
          bestPass.laneClearance > 0.65 &&
          underHeavyPressure &&
          Math.random() < dt * 2.4
        ) {
          this.passBall(p);
        }
      } else if (bestPass.target) {
        // Pass decisively when pressed OR when a teammate makes an open dangerous run
        let passChance = p.team === 'ai' ? 0.38 + aiScale.roundLevel * 0.1 : 0.35;
        if (underHeavyPressure && bestPass.laneClearance > 0.45) {
          passChance = 3.2; // Quick escape pass before losing possession
        } else if (bestPass.score > 4.9 && bestPass.laneClearance > 0.62) {
          passChance = 1.65; // Killer through-pass to open runner
        }
        if (Math.random() < dt * passChance) {
          this.passBall(p);
        }
      }
    } else {
      const isTeamWithBall = this.ballOwner?.team === p.team;
      if (isTeamWithBall && this.ballOwner) {
        // Off-ball attacking support: dynamically run into highest-utility open support spot
        this.computeBestSupportSpot(p, this.ballOwner, attackDir, this.aiSpotScratch);
        targetX = this.aiSpotScratch.x;
        targetZ = this.aiSpotScratch.z;
      } else {
        const isClosestChaser = this.isClosestFieldTeammateToBall(p);
        const ownGoalX = p.team === 'player' ? -PITCH_HALF_W : PITCH_HALF_W;
        const defendDir = p.team === 'player' ? -1 : 1; // points toward own goal

        if (isClosestChaser) {
          // Primary Presser: predictive interception + goal-side containment
          const carrier = this.ballOwner;
          if (carrier && carrier.team !== p.team) {
            const predX = carrier.x + carrier.vx * 0.22;
            const predZ = carrier.z + carrier.vz * 0.22;
            // Shift slightly goal-side so defender jockeys between carrier and goal
            const toOwnGoalX = ownGoalX - predX;
            const toOwnGoalZ = -predZ * 0.35;
            const gLen = Math.hypot(toOwnGoalX, toOwnGoalZ) || 1;
            const containOffset = Math.hypot(p.x - carrier.x, p.z - carrier.z) > 2.2 ? 0.95 : 0.25;
            targetX = THREE.MathUtils.clamp(
              predX + (toOwnGoalX / gLen) * containOffset,
              -PITCH_HALF_W + 1.8,
              PITCH_HALF_W - 1.8,
            );
            targetZ = THREE.MathUtils.clamp(
              predZ + (toOwnGoalZ / gLen) * containOffset,
              -PITCH_HALF_D + 1.4,
              PITCH_HALF_D - 1.4,
            );
          } else {
            // Loose ball: intercept predicted rolling position
            targetX = THREE.MathUtils.clamp(
              this.ballPos.x + this.ballVel.x * 0.2,
              -PITCH_HALF_W + 1.6,
              PITCH_HALF_W - 1.6,
            );
            targetZ = THREE.MathUtils.clamp(
              this.ballPos.z + this.ballVel.z * 0.2,
              -PITCH_HALF_D + 1.4,
              PITCH_HALF_D - 1.4,
            );
          }

          const distBall = Math.hypot(this.ballPos.x - p.x, this.ballPos.z - p.z);

          // Recovery sprint when chasing down a breakaway
          if (
            p.team === 'ai' &&
            p.dashCooldown <= 0 &&
            distBall > 3.8 &&
            distBall < 11.0 &&
            Math.random() < dt * (0.9 * aiScale.speedMult)
          ) {
            p.dashTimer = 0.32;
            p.dashCooldown = 2.4;
          }

          const allowSlide =
            this.config.difficulty !== 'apprendista' || aiScale.roundLevel >= 2;
          if (
            p.team === 'ai' &&
            this.ballOwner &&
            this.ballOwner.team === 'player' &&
            p.slideCooldown <= 0 &&
            allowSlide
          ) {
            const baseRate =
              this.config.difficulty === 'leggenda'
                ? 1.05
                : this.config.difficulty === 'incantatore'
                ? 0.52
                : 0.34;
            const rate = baseRate * aiScale.slideRateMult;
            if (distBall > 1.3 && distBall < 3.25 && Math.random() < dt * rate) {
              this.startSlideTackle(p, false);
              return;
            }
          }
        } else {
          // Secondary Defenders: Opportunistic nearby bonus -> Cover-Shadow Man-Marking & Central Box Protection
          let nearestBonus: FieldBonusSlot | null = null;
          const ballNearOwnGoal = Math.abs(this.ballPos.x - ownGoalX) < 14;
          let nearestBonusDist = ballNearOwnGoal
            ? 4.2
            : p.team === 'ai'
            ? 7.2 + aiScale.roundLevel * 0.9
            : 7.0;
          for (const b of this.fieldBonuses) {
            if (!b.active) continue;
            const bd = Math.hypot(b.x - p.x, b.z - p.z);
            if (bd < nearestBonusDist) {
              nearestBonusDist = bd;
              nearestBonus = b;
            }
          }

          if (nearestBonus) {
            targetX = nearestBonus.x;
            targetZ = nearestBonus.z;
          } else {
            // Find the most dangerous unmarked opposing off-ball attacker to Cover-Shadow mark
            let markTarget: PlayerEntity | null = null;
            let bestThreatScore = -Infinity;

            for (let i = 0; i < this.players.length; i++) {
              const opp = this.players[i];
              if (opp.team !== oppTeam || opp.role === 'gk' || opp === this.ballOwner) continue;
              const oppDistToOurGoal = Math.hypot(opp.x - ownGoalX, opp.z);
              const myDistToOpp = Math.hypot(opp.x - p.x, opp.z - p.z);
              // Skip if another friendly defender is already much closer to marking this attacker
              let alreadyMarked = false;
              for (let j = 0; j < this.players.length; j++) {
                const mate = this.players[j];
                if (mate.team !== p.team || mate.id === p.id || mate.role === 'gk') continue;
                if (Math.hypot(mate.x - opp.x, mate.z - opp.z) + 1.8 < myDistToOpp) {
                  alreadyMarked = true;
                  break;
                }
              }
              if (alreadyMarked) continue;

              const threatScore = (32 - oppDistToOurGoal) * 1.15 - myDistToOpp * 0.38;
              if (threatScore > bestThreatScore) {
                bestThreatScore = threatScore;
                markTarget = opp;
              }
            }

            if (p.role === 'def' && ballNearOwnGoal) {
              // Anchor central defensive cover right in front of the goalkeeper when ball is deep
              const anchorX = ownGoalX - defendDir * 5.8;
              const coverX = markTarget
                ? markTarget.x * 0.5 + anchorX * 0.5
                : this.ballPos.x * 0.45 + anchorX * 0.55;
              const coverZ = markTarget
                ? markTarget.z * 0.62 + this.ballPos.z * 0.25
                : this.ballPos.z * 0.55;
              targetX = THREE.MathUtils.clamp(coverX, -PITCH_HALF_W + 3.2, PITCH_HALF_W - 3.2);
              targetZ = THREE.MathUtils.clamp(coverZ, -GOAL_HALF_W - 3.2, GOAL_HALF_W + 3.2);
            } else if (markTarget) {
              // Cover Shadow: position between dangerous attacker, our goal, and the passing lane from the ball!
              const goalSideX = markTarget.x + defendDir * 1.6;
              const goalSideZ = markTarget.z * 0.9;
              targetX = THREE.MathUtils.clamp(
                goalSideX * 0.7 + this.ballPos.x * 0.3,
                -PITCH_HALF_W + 3.2,
                PITCH_HALF_W - 3.2,
              );
              targetZ = THREE.MathUtils.clamp(
                goalSideZ * 0.72 + this.ballPos.z * 0.28,
                -PITCH_HALF_D + 1.8,
                PITCH_HALF_D - 1.8,
              );
            } else {
              // Compact zonal block shifting toward ball & protecting central corridor
              targetX = THREE.MathUtils.clamp(
                p.homeX * 0.48 + this.ballPos.x * 0.52,
                -PITCH_HALF_W + 4,
                PITCH_HALF_W - 4,
              );
              targetZ = THREE.MathUtils.clamp(
                p.homeZ * 0.55 + this.ballPos.z * 0.45,
                -PITCH_HALF_D + 2.0,
                PITCH_HALF_D - 2.0,
              );
            }
          }
        }
      }
    }

    const dx = targetX - p.x;
    const dz = targetZ - p.z;
    const dist = Math.hypot(dx, dz);
    let targetVx = 0;
    let targetVz = 0;
    if (dist > 0.35) {
      targetVx = (dx / dist) * baseSpeed * mult;
      targetVz = (dz / dist) * baseSpeed * mult;
    }

    p.vx = THREE.MathUtils.damp(p.vx, targetVx, 9.2, dt);
    p.vz = THREE.MathUtils.damp(p.vz, targetVz, 9.2, dt);
  }

  private isClosestFieldTeammateToBall(candidate: PlayerEntity): boolean {
    let bestDist = Infinity;
    let bestId = '';
    for (const p of this.players) {
      if (p.team !== candidate.team || p.role === 'gk') continue;
      const d = Math.hypot(p.x - this.ballPos.x, p.z - this.ballPos.z);
      if (d < bestDist) {
        bestDist = d;
        bestId = p.id;
      }
    }
    return bestId === candidate.id;
  }

  private switchToNearestPlayer(): void {
    let bestIdx = this.activePlayerIndex;
    let bestDist = Infinity;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      if (p.team !== 'player' || p.role === 'gk') continue;
      const d = Math.hypot(p.x - this.ballPos.x, p.z - this.ballPos.z);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    this.activePlayerIndex = bestIdx;
    this.autoSwitchCooldown = 0.85;
  }

  private switchToNearestIfFar(): void {
    if (this.autoSwitchCooldown > 0 || this.goalPauseTimer > 0) return;
    const active = this.players[this.activePlayerIndex];
    if (!active || this.ballOwner === active) return;
    if (active.slideTimer > 0 || active.kickTimer > 0) return;

    const activeDist = Math.hypot(active.x - this.ballPos.x, active.z - this.ballPos.z);
    if (activeDist <= 7.5) return;

    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      if (p.team !== 'player' || p.role === 'gk' || p.stunTimer > 0) continue;
      const d = Math.hypot(p.x - this.ballPos.x, p.z - this.ballPos.z);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }

    if (bestIdx === -1 || bestIdx === this.activePlayerIndex) return;

    if (bestDist + 1.5 < activeDist) {
      this.activePlayerIndex = bestIdx;
      this.input.shootHeld = false;
      this.shootChargeTime = 0;
      this.autoSwitchCooldown = 0.25;
    }
  }

  private updateFieldBonuses(dt: number): void {
    let activeCount = 0;
    for (const b of this.fieldBonuses) {
      if (b.active) activeCount++;
    }

    this.bonusSpawnTimer -= dt;
    if (this.bonusSpawnTimer <= 0) {
      if (activeCount < MAX_FIELD_BONUSES) {
        this.spawnRandomFieldBonus();
      }
      this.bonusSpawnTimer = 8.0 + Math.random() * 4.5;
    }

    for (const b of this.fieldBonuses) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        b.group.visible = false;
        this.spawnParticles(b.x, 0.9, b.z, b.color, 8, 2.8, 0.75);
        continue;
      }

      for (let i = 0; i < this.players.length; i++) {
        const p = this.players[i];
        if (p.stunTimer > 0 || p.y > 2.25) continue;
        const dist = Math.hypot(p.x - b.x, p.z - b.z);
        if (dist < 1.58) {
          b.active = false;
          b.group.visible = false;
          this.applyFieldBonus(p, i, b);
          break;
        }
      }
    }
  }

  private spawnRandomFieldBonus(): void {
    const slot = this.fieldBonuses.find((b) => !b.active);
    if (!slot) return;

    let spawnX = 0;
    let spawnZ = 0;
    for (let attempt = 0; attempt < 12; attempt++) {
      const cx = (Math.random() * 2 - 1) * (PITCH_HALF_W - 7.5);
      const cz = (Math.random() * 2 - 1) * (PITCH_HALF_D - 3.0);
      const tooCloseToPlayer = this.players.some(
        (p) => Math.hypot(p.x - cx, p.z - cz) < 4.5,
      );
      const tooCloseToBonus = this.fieldBonuses.some(
        (b) => b.active && Math.hypot(b.x - cx, b.z - cz) < 6.5,
      );
      spawnX = cx;
      spawnZ = cz;
      if (!tooCloseToPlayer && !tooCloseToBonus) break;
    }

    const def = FIELD_BONUS_DEFS[Math.floor(Math.random() * FIELD_BONUS_DEFS.length)];
    slot.active = true;
    slot.type = def.type;
    slot.label = def.label;
    slot.color = def.color;
    slot.x = spawnX;
    slot.z = spawnZ;
    slot.maxLife = 16;
    slot.life = 16;
    slot.phase = Math.random() * Math.PI * 2;

    slot.coreMat.color.set(def.color);
    slot.coreMat.emissive.set(def.color);
    slot.ringMat.color.set(def.accentColor);
    slot.ringMat.emissive.set(def.color);
    slot.floorRingMat.color.set(def.color);
    slot.floorGlowMat.color.set(def.color);
    slot.satelliteMat.color.set(def.accentColor);

    slot.group.position.set(spawnX, 0, spawnZ);
    slot.group.visible = true;
    this.spawnParticles(spawnX, 0.9, spawnZ, def.color, 14, 4.2, 0.9);
  }

  private applyFieldBonus(
    collector: PlayerEntity,
    collectorIndex: number,
    bonus: FieldBonusSlot,
  ): void {
    soundEngine.playPowerUp();

    const ringMat = this.magicRingEffectMesh.material as THREE.MeshBasicMaterial;
    ringMat.color.set(bonus.color);
    this.magicRingEffectMesh.position.set(bonus.x, 0.06, bonus.z);
    this.magicRingLife = 0.7;
    this.spawnParticles(bonus.x, 1.0, bonus.z, bonus.color, 24, 6.4, 1.15);

    this.bannerText = `BONUS ${bonus.label.toUpperCase()}! (${collector.def.name})`;
    this.bannerTone = 'magic';
    this.bannerTimer = 1.75;

    const rivals = this.players.filter((p) => p.team !== collector.team);

    switch (bonus.type) {
      case 'instant_magic': {
        if (collector.team === 'player') {
          this.playerMagicCharge = Math.min(100, this.playerMagicCharge + 35);
        } else {
          this.aiMagicCharge = Math.min(100, this.aiMagicCharge + 35);
        }
        this.castMagicPower(collector, true);
        break;
      }

      case 'super_speed': {
        collector.boostTimer = Math.max(collector.boostTimer, 6.0);
        collector.dashTimer = 0.45;
        collector.flightFuel = 100;
        collector.jumpCooldown = 0;
        break;
      }

      case 'mega_shot': {
        collector.superShotTimer = 10.0;
        collector.boostTimer = Math.max(collector.boostTimer, 2.8);
        break;
      }

      case 'freeze_wave': {
        for (const r of rivals) {
          const d = Math.hypot(r.x - collector.x, r.z - collector.z);
          if (d < 10.5) {
            r.stunTimer = Math.max(r.stunTimer, 1.65);
            if (this.ballOwner === r) {
              this.ballOwner = null;
              this.ballPickupLock = 0.22;
            }
          }
          r.slowTimer = Math.max(r.slowTimer, 3.8);
          this.spawnParticles(r.x, 0.85, r.z, '#7dd3fc', 8, 2.8, 0.85);
        }
        break;
      }

      case 'magnet_ball': {
        const distBall = Math.hypot(this.ballPos.x - collector.x, this.ballPos.z - collector.z);
        if (!this.ballOwner || (this.ballOwner.team !== collector.team && distBall < 14.5)) {
          if (this.ballOwner && this.ballOwner.team !== collector.team) {
            this.ballOwner.stunTimer = Math.max(this.ballOwner.stunTimer, 0.55);
            this.ballOwner = null;
          }
          // Smooth continuous magnetic pull toward collector (never teleports the ball!)
          this.ballMagnetTarget = collector;
          this.ballMagnetTimer = 1.45;
          this.ballPickupLock = 0.08;
          if (collector.team === 'player' && collector.role !== 'gk') {
            this.activePlayerIndex = collectorIndex;
            this.autoSwitchCooldown = 0.8;
          }
        }
        collector.boostTimer = Math.max(collector.boostTimer, 3.2);
        this.spawnParticles(this.ballPos.x, Math.max(0.5, this.ballPos.y), this.ballPos.z, '#34d399', 14, 4.5, 0.95);
        break;
      }
    }
  }

  private passBall(passer: PlayerEntity): void {
    // Pick best forward/nearest teammate along current aim/facing lane
    const teammates = this.players.filter(
      (p) => p.team === passer.team && p.id !== passer.id && p.role !== 'gk',
    );
    if (teammates.length === 0) return;

    // Prefer live input direction if human is actively steering a pass
    const hasSteerInput =
      passer.team === 'player' && Math.hypot(this.input.moveX, this.input.moveY) > 0.2;
    const steerLen = hasSteerInput ? Math.hypot(this.input.moveX, this.input.moveY) : 1;
    const aimX = hasSteerInput ? this.input.moveX / steerLen : Math.sin(passer.yaw);
    const aimZ = hasSteerInput ? this.input.moveY / steerLen : Math.cos(passer.yaw);

    let bestTarget = teammates[0];
    let bestScore = -Infinity;

    if (passer.team === 'ai') {
      const smartOption = this.findBestPassOption(passer);
      if (smartOption.target) {
        bestTarget = smartOption.target;
      }
    } else {
      for (const tm of teammates) {
        const dx = tm.x - passer.x;
        const dz = tm.z - passer.z;
        const dist = Math.max(0.5, Math.hypot(dx, dz));
        const align = (dx / dist) * aimX + (dz / dist) * aimZ;
        const score = align * 2.5 - dist * 0.045;
        if (score > bestScore) {
          bestScore = score;
          bestTarget = tm;
        }
      }
    }

    // 2-iteration predictive lead trajectory calculation (accounts for moving receiver & ball drag)
    const rawDist = Math.max(0.5, Math.hypot(bestTarget.x - this.ballPos.x, bestTarget.z - this.ballPos.z));
    let passSpeed = THREE.MathUtils.clamp(13.5 + rawDist * 0.45, 13.5, 23.8) * this.stadium.ballSpeedBonus;
    let leadX = bestTarget.x;
    let leadZ = bestTarget.z;
    const targetSpeed = Math.hypot(bestTarget.vx, bestTarget.vz);

    for (let iter = 0; iter < 2; iter++) {
      const d = Math.hypot(leadX - this.ballPos.x, leadZ - this.ballPos.z);
      const flightTime = THREE.MathUtils.clamp(d / (passSpeed * 0.84), 0.14, 1.05);
      // If receiver is actively moving, lead ahead on their velocity vector; otherwise tiny forward lead
      const leadVx = targetSpeed > 0.45 ? bestTarget.vx : Math.sin(bestTarget.yaw) * 1.4;
      const leadVz = targetSpeed > 0.45 ? bestTarget.vz : Math.cos(bestTarget.yaw) * 1.4;
      leadX = THREE.MathUtils.clamp(
        bestTarget.x + leadVx * flightTime,
        -PITCH_HALF_W + 1.8,
        PITCH_HALF_W - 1.8,
      );
      leadZ = THREE.MathUtils.clamp(
        bestTarget.z + leadVz * flightTime,
        -PITCH_HALF_D + 1.6,
        PITCH_HALF_D - 1.6,
      );
      const refinedDist = Math.max(0.5, Math.hypot(leadX - this.ballPos.x, leadZ - this.ballPos.z));
      passSpeed = THREE.MathUtils.clamp(13.5 + refinedDist * 0.45, 13.5, 24.2) * this.stadium.ballSpeedBonus;
    }

    const dx = leadX - this.ballPos.x;
    const dz = leadZ - this.ballPos.z;
    const dist = Math.max(0.1, Math.hypot(dx, dz));

    this.ballOwner = null;
    this.ballLastActor = passer;
    this.ballMagnetTarget = null;
    this.ballMagnetTimer = 0;
    this.ballPickupLock = 0.18;
    this.ballVel.x = (dx / dist) * passSpeed;
    this.ballVel.z = (dz / dist) * passSpeed;
    this.ballVel.y = dist > 14 ? 2.4 : 1.75;
    passer.yaw = Math.atan2(dx, dz);
    passer.kickTimer = 0.32;

    this.lastPassTimer = 3.2;
    this.lastPassTeam = passer.team;

    if (passer.team === 'player') {
      this.stats.passes++;
      this.playerMagicCharge = Math.min(100, this.playerMagicCharge + 8);
      const targetIdx = this.players.indexOf(bestTarget);
      if (targetIdx !== -1 && bestTarget.role !== 'gk') {
        this.activePlayerIndex = targetIdx;
        this.autoSwitchCooldown = 0.55;
      }
    }
    this.spawnParticles(this.ballPos.x, 0.45, this.ballPos.z, '#38bdf8', 7, 3.2, 0.72);
    soundEngine.playPass();
  }

  private distributeFromGoalkeeper(gk: PlayerEntity): void {
    const teammates = this.players.filter(
      (p) => p.team === gk.team && p.id !== gk.id && p.role !== 'gk',
    );
    if (teammates.length === 0) {
      this.passBall(gk);
      return;
    }

    const attackDir = gk.team === 'player' ? 1 : -1;

    // Measure opposing pressing pressure right in front of the goalkeeper
    let nearestOppToGk = 99;
    for (const other of this.players) {
      if (other.team === gk.team) continue;
      const d = Math.hypot(other.x - gk.x, other.z - gk.z);
      if (d < nearestOppToGk) nearestOppToGk = d;
    }

    let bestTarget = teammates[0];
    let bestScore = -Infinity;

    for (const mate of teammates) {
      let nearestOpp = 99;
      for (const other of this.players) {
        if (other.team === gk.team) continue;
        const d = Math.hypot(other.x - mate.x, other.z - mate.z);
        if (d < nearestOpp) nearestOpp = d;
      }
      const forwardAdv = (mate.x - gk.x) * attackDir;
      const strikerBonus = mate.role === 'fwd' ? 2.4 : 0;
      const score = nearestOpp * 2.15 + forwardAdv * 0.44 + strikerBonus - Math.abs(mate.z - gk.z) * 0.1;
      if (score > bestScore) {
        bestScore = score;
        bestTarget = mate;
      }
    }

    const rawDist = Math.hypot(bestTarget.x - gk.x, bestTarget.z - gk.z);
    // Choose distinct realistic goalkeeper launch action:
    // 1. High arching Long Drop-Kick / Punt when targeting deep forward or clearing under heavy pressure
    // 2. Fast flat Overarm Hand Throw when launching an open short/medium counter-attack
    const useLongDropKick = rawDist > 17.0 || nearestOppToGk < 4.8;

    const leadTime = useLongDropKick ? 0.62 : 0.34;
    const leadX = THREE.MathUtils.clamp(
      bestTarget.x + bestTarget.vx * leadTime + attackDir * (useLongDropKick ? 3.2 : 1.4),
      -PITCH_HALF_W + 2.5,
      PITCH_HALF_W - 2.5,
    );
    const leadZ = THREE.MathUtils.clamp(
      bestTarget.z + bestTarget.vz * leadTime,
      -PITCH_HALF_D + 2.0,
      PITCH_HALF_D - 2.0,
    );
    const dx = leadX - gk.x;
    const dz = leadZ - gk.z;
    const dist = Math.hypot(dx, dz) || 1;

    this.ballOwner = null;
    this.ballLastActor = gk;
    this.ballMagnetTarget = null;
    this.ballMagnetTimer = 0;
    this.ballPickupLock = 0.24;
    this.ballMagicShotTimer = 0;
    gk.yaw = Math.atan2(dx, dz);

    if (useLongDropKick) {
      const puntSpeed = THREE.MathUtils.clamp(16.5 + dist * 0.36, 18.5, 26.2);
      this.ballVel.x = (dx / dist) * puntSpeed;
      this.ballVel.z = (dz / dist) * puntSpeed;
      this.ballVel.y = THREE.MathUtils.clamp(6.8 + dist * 0.12, 7.2, 10.4);
      gk.gkAction = 'dropkick';
      gk.gkActionTimer = 0.46;
      gk.gkActionMaxTime = 0.46;
      gk.kickTimer = 0.42;
      this.spawnParticles(this.ballPos.x, this.ballPos.y, this.ballPos.z, '#fde047', 14, 5.2, 0.95);
      soundEngine.playKick(1.22);
      if (gk.team === 'player') {
        this.bannerText = `RILANCIO LUNGO DI ${gk.def.name.toUpperCase()}!`;
        this.bannerTone = 'info';
        this.bannerTimer = 1.05;
      }
    } else {
      const throwSpeed = THREE.MathUtils.clamp(12.2 + dist * 0.42, 13.0, 19.2);
      this.ballVel.x = (dx / dist) * throwSpeed;
      this.ballVel.z = (dz / dist) * throwSpeed;
      this.ballVel.y = 2.6 + dist * 0.08;
      gk.gkAction = 'throw';
      gk.gkActionTimer = 0.44;
      gk.gkActionMaxTime = 0.44;
      this.spawnParticles(this.ballPos.x, this.ballPos.y, this.ballPos.z, '#38bdf8', 10, 3.8, 0.85);
      soundEngine.playDash();
      soundEngine.playPass();
      if (gk.team === 'player') {
        this.bannerText = `LANCIO CON LE MANI DI ${gk.def.name.toUpperCase()}!`;
        this.bannerTone = 'info';
        this.bannerTimer = 1.0;
      }
    }

    this.lastPassTimer = 3.0;
    this.lastPassTeam = gk.team;

    if (gk.team === 'player') {
      const targetIdx = this.players.indexOf(bestTarget);
      if (targetIdx !== -1 && bestTarget.role !== 'gk') {
        this.activePlayerIndex = targetIdx;
      }
      this.stats.passes += 1;
    }
  }

  private computeAimedShotVelocity(
    shooter: PlayerEntity,
    powerFactor: number,
    isMagic: boolean,
    outVel: { x: number; y: number; z: number },
  ): void {
    const targetGoalX = shooter.team === 'player' ? PITCH_HALF_W + 0.6 : -PITCH_HALF_W - 0.6;
    let aimZ = 0;
    let loftBonus = 0;
    let driveBonus = 1;

    if (shooter.team === 'player') {
      if (Math.abs(this.input.moveY) > 0.08) {
        aimZ = THREE.MathUtils.clamp(
          this.input.moveY * (GOAL_HALF_W + 0.35),
          -GOAL_HALF_W - 0.15,
          GOAL_HALF_W + 0.15,
        );
      } else {
        aimZ = THREE.MathUtils.clamp(shooter.z * 0.12, -1.1, 1.1);
      }
      if (this.input.moveX < -0.15) {
        loftBonus = Math.min(2.2, Math.abs(this.input.moveX) * 2.4);
      } else if (this.input.moveX > 0.15) {
        driveBonus = 1 + Math.min(0.12, this.input.moveX * 0.12);
        loftBonus = -0.45;
      }
    } else {
      const aiScale = this.getTournamentAiScale();
      const playerGk = this.players.find((pl) => pl.team === 'player' && pl.role === 'gk');
      if (playerGk && Math.random() < aiScale.cornerAimPrecision) {
        // Smart corner aiming away from the player's goalkeeper in deeper tournament rounds!
        const openCornerSign = playerGk.z >= 0 ? -1 : 1;
        aimZ = openCornerSign * (GOAL_HALF_W * (0.62 + Math.random() * 0.28));
        loftBonus = Math.random() < 0.45 ? 1.15 : 0.25;
      } else {
        aimZ = (Math.random() - 0.5) * (GOAL_HALF_W * 1.48);
      }
    }

    const dx = targetGoalX - this.ballPos.x;
    const dz = aimZ - this.ballPos.z;
    const dist = Math.max(0.1, Math.hypot(dx, dz));

    const statBoost = 1 + shooter.def.stats.shot * 0.032;
    const speed =
      (isMagic ? 29.0 : 21.5 * powerFactor * driveBonus) *
      statBoost *
      this.stadium.ballSpeedBonus;

    outVel.x = (dx / dist) * speed;
    outVel.z = (dz / dist) * speed;
    const baseLoft = (isMagic ? 3.5 : 2.9 * Math.max(0.92, powerFactor * 0.95)) + loftBonus;
    outVel.y =
      shooter.y > 0.35
        ? Math.max(0.55, baseLoft - shooter.y * 0.95)
        : Math.max(1.8, baseLoft);
  }

  private shootBall(shooter: PlayerEntity, powerFactor: number, isMagic: boolean): void {
    let effectiveMagic = isMagic;
    let effectivePower = powerFactor;
    if (shooter.superShotTimer > 0) {
      effectiveMagic = true;
      effectivePower = Math.max(powerFactor, 1.32);
      shooter.superShotTimer = 0;
    }

    this.computeAimedShotVelocity(shooter, effectivePower, effectiveMagic, this.shotVelScratch);

    this.ballOwner = null;
    this.ballLastActor = shooter;
    this.ballMagnetTarget = null;
    this.ballMagnetTimer = 0;
    this.ballPickupLock = 0.25;
    this.ballVel.x = this.shotVelScratch.x;
    this.ballVel.z = this.shotVelScratch.z;
    this.ballVel.y = this.shotVelScratch.y;
    shooter.kickTimer = 0.36;

    // Record shot metadata for spectacular special goal classification
    const targetGoalX = shooter.team === 'player' ? PITCH_HALF_W : -PITCH_HALF_W;
    this.lastShotTeam = shooter.team;
    this.lastShotWasMagic = effectiveMagic;
    this.lastShotWasAirborne = shooter.y > 0.38 || shooter.isFlying;
    this.lastShotSpeed = Math.hypot(this.ballVel.x, this.ballVel.z);
    this.lastShotDist = Math.hypot(targetGoalX - this.ballPos.x, this.ballPos.z);

    if (effectiveMagic) {
      this.ballMagicShotTimer = 1.65;
      this.ballMagicColor.set(shooter.def.accentColor);
    }
    if (shooter.team === 'player') {
      this.stats.shots++;
    }

    this.spawnParticles(
      this.ballPos.x,
      this.ballPos.y,
      this.ballPos.z,
      shooter.def.accentColor,
      effectiveMagic ? 22 : 10,
      5.5,
      1,
    );
    soundEngine.playKick(effectiveMagic ? 1.5 : effectivePower);
  }

  private castMagicPower(caster: PlayerEntity, fromBonus = false): void {
    caster.castTimer = 0.6;
    soundEngine.playMagicCast();

    this.bannerText = fromBonus
      ? `BONUS MAGIA! ${caster.def.name}: ${caster.def.powerName}!`
      : `${caster.def.name}: ${caster.def.powerName}!`;
    this.bannerTone = 'magic';
    this.bannerTimer = 1.75;

    const ringMat = this.magicRingEffectMesh.material as THREE.MeshBasicMaterial;
    ringMat.color.set(caster.def.accentColor);
    this.magicRingEffectMesh.position.set(caster.x, 0.06, caster.z);
    this.magicRingLife = 0.7;

    this.spawnParticles(caster.x, 1.1, caster.z, caster.def.accentColor, 26, 6.8, 1.25);

    const rivals = this.players.filter((p) => p.team !== caster.team);

    switch (caster.def.powerType) {
      case 'phoenix_strike':
      case 'glacial_shard':
      case 'prism_bolt':
      case 'crystal_surge': {
        if (
          this.ballOwner === caster ||
          Math.hypot(this.ballPos.x - caster.x, this.ballPos.z - caster.z) < 3.6
        ) {
          // Launch magic strike directly from the ball's continuous position (zero snap!)
          this.shootBall(caster, 1.25, true);
        } else {
          caster.boostTimer = 3.5;
        }
        if (caster.def.powerType === 'glacial_shard') {
          for (const r of rivals) {
            if (Math.hypot(r.x - caster.x, r.z - caster.z) < 7.5) {
              r.stunTimer = 1.6;
            }
          }
        }
        break;
      }

      case 'solar_flash':
      case 'feral_dash':
      case 'shadow_mirage': {
        caster.boostTimer = 4.0;
        caster.dashTimer = 0.45;
        for (const r of rivals) {
          if (Math.hypot(r.x - caster.x, r.z - caster.z) < 6.5) {
            r.stunTimer = 1.3;
          }
        }
        break;
      }

      case 'floral_snare':
      case 'grimoire_curse': {
        for (const r of rivals) {
          r.slowTimer = 4.2;
          this.spawnParticles(r.x, 0.6, r.z, caster.def.accentColor, 8, 2.5, 0.9);
        }
        break;
      }

      case 'sonic_wave':
      case 'thunder_tornado': {
        for (const r of rivals) {
          const dx = r.x - caster.x;
          const dz = r.z - caster.z;
          const d = Math.hypot(dx, dz);
          if (d < 8.5 && d > 0.01) {
            r.vx = (dx / d) * 14;
            r.vz = (dz / d) * 14;
            r.stunTimer = 1.2;
            if (this.ballOwner === r) this.ballOwner = null;
          }
        }
        if (this.ballOwner !== caster) {
          const bx = caster.x - this.ballPos.x;
          const bz = caster.z - this.ballPos.z;
          const bd = Math.max(0.2, Math.hypot(bx, bz));
          if (bd < 10.5) {
            this.ballVel.x = (bx / bd) * 15;
            this.ballVel.z = (bz / bd) * 15;
          }
        }
        break;
      }

      case 'techno_warp': {
        // High-speed kinetic warp-surge & smooth magnetic tractor pull (zero teleportation!)
        const goalDir = caster.team === 'player' ? 1 : -1;
        caster.boostTimer = Math.max(caster.boostTimer, 4.0);
        caster.dashTimer = Math.max(caster.dashTimer, 0.58);
        if (this.ballOwner === caster) {
          caster.vx = goalDir * 14.5;
          caster.vz *= 0.45;
          caster.yaw = Math.atan2(caster.vx, caster.vz);
        } else {
          const toBallX = this.ballPos.x - caster.x;
          const toBallZ = this.ballPos.z - caster.z;
          const distToBall = Math.max(0.2, Math.hypot(toBallX, toBallZ));
          caster.vx = (toBallX / distToBall) * 14.0;
          caster.vz = (toBallZ / distToBall) * 14.0;
          caster.yaw = Math.atan2(caster.vx, caster.vz);
          if (!this.ballOwner || (this.ballOwner.team !== caster.team && distToBall < 13.0)) {
            if (this.ballOwner && this.ballOwner.team !== caster.team) {
              this.ballOwner.stunTimer = Math.max(this.ballOwner.stunTimer, 0.45);
              this.ballOwner = null;
            }
            this.ballMagnetTarget = caster;
            this.ballMagnetTimer = 1.2;
            this.ballPickupLock = 0.06;
          }
        }
        this.spawnParticles(caster.x, 1.0, caster.z, '#22d3ee', 18, 5.5, 1.1);
        break;
      }
    }
  }

  private resolvePlayerCollisions(): void {
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        const hasGk = a.role === 'gk' || b.role === 'gk';
        const maxVertOverlap = hasGk ? 1.75 : 1.05;
        if (Math.abs(a.y - b.y) > maxVertOverlap) continue;

        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minDist = hasGk ? PLAYER_RADIUS * 1.72 : PLAYER_RADIUS * 1.55;
        if (dist < minDist && dist > 0.001) {
          // Dedicated goalkeeper clash handling (protects GK hands & delegates aerial clashes cleanly!)
          if (hasGk && a.team !== b.team) {
            const gk = a.role === 'gk' ? a : b;
            const opp = a.role === 'gk' ? b : a;

            // If opposing attacker is jumping or flying, resolve via dedicated 3D aerial clash physics
            if (this.ballOwner === opp && opp.y > 0.32) {
              this.checkGoalkeeperAerialClash(gk);
              // Gentle body separation only if vertically overlapping
              if (Math.abs(gk.y - opp.y) < 1.25) {
                const frontDir = gk.team === 'player' ? 1 : -1;
                opp.x += frontDir * (minDist - dist) * 0.65;
              }
              continue;
            }

            // Physical separation giving GK stability on their line
            const overlap = minDist - dist;
            const nx = dx / dist;
            const nz = dz / dist;
            if (a === gk) {
              a.x -= nx * overlap * 0.22;
              a.z -= nz * overlap * 0.22;
              b.x += nx * overlap * 0.78;
              b.z += nz * overlap * 0.78;
            } else {
              a.x -= nx * overlap * 0.78;
              a.z -= nz * overlap * 0.78;
              b.x += nx * overlap * 0.22;
              b.z += nz * overlap * 0.22;
            }

            // Never allow attackers to steal the ball directly out of the goalkeeper's hands!
            if (this.ballOwner === gk) continue;

            // Grounded 1v1 body collision with goalkeeper -> strong keeper claim!
            if (this.ballOwner === opp && this.ballPickupLock <= 0 && gk.stunTimer <= 0) {
              const frontDir = gk.team === 'player' ? 1 : -1;
              if (Math.random() < 0.68) {
                this.ballOwner = gk;
                this.ballLastActor = gk;
                this.ballMagicShotTimer = 0;
                this.ballPickupLock = 0.42;
                gk.gkHoldTimer = 0.48;
                opp.stunTimer = Math.max(opp.stunTimer, 0.55);
                opp.vx = frontDir * 3.8;
                soundEngine.playSave(false);
                this.spawnParticles(this.ballPos.x, 0.7, this.ballPos.z, '#38bdf8', 14, 4.6, 0.9);
              }
            }
            continue;
          }

          const overlap = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;

          if (a.team !== b.team && this.ballPickupLock <= 0) {
            const aerialDuel = a.y > 0.45 && b.y > 0.45;
            const stealChance = aerialDuel ? 0.38 : 0.12;
            if (this.ballOwner === a && (b.dashTimer > 0 || b.slideTimer > 0 || Math.random() < stealChance)) {
              this.ballOwner = b;
              this.ballLastActor = b;
              this.ballPickupLock = 0.42;
              a.stunTimer = Math.max(a.stunTimer, b.slideTimer > 0 ? 0.75 : 0.35);
              if (b.team === 'player') this.stats.steals++;
              soundEngine.playSteal();
            } else if (this.ballOwner === b && (a.dashTimer > 0 || a.slideTimer > 0 || Math.random() < stealChance)) {
              this.ballOwner = a;
              this.ballLastActor = a;
              this.ballPickupLock = 0.42;
              b.stunTimer = Math.max(b.stunTimer, a.slideTimer > 0 ? 0.75 : 0.35);
              if (a.team === 'player') this.stats.steals++;
              soundEngine.playSteal();
            }
          }
        }
      }
    }
  }

  private dismissHazard(withBurst: boolean): void {
    if (this.hazard.active && withBurst) {
      this.spawnParticles(this.hazard.x, 1.0, this.hazard.z, this.hazard.color, 20, 5.8, 1.1);
    }
    this.hazard.active = false;
    this.hazard.carryingBall = false;
    this.hazard.carryTimer = 0;
    if (this.hazardVisuals) {
      this.hazardVisuals.impGroup.visible = false;
      this.hazardVisuals.wispGroup.visible = false;
      this.hazardVisuals.spellGroup.visible = false;
    }
  }

  private spawnRandomHazard(): void {
    const types: FieldHazardType[] = [
      'ball_snatcher_monster',
      'distraction_wisp',
      'chaos_spell',
    ];
    const picked = types[Math.floor(Math.random() * types.length)];
    const sideSign = Math.random() < 0.5 ? -1 : 1;

    this.hazard.active = true;
    this.hazard.type = picked;
    this.hazard.carryingBall = false;
    this.hazard.carryTimer = 0;
    this.hazard.stealCooldown = 0.5;
    this.hazard.phase = Math.random() * Math.PI * 2;

    this.hazardVisuals.impGroup.visible = false;
    this.hazardVisuals.wispGroup.visible = false;
    this.hazardVisuals.spellGroup.visible = false;

    if (picked === 'ball_snatcher_monster') {
      this.hazard.color = '#c026d3';
      this.hazard.x = (Math.random() * 2 - 1) * 10;
      this.hazard.z = sideSign * (PITCH_HALF_D - 2.2);
      this.hazard.vx = 0;
      this.hazard.vz = -sideSign * 3;
      this.hazard.yaw = Math.atan2(this.hazard.vx, this.hazard.vz);
      this.hazard.maxLife = 10.0;
      this.hazard.life = 10.0;
      this.hazard.warmupTimer = 0.45;
      this.hazardVisuals.impGroup.position.set(this.hazard.x, 0, this.hazard.z);
      this.hazardVisuals.impGroup.visible = true;
      this.bannerText = 'FOLLETTO RUBAPALLA IN CAMPO!';
    } else if (picked === 'distraction_wisp') {
      this.hazard.color = '#a855f7';
      this.hazard.x = (Math.random() * 2 - 1) * 14;
      this.hazard.z = (Math.random() * 2 - 1) * 8;
      this.hazard.vx = (Math.random() < 0.5 ? -1 : 1) * 3.6;
      this.hazard.vz = (Math.random() * 2 - 1) * 2.4;
      this.hazard.yaw = Math.atan2(this.hazard.vx, this.hazard.vz);
      this.hazard.maxLife = 9.5;
      this.hazard.life = 9.5;
      this.hazard.warmupTimer = 0.65;
      this.hazardVisuals.wispGroup.position.set(this.hazard.x, 0, this.hazard.z);
      this.hazardVisuals.wispGroup.visible = true;
      this.bannerText = 'SPETTRO IPNOTICO! ATTENTI ALLA DISTRAZIONE!';
    } else {
      this.hazard.color = '#f43f5e';
      // Place near midfield / active play zone with brief telegraph warmup
      this.hazard.x = THREE.MathUtils.clamp(
        this.ballPos.x * 0.45 + (Math.random() * 2 - 1) * 9,
        -PITCH_HALF_W + 9,
        PITCH_HALF_W - 9,
      );
      this.hazard.z = (Math.random() * 2 - 1) * (PITCH_HALF_D - 4.5);
      this.hazard.vx = (Math.random() * 2 - 1) * 2.4;
      this.hazard.vz = (Math.random() * 2 - 1) * 2.0;
      this.hazard.yaw = 0;
      this.hazard.maxLife = 8.8;
      this.hazard.life = 8.8;
      this.hazard.warmupTimer = 0.95;
      this.hazardVisuals.spellGroup.position.set(this.hazard.x, 0, this.hazard.z);
      this.hazardVisuals.spellGroup.visible = true;
      this.bannerText = 'INCANTESIMO IN CAMPO: VORTICE CAOTICO!';
    }

    this.bannerTone = 'magic';
    this.bannerTimer = 1.9;
    soundEngine.playMonsterSpawn();
    this.spawnParticles(this.hazard.x, 1.0, this.hazard.z, this.hazard.color, 22, 5.5, 1.15);
  }

  private updateFieldHazard(dt: number): void {
    if (!this.hazard.active) {
      this.hazardSpawnTimer -= dt;
      if (this.hazardSpawnTimer <= 0) {
        this.spawnRandomHazard();
      }
      return;
    }

    const h = this.hazard;
    h.life -= dt;
    h.phase += dt;
    h.warmupTimer = Math.max(0, h.warmupTimer - dt);
    h.stealCooldown = Math.max(0, h.stealCooldown - dt);

    if (h.life <= 0) {
      if (h.carryingBall) {
        this.flingBallFromMonster();
      }
      this.dismissHazard(true);
      this.hazardSpawnTimer = 15.5 + Math.random() * 6.5;
      return;
    }

    if (h.type === 'ball_snatcher_monster') {
      if (h.carryingBall) {
        h.carryTimer -= dt;
        // Zig-zag run away toward midfield before flinging the ball!
        const fleeAngle = Math.sin(h.phase * 6.5) * 1.1 + (h.x > 0 ? Math.PI : 0);
        const speed = 7.4;
        h.vx = THREE.MathUtils.damp(h.vx, Math.cos(fleeAngle) * speed, 6, dt);
        h.vz = THREE.MathUtils.damp(h.vz, Math.sin(fleeAngle) * speed, 6, dt);
        h.x = THREE.MathUtils.clamp(h.x + h.vx * dt, -PITCH_HALF_W + 3.5, PITCH_HALF_W - 3.5);
        h.z = THREE.MathUtils.clamp(h.z + h.vz * dt, -PITCH_HALF_D + 2.2, PITCH_HALF_D - 2.2);
        h.yaw = Math.atan2(h.vx, h.vz);

        if (Math.random() < 0.45) {
          this.spawnParticles(h.x, 0.7, h.z, '#e879f9', 1, 2.2, 0.75);
        }

        if (h.carryTimer <= 0) {
          this.flingBallFromMonster();
          this.dismissHazard(true);
          this.hazardSpawnTimer = 16.0 + Math.random() * 6.0;
          return;
        }
      } else {
        // Chase the ball or ball carrier
        const tx = this.ballPos.x;
        const tz = this.ballPos.z;
        const dx = tx - h.x;
        const dz = tz - h.z;
        const dist = Math.hypot(dx, dz);
        const chaseSpeed = 6.35;
        if (dist > 0.2) {
          h.vx = THREE.MathUtils.damp(h.vx, (dx / dist) * chaseSpeed, 7, dt);
          h.vz = THREE.MathUtils.damp(h.vz, (dz / dist) * chaseSpeed, 7, dt);
          h.yaw = Math.atan2(h.vx, h.vz);
        }
        h.x = THREE.MathUtils.clamp(h.x + h.vx * dt, -PITCH_HALF_W + 2.5, PITCH_HALF_W - 2.5);
        h.z = THREE.MathUtils.clamp(h.z + h.vz * dt, -PITCH_HALF_D + 1.5, PITCH_HALF_D - 1.5);

        if (h.warmupTimer <= 0 && h.stealCooldown <= 0 && dist < 1.52) {
          const carrier = this.ballOwner;
          const ballLowEnough = carrier ? carrier.y < 1.35 : this.ballPos.y < 1.55;
          if (ballLowEnough && (!carrier || carrier.role !== 'gk')) {
            if (carrier) {
              carrier.stunTimer = Math.max(carrier.stunTimer, 0.6);
              carrier.distractTimer = Math.max(carrier.distractTimer, 0.9);
              this.ballOwner = null;
            }
            h.carryingBall = true;
            h.carryTimer = 1.15;
            this.ballPickupLock = 0.25;
            soundEngine.playTrickEffect();
            this.bannerText = 'IL FOLLETTO HA RUBATO LA PALLA!';
            this.bannerTone = 'magic';
            this.bannerTimer = 1.45;
            this.spawnParticles(h.x, 0.9, h.z, '#fde047', 18, 5.2, 1.0);
          }
        }
      }
    } else if (h.type === 'distraction_wisp') {
      // Drifts in an enchanting weaving path toward nearest non-GK player
      let nearestP: PlayerEntity | null = null;
      let nearestD = Infinity;
      for (const p of this.players) {
        if (p.role === 'gk' || p.distractImmuneTimer > 0) continue;
        const d = Math.hypot(p.x - h.x, p.z - h.z);
        if (d < nearestD) {
          nearestD = d;
          nearestP = p;
        }
      }
      if (nearestP && nearestD > 0.3) {
        const dx = nearestP.x - h.x;
        const dz = nearestP.z - h.z;
        const speed = 4.25;
        const swayX = -dz / nearestD;
        const swayZ = dx / nearestD;
        const wave = Math.sin(h.phase * 3.8) * 1.6;
        h.vx = THREE.MathUtils.damp(h.vx, (dx / nearestD) * speed + swayX * wave, 4.5, dt);
        h.vz = THREE.MathUtils.damp(h.vz, (dz / nearestD) * speed + swayZ * wave, 4.5, dt);
      }
      h.x = THREE.MathUtils.clamp(h.x + h.vx * dt, -PITCH_HALF_W + 4.5, PITCH_HALF_W - 4.5);
      h.z = THREE.MathUtils.clamp(h.z + h.vz * dt, -PITCH_HALF_D + 2.2, PITCH_HALF_D - 2.2);
      h.yaw = Math.atan2(h.vx, h.vz);

      if (h.warmupTimer <= 0) {
        for (const p of this.players) {
          if (p.role === 'gk' || p.distractImmuneTimer > 0 || p.y > 1.75) continue;
          const d = Math.hypot(p.x - h.x, p.z - h.z);
          if (d < 2.65) {
            p.distractTimer = 1.65;
            p.distractImmuneTimer = 3.8;
            soundEngine.playTrickEffect();
            this.spawnParticles(p.x, 1.6, p.z, '#e879f9', 14, 4.2, 0.9);
            if (p.team === 'player' && this.players[this.activePlayerIndex] === p) {
              this.bannerText = `${p.def.name} DISTRATTA DALLO SPETTRO!`;
              this.bannerTone = 'magic';
              this.bannerTimer = 1.3;
            }
          }
        }
      }
    } else {
      // Chaos Spell Vortex: drifts gently, pulls/launches ball upward & spins nearby players
      h.x += h.vx * dt;
      h.z += h.vz * dt;
      if (h.x < -PITCH_HALF_W + 7 || h.x > PITCH_HALF_W - 7) h.vx *= -1;
      if (h.z < -PITCH_HALF_D + 3.2 || h.z > PITCH_HALF_D - 3.2) h.vz *= -1;

      if (h.warmupTimer <= 0) {
        // Players caught in the spell vortex get spun outward & distracted (jump to avoid!)
        for (const p of this.players) {
          if (p.role === 'gk' || p.y > 1.45) continue;
          const dx = p.x - h.x;
          const dz = p.z - h.z;
          const d = Math.hypot(dx, dz);
          if (d < 2.25) {
            const nx = d > 0.05 ? dx / d : 1;
            const nz = d > 0.05 ? dz / d : 0;
            p.vx = nx * 9.5;
            p.vz = nz * 9.5;
            if (p.distractImmuneTimer <= 0) {
              p.distractTimer = Math.max(p.distractTimer, 1.2);
              p.distractImmuneTimer = 2.6;
              soundEngine.playTrickEffect();
            }
            if (this.ballOwner === p && h.stealCooldown <= 0) {
              this.ballOwner = null;
              this.ballPickupLock = 0.35;
              this.ballVel.x = (Math.random() * 2 - 1) * 9.5;
              this.ballVel.z = (Math.random() * 2 - 1) * 7.5;
              this.ballVel.y = 9.2;
              h.stealCooldown = 1.2;
              this.bannerText = 'VORTICE CAOTICO! PALLA IN ARIA!';
              this.bannerTone = 'magic';
              this.bannerTimer = 1.35;
              this.spawnParticles(h.x, 1.0, h.z, '#fb7185', 18, 5.5, 1.05);
            }
          }
        }

        // Loose ball caught in vortex gets whipped upward playfully
        if (!this.ballOwner && h.stealCooldown <= 0) {
          const bDist = Math.hypot(this.ballPos.x - h.x, this.ballPos.z - h.z);
          if (bDist < 2.2 && this.ballPos.y < 2.4) {
            this.ballVel.x += (Math.random() * 2 - 1) * 7.0;
            this.ballVel.z += (Math.random() * 2 - 1) * 7.0;
            this.ballVel.y = Math.max(this.ballVel.y, 8.6);
            h.stealCooldown = 1.1;
            soundEngine.playTrickEffect();
            this.spawnParticles(this.ballPos.x, this.ballPos.y, this.ballPos.z, '#fde047', 12, 4.5, 0.9);
          }
        }
      }
    }
  }

  private flingBallFromMonster(): void {
    const h = this.hazard;
    h.carryingBall = false;
    this.ballOwner = null;
    this.ballPickupLock = 0.25;
    const ang = Math.random() * Math.PI * 2;
    this.ballVel.x = Math.cos(ang) * 11.5;
    this.ballVel.z = Math.sin(ang) * 9.5;
    this.ballVel.y = 7.4;
    soundEngine.playKick(1.1);
    this.spawnParticles(this.ballPos.x, 0.9, this.ballPos.z, '#fde047', 16, 5.0, 1.0);
  }

  private updateBall(dt: number): void {
    const safeDt = Math.max(0.0005, dt);

    if (this.ballMagnetTimer > 0) {
      this.ballMagnetTimer = Math.max(0, this.ballMagnetTimer - dt);
      if (this.ballMagnetTimer === 0) {
        this.ballMagnetTarget = null;
      }
    }

    if (
      this.hazard.active &&
      this.hazard.type === 'ball_snatcher_monster' &&
      this.hazard.carryingBall
    ) {
      this.ballMagnetTarget = null;
      this.ballMagnetTimer = 0;
      const h = this.hazard;
      const targetX = h.x + Math.sin(h.yaw) * 0.85;
      const targetZ = h.z + Math.cos(h.yaw) * 0.85;
      const targetY = BALL_RADIUS + 0.32 + Math.abs(Math.sin(h.phase * 10)) * 0.22;

      const prevX = this.ballPos.x;
      const prevY = this.ballPos.y;
      const prevZ = this.ballPos.z;
      const dx = targetX - prevX;
      const dy = targetY - prevY;
      const dz = targetZ - prevZ;
      const dist = Math.hypot(dx, dy, dz);
      const maxStep = 22.0 * dt;
      if (dist > maxStep && dist > 0.001) {
        const ratio = maxStep / dist;
        this.ballPos.x = prevX + dx * ratio;
        this.ballPos.y = prevY + dy * ratio;
        this.ballPos.z = prevZ + dz * ratio;
      } else {
        this.ballPos.x = THREE.MathUtils.damp(prevX, targetX, 24, dt);
        this.ballPos.y = THREE.MathUtils.damp(prevY, targetY, 24, dt);
        this.ballPos.z = THREE.MathUtils.damp(prevZ, targetZ, 24, dt);
      }
      this.ballVel.x = (this.ballPos.x - prevX) / safeDt;
      this.ballVel.y = (this.ballPos.y - prevY) / safeDt;
      this.ballVel.z = (this.ballPos.z - prevZ) / safeDt;
      this.ballMesh.rotation.z -= (this.ballPos.x - prevX) * 2.1;
      this.ballMesh.rotation.x += (this.ballPos.z - prevZ) * 2.1;
    } else if (this.ballOwner) {
      this.ballMagnetTarget = null;
      this.ballMagnetTimer = 0;
      const owner = this.ballOwner;
      const fwdX = Math.sin(owner.yaw);
      const fwdZ = Math.cos(owner.yaw);
      const ownerSpeed = Math.hypot(owner.vx, owner.vz);

      let targetX: number;
      let targetY: number;
      let targetZ: number;
      if (owner.role === 'gk') {
        // Goalkeeper securely cradles the ball in both hands at chest height
        targetX = owner.x + fwdX * 0.56;
        targetZ = owner.z + fwdZ * 0.56;
        targetY = owner.y + 1.08;
      } else {
        // Subtle natural foot-dribble touch oscillation ahead of cleats
        if (ownerSpeed > 0.6 && owner.y <= 0.08) {
          this.ballDribblePhase += dt * (ownerSpeed * 1.9);
        }
        const dribbleLead = 0.68 + Math.max(0, Math.sin(this.ballDribblePhase)) * Math.min(0.22, ownerSpeed * 0.025);
        targetX = owner.x + fwdX * dribbleLead;
        targetZ = owner.z + fwdZ * dribbleLead;
        targetY = owner.y > 0.05 ? owner.y + BALL_RADIUS + 0.14 : BALL_RADIUS;
      }

      const prevX = this.ballPos.x;
      const prevY = this.ballPos.y;
      const prevZ = this.ballPos.z;

      // Continuous spring-damped carry capped at realistic physical speed so steals/catches NEVER teleport!
      const dx = targetX - prevX;
      const dy = targetY - prevY;
      const dz = targetZ - prevZ;
      const dist = Math.hypot(dx, dy, dz);
      const maxCarryApproach = Math.max(20.0, ownerSpeed + 13.5) * dt;

      if (dist > maxCarryApproach && dist > 0.001) {
        const s = maxCarryApproach / dist;
        this.ballPos.x = prevX + dx * s;
        this.ballPos.y = prevY + dy * s;
        this.ballPos.z = prevZ + dz * s;
      } else {
        const carryLambda = owner.role === 'gk' ? 18 : 24;
        this.ballPos.x = THREE.MathUtils.damp(prevX, targetX, carryLambda, dt);
        this.ballPos.y = THREE.MathUtils.damp(prevY, targetY, carryLambda, dt);
        this.ballPos.z = THREE.MathUtils.damp(prevZ, targetZ, carryLambda, dt);
      }

      // Clamp gently inside pitch turf bounds while carried
      this.ballPos.y = Math.max(BALL_RADIUS, this.ballPos.y);

      const moveX = this.ballPos.x - prevX;
      const moveY = this.ballPos.y - prevY;
      const moveZ = this.ballPos.z - prevZ;
      this.ballVel.x = THREE.MathUtils.damp(this.ballVel.x, moveX / safeDt, 18, dt);
      this.ballVel.y = THREE.MathUtils.damp(this.ballVel.y, moveY / safeDt, 18, dt);
      this.ballVel.z = THREE.MathUtils.damp(this.ballVel.z, moveZ / safeDt, 18, dt);

      // Physical rolling spin directly derived from actual continuous travel distance (1 / BALL_RADIUS)
      this.ballMesh.rotation.z -= moveX / BALL_RADIUS;
      this.ballMesh.rotation.x += moveZ / BALL_RADIUS;

      // Solid goalkeeper barrier even against dribbled/carried balls so a dribbler can NEVER poke the ball through the GK
      if (owner.role !== 'gk') {
        for (let i = 0; i < this.players.length; i++) {
          const gk = this.players[i];
          if (gk.role !== 'gk' || gk.team === owner.team) continue;
          if (this.ballPickupLock > 0 && this.ballLastActor === gk) continue;

          const bDx = this.ballPos.x - gk.x;
          const bDz = this.ballPos.z - gk.z;
          const bDist = Math.hypot(bDx, bDz);
          const inGkBodyY = this.ballPos.y >= gk.y - 0.15 && this.ballPos.y <= gk.y + 1.96;

          if (bDist < 1.02 && inGkBodyY) {
            const frontDir = gk.team === 'player' ? 1 : -1;
            const nx = bDist > 0.001 ? bDx / bDist : frontDir;
            const nz = bDist > 0.001 ? bDz / bDist : 0;

            if (gk.stunTimer <= 0) {
              // Active goalkeeper immediately smothers or blocks the ball cleanly
              this.ballOwner = gk;
              this.ballLastActor = gk;
              this.ballMagicShotTimer = 0;
              this.ballPickupLock = 0.36;
              gk.gkHoldTimer = 0.48;
              gk.gkAction = 'none';
              gk.gkActionTimer = 0;
              owner.stunTimer = Math.max(owner.stunTimer, 0.48);
              owner.vx = frontDir * 4.2;
              owner.vz = nz * 2.4;
              soundEngine.playSave(false);
              this.spawnParticles(this.ballPos.x, Math.max(0.6, this.ballPos.y), this.ballPos.z, '#38bdf8', 14, 4.6, 0.92);
            } else {
              // Even when stunned, the goalkeeper's body is solid — deflect the ball physically outward
              this.ballOwner = null;
              this.ballLastActor = gk;
              this.ballPickupLock = 0.18;
              this.ballPos.x = gk.x + nx * 1.04;
              this.ballPos.z = gk.z + nz * 1.04;
              const bounceSpd = Math.max(6.2, ownerSpeed * 0.85);
              this.ballVel.x = (nx * 0.72 + frontDir * 0.28) * bounceSpd;
              this.ballVel.z = nz * bounceSpd + (Math.random() - 0.5) * 1.6;
              this.ballVel.y = Math.max(2.2, this.ballVel.y * 0.4 + 2.4);
              soundEngine.playBounce(0.55);
              this.spawnParticles(this.ballPos.x, this.ballPos.y, this.ballPos.z, '#e0f2fe', 10, 3.8, 0.8);
            }
            break;
          }
        }
      }
    } else {
      // Smooth magnetic tractor pull when magnet_ball or techno_warp is active
      if (this.ballMagnetTarget && this.ballMagnetTimer > 0) {
        const target = this.ballMagnetTarget;
        const tX = target.x + Math.sin(target.yaw) * 0.65;
        const tY = target.y + BALL_RADIUS + 0.15;
        const tZ = target.z + Math.cos(target.yaw) * 0.65;
        const mx = tX - this.ballPos.x;
        const my = tY - this.ballPos.y;
        const mz = tZ - this.ballPos.z;
        const mDist = Math.hypot(mx, my, mz);
        if (mDist > 0.05) {
          const pullSpeed = THREE.MathUtils.clamp(12.5 + mDist * 1.15, 13.0, 23.0);
          this.ballVel.x = THREE.MathUtils.damp(this.ballVel.x, (mx / mDist) * pullSpeed, 10, dt);
          this.ballVel.y = THREE.MathUtils.damp(this.ballVel.y, (my / mDist) * pullSpeed + 1.4, 8, dt);
          this.ballVel.z = THREE.MathUtils.damp(this.ballVel.z, (mz / mDist) * pullSpeed, 10, dt);
          if (Math.random() < 0.55) {
            this.spawnParticles(this.ballPos.x, this.ballPos.y, this.ballPos.z, '#34d399', 1, 1.8, 0.65);
          }
        }
      }

      // Micro-substepped integration guarantees smooth continuous arcs & specular bounces with zero wall-snapping
      const curSpeed = Math.hypot(this.ballVel.x, this.ballVel.y, this.ballVel.z);
      const substeps = Math.max(1, Math.min(4, Math.ceil((curSpeed * dt) / 0.36)));
      const subDt = dt / substeps;
      const gravity = 20 * this.stadium.gravityScale;
      const drag = Math.exp(-1.15 * subDt);
      let scoredGoal = false;

      for (let step = 0; step < substeps; step++) {
        const prevBallX = this.ballPos.x;
        const prevBallY = this.ballPos.y;
        const prevBallZ = this.ballPos.z;

        this.ballVel.y -= gravity * subDt;
        this.ballPos.x += this.ballVel.x * subDt;
        this.ballPos.y += this.ballVel.y * subDt;
        this.ballPos.z += this.ballVel.z * subDt;

        // Continuous ground bounce reflection
        if (this.ballPos.y < BALL_RADIUS) {
          this.ballPos.y = BALL_RADIUS + (BALL_RADIUS - this.ballPos.y) * 0.45;
          if (Math.abs(this.ballVel.y) > 1.8) {
            soundEngine.playBounce(Math.abs(this.ballVel.y) * 0.14);
            this.ballVel.y = Math.abs(this.ballVel.y) * 0.56;
          } else {
            this.ballPos.y = BALL_RADIUS;
            this.ballVel.y = 0;
          }
        }

        this.ballVel.x *= drag;
        this.ballVel.z *= drag;

        // Physical rolling spin matching exact step displacement
        this.ballMesh.rotation.z -= (this.ballPos.x - prevBallX) / BALL_RADIUS;
        this.ballMesh.rotation.x += (this.ballPos.z - prevBallZ) / BALL_RADIUS;

        // Continuous sideline specular reflection
        const zLimit = PITCH_HALF_D - BALL_RADIUS;
        if (this.ballPos.z < -zLimit) {
          this.ballPos.z = -zLimit + (-zLimit - this.ballPos.z) * 0.82;
          soundEngine.playBounce(Math.abs(this.ballVel.z) * 0.08);
          this.ballVel.z = Math.abs(this.ballVel.z) * 0.82;
        } else if (this.ballPos.z > zLimit) {
          this.ballPos.z = zLimit - (this.ballPos.z - zLimit) * 0.82;
          soundEngine.playBounce(Math.abs(this.ballVel.z) * 0.08);
          this.ballVel.z = -Math.abs(this.ballVel.z) * 0.82;
        }

        // Check goalkeeper solid collision & interception FIRST (never skipped by shot ballPickupLock!),
        // then field player interception along the continuous micro-segment BEFORE goal-line scoring.
        const segDx = this.ballPos.x - prevBallX;
        const segDz = this.ballPos.z - prevBallZ;
        const segLenSq = segDx * segDx + segDz * segDz;
        const curBallSpeed = Math.hypot(this.ballVel.x, this.ballVel.z);
        let gkHandledBall = false;

        // Pass 1: Goalkeepers (always physically solid — never phased through by shots, rebounds, or stun)
        for (let i = 0; i < this.players.length; i++) {
          const p = this.players[i];
          if (p.role !== 'gk') continue;
          // Only ignore the GK who *just* threw/punched/parried/deflected the ball on this lock window
          if (this.ballPickupLock > 0 && this.ballLastActor === p) continue;

          let t = 1;
          if (segLenSq > 0.0001) {
            t = THREE.MathUtils.clamp(
              ((p.x - prevBallX) * segDx + (p.z - prevBallZ) * segDz) / segLenSq,
              0,
              1,
            );
          }
          const nearX = prevBallX + segDx * t;
          const nearY = prevBallY + (this.ballPos.y - prevBallY) * t;
          const nearZ = prevBallZ + segDz * t;

          const frontDir = p.team === 'player' ? 1 : -1;
          const dist = Math.hypot(p.x - nearX, p.z - nearZ);

          // Even if stunned, the goalkeeper's body capsule remains completely solid and deflects the ball!
          if (p.stunTimer > 0) {
            const solidBodyRadius = 0.96;
            const inBodyY = nearY >= p.y - 0.12 && nearY <= p.y + 1.94;
            if (dist < solidBodyRadius && inBodyY) {
              const outDx = nearX - p.x;
              const outDz = nearZ - p.z;
              const outLen = Math.hypot(outDx, outDz);
              const nx = outLen > 0.001 ? outDx / outLen : frontDir;
              const nz = outLen > 0.001 ? outDz / outLen : 0;

              this.ballPos.x = p.x + nx * (solidBodyRadius + 0.04);
              this.ballPos.y = Math.max(BALL_RADIUS, nearY);
              this.ballPos.z = p.z + nz * (solidBodyRadius + 0.04);

              const deflectSpeed = Math.max(5.8, Math.min(13.5, curBallSpeed * 0.52));
              this.ballVel.x = (nx * 0.65 + frontDir * 0.35) * deflectSpeed;
              this.ballVel.z = nz * deflectSpeed + (Math.random() - 0.5) * 2.2;
              this.ballVel.y = Math.max(2.6, Math.abs(this.ballVel.y) * 0.45 + 2.4);
              this.ballMagicShotTimer = 0;
              this.ballMagnetTarget = null;
              this.ballMagnetTimer = 0;
              this.ballLastActor = p;
              this.ballPickupLock = 0.16;
              soundEngine.playBounce(Math.min(1, curBallSpeed * 0.055));
              this.spawnParticles(this.ballPos.x, this.ballPos.y, this.ballPos.z, '#e0f2fe', 12, 4.4, 0.85);
              gkHandledBall = true;
              break;
            }
            continue;
          }

          const isDivingGk = p.diveTimer > 0 || p.gkAction === 'smother';
          const isPunchingGk = p.gkAction === 'punch' && p.gkActionTimer > 0;
          const maxVertReach = isDivingGk || isPunchingGk ? 3.05 : 2.52;
          const verticalDiff = Math.abs(nearY - (p.y + 0.96));
          if (verticalDiff > maxVertReach || nearY < p.y - 0.18) continue;

          const reach = isDivingGk ? 2.35 : isPunchingGk ? 2.18 : 1.72;
          if (dist < reach) {
            // Position the ball cleanly at the exact continuous contact point along this micro-segment
            this.ballPos.x = nearX;
            this.ballPos.y = Math.max(BALL_RADIUS, nearY);
            this.ballPos.z = nearZ;

            const isRealShot = curBallSpeed > 8.5 || this.ballMagicShotTimer > 0;
            const isMagicBlast = this.ballMagicShotTimer > 0;

            // Aerial Box Punch-Out clears high crosses & lobs cleanly from exact contact point
            if (isPunchingGk || (nearY > 1.85 && p.y > 0.35)) {
              const clearSide = Math.abs(nearZ) > 0.4 ? Math.sign(nearZ) : (Math.random() < 0.5 ? -1 : 1);
              this.ballVel.x = frontDir * (14.5 + Math.random() * 3.8);
              this.ballVel.z = clearSide * (5.2 + Math.random() * 3.4);
              this.ballVel.y = 6.2 + Math.random() * 2.2;
              this.ballMagicShotTimer = 0;
              this.ballMagnetTarget = null;
              this.ballMagnetTimer = 0;
              this.ballLastActor = p;
              this.ballPickupLock = 0.28;
              this.ballOwner = null;
              p.gkAction = 'punch';
              p.gkActionTimer = 0.38;
              p.gkActionMaxTime = 0.38;
              soundEngine.playSave(true);
              this.spawnParticles(nearX, nearY, nearZ, '#fde047', 22, 6.5, 1.05);
              this.bannerText = `USCITA DI PUGNO DI ${p.def.name.toUpperCase()}!`;
              this.bannerTone = 'magic';
              this.bannerTimer = 1.25;
              gkHandledBall = true;
              break;
            }

            // Magic shot fingertip graze: ONLY possible at outer outstretched fingertip edge (dist >= 1.24),
            // NEVER through the goalkeeper's solid core torso/body (dist < 1.24 is always blocked!).
            const aiScale = this.getTournamentAiScale();
            const baseBreak =
              this.config.difficulty === 'leggenda'
                ? 0.14
                : this.config.difficulty === 'incantatore'
                ? 0.2
                : 0.26;
            const magicBreakChance =
              p.team === 'ai'
                ? Math.max(0.07, baseBreak / aiScale.gkReflexMult)
                : baseBreak;
            if (isMagicBlast && dist >= 1.24 && Math.random() < magicBreakChance) {
              const edgeSign = Math.abs(nearZ - p.z) > 0.1 ? Math.sign(nearZ - p.z) : (Math.random() < 0.5 ? -1 : 1);
              this.ballVel.x *= 0.8;
              this.ballVel.z += edgeSign * 2.6;
              this.ballVel.y = Math.max(this.ballVel.y, 2.5);
              this.ballLastActor = p;
              this.ballPickupLock = 0.22;
              soundEngine.playSave(false);
              this.spawnParticles(nearX, nearY, nearZ, '#fde047', 14, 5.0, 0.92);
              gkHandledBall = true;
              break;
            }

            const shouldParry =
              isMagicBlast || curBallSpeed > 15.2 || (p.diveTimer > 0 && dist > 1.12);

            if (shouldParry) {
              const sideSign =
                Math.abs(nearZ) > 0.35
                  ? Math.sign(nearZ)
                  : p.diveDirZ || (Math.random() < 0.5 ? -1 : 1);
              // Keep parried ball cleanly on the front surface of the keeper so it bounces visibly outward
              if ((this.ballPos.x - p.x) * frontDir < 0.55) {
                this.ballPos.x = p.x + frontDir * 0.62;
              }
              this.ballVel.x = frontDir * (7.8 + Math.min(8.8, curBallSpeed * 0.35));
              this.ballVel.z = sideSign * (6.4 + Math.random() * 3.6);
              this.ballVel.y = 4.3 + Math.random() * 2.2;
              this.ballMagicShotTimer = 0;
              this.ballMagnetTarget = null;
              this.ballMagnetTimer = 0;
              this.ballLastActor = p;
              this.ballPickupLock = 0.24;
              this.ballOwner = null;
              p.kickTimer = 0.28;

              const isMiracle = p.diveTimer > 0 || isMagicBlast || curBallSpeed > 19.5;
              soundEngine.playSave(isMiracle);
              this.spawnParticles(
                this.ballPos.x,
                this.ballPos.y,
                this.ballPos.z,
                isMiracle ? '#fde047' : '#38bdf8',
                isMiracle ? 24 : 14,
                isMiracle ? 6.8 : 4.8,
                1.1,
              );
              if (isMiracle) {
                this.bannerText =
                  p.team === 'player'
                    ? `PARATA MIRACOLOSA DI ${p.def.name.toUpperCase()}!`
                    : `GRAN PARATA DI ${p.def.name.toUpperCase()}!`;
                this.bannerTone = 'magic';
                this.bannerTimer = 1.35;
              }
              gkHandledBall = true;
              break;
            }

            // Clean secure goalkeeper catch (damped carry glides smoothly into chest cradle!)
            this.ballOwner = p;
            this.ballLastActor = p;
            this.ballMagnetTarget = null;
            this.ballMagnetTimer = 0;
            this.ballMagicShotTimer = 0;
            p.gkHoldTimer = 0.52;
            p.gkAction = 'none';
            p.gkActionTimer = 0;
            if (isRealShot) {
              soundEngine.playSave(isDivingGk);
              this.spawnParticles(nearX, nearY, nearZ, '#38bdf8', 14, 4.6, 0.95);
              this.bannerText = `PARATA DI ${p.def.name.toUpperCase()}!`;
              this.bannerTone = 'info';
              this.bannerTimer = 1.05;
            }
            gkHandledBall = true;
            break;
          }
        }

        // Pass 2: Field players
        if (!gkHandledBall && !this.ballOwner) {
          for (let i = 0; i < this.players.length; i++) {
            const p = this.players[i];
            if (p.role === 'gk' || p.stunTimer > 0) continue;

            // During pickup lock, prevent kickoff/self/same-team immediate re-capture while still allowing opponents to block shots
            if (this.ballPickupLock > 0) {
              if (!this.ballLastActor || p === this.ballLastActor || p.team === this.ballLastActor.team) {
                continue;
              }
            }

            let t = 1;
            if (segLenSq > 0.0001) {
              t = THREE.MathUtils.clamp(
                ((p.x - prevBallX) * segDx + (p.z - prevBallZ) * segDz) / segLenSq,
                0,
                1,
              );
            }
            const nearX = prevBallX + segDx * t;
            const nearY = prevBallY + (this.ballPos.y - prevBallY) * t;
            const nearZ = prevBallZ + segDz * t;

            const verticalDiff = Math.abs(nearY - (p.y + BALL_RADIUS));
            if (verticalDiff > 1.55) continue;

            const dist = Math.hypot(p.x - nearX, p.z - nearZ);
            const reach = p.y > 0.2 ? 1.15 : 0.96;

            if (dist < reach) {
              this.ballPos.x = nearX;
              this.ballPos.y = Math.max(BALL_RADIUS, nearY);
              this.ballPos.z = nearZ;

              // High-velocity close-range shot hitting an opposing defender deflects physically
              if (this.ballPickupLock > 0 && curBallSpeed > 15.5) {
                const outDx = nearX - p.x;
                const outDz = nearZ - p.z;
                const outLen = Math.hypot(outDx, outDz);
                const nx = outLen > 0.001 ? outDx / outLen : (p.team === 'player' ? 1 : -1);
                const nz = outLen > 0.001 ? outDz / outLen : 0;
                const blockSpd = Math.min(12.5, curBallSpeed * 0.45);
                this.ballVel.x = nx * blockSpd;
                this.ballVel.z = nz * blockSpd + (Math.random() - 0.5) * 3.0;
                this.ballVel.y = Math.max(2.8, Math.abs(this.ballVel.y) * 0.4 + 2.2);
                this.ballMagicShotTimer = 0;
                this.ballLastActor = p;
                this.ballPickupLock = 0.16;
                soundEngine.playBounce(0.65);
                this.spawnParticles(nearX, nearY, nearZ, '#e0f2fe', 10, 4.2, 0.85);
                break;
              }

              // Field player control (smooth damped pull to feet)
              this.ballOwner = p;
              this.ballLastActor = p;
              this.ballMagnetTarget = null;
              this.ballMagnetTimer = 0;
              if (p.team === 'player') {
                this.activePlayerIndex = i;
              }
              break;
            }
          }
        }

        if (this.ballOwner || gkHandledBall) {
          if (this.ballOwner) break;
        }

        const inGoalMouthZ = Math.abs(this.ballPos.z) < GOAL_HALF_W - BALL_RADIUS * 0.35;
        const inGoalHeight = this.ballPos.y < GOAL_HEIGHT;
        const xLimit = PITCH_HALF_W - BALL_RADIUS;

        if (this.ballPos.x > PITCH_HALF_W + BALL_RADIUS) {
          if (inGoalMouthZ && inGoalHeight) {
            this.scoreGoal('player');
            scoredGoal = true;
            break;
          }
          this.ballPos.x = xLimit - Math.min(0.6, (this.ballPos.x - xLimit) * 0.55);
          soundEngine.playBounce(Math.abs(this.ballVel.x) * 0.08);
          this.ballVel.x = -Math.abs(this.ballVel.x) * 0.78;
        } else if (this.ballPos.x < -PITCH_HALF_W - BALL_RADIUS) {
          if (inGoalMouthZ && inGoalHeight) {
            this.scoreGoal('ai');
            scoredGoal = true;
            break;
          }
          this.ballPos.x = -xLimit + Math.min(0.6, (-xLimit - this.ballPos.x) * 0.55);
          soundEngine.playBounce(Math.abs(this.ballVel.x) * 0.08);
          this.ballVel.x = Math.abs(this.ballVel.x) * 0.78;
        }
      }

      if (scoredGoal) return;

      if (this.ballMagicShotTimer > 0) {
        this.spawnParticles(
          this.ballPos.x,
          this.ballPos.y,
          this.ballPos.z,
          '#' + this.ballMagicColor.getHexString(),
          1,
          1.4,
          0.95,
        );
      }
    }

    this.ballGroup.position.set(this.ballPos.x, this.ballPos.y, this.ballPos.z);
    const heightScale = THREE.MathUtils.clamp(1 - (this.ballPos.y - BALL_RADIUS) * 0.14, 0.38, 1);
    this.ballShadow.position.set(this.ballPos.x, 0.025, this.ballPos.z);
    this.ballShadow.scale.setScalar(heightScale);
  }

  private scoreGoal(scoringTeam: 'player' | 'ai'): void {
    this.goalPauseTimer = 1.38;
    this.goalPostRecordTimer = 0.56;
    this.ballOwner = null;
    this.ballMagnetTarget = null;
    this.ballMagnetTimer = 0;
    this.ballVel.x *= 0.28;
    this.ballVel.z *= 0.25;
    this.lastGoalTeam = scoringTeam;
    this.lastGoalBallZ = this.ballPos.z;
    this.lastGoalWasGoldenGoal = this.isGoldenGoal;

    const goalX = scoringTeam === 'player' ? PITCH_HALF_W : -PITCH_HALF_W;
    const isMagicGoal =
      this.ballMagicShotTimer > 0 || (this.lastShotTeam === scoringTeam && this.lastShotWasMagic);
    const isAerialGoal =
      (this.lastShotTeam === scoringTeam && this.lastShotWasAirborne) || this.ballPos.y > 1.55;
    const isTopCornerOrRocket =
      (Math.abs(this.ballPos.z) > 2.05 && this.ballPos.y > 1.2) ||
      (this.lastShotTeam === scoringTeam && (this.lastShotSpeed > 23.5 || this.lastShotDist > 16.5));
    const isTeamCombo = this.lastPassTimer > 0 && this.lastPassTeam === scoringTeam;

    let title = scoringTeam === 'player' ? 'SUPER GOL!' : 'GOL AVVERSARIO!';
    let subtitle = 'Esplosione in curva!';
    let fxColorHex = scoringTeam === 'player' ? this.config.kitPrimary : '#a855f7';
    let isSpecial = false;

    if (this.isGoldenGoal) {
      title = scoringTeam === 'player' ? 'GOLDEN GOAL DECISIVO!' : 'GOLDEN GOAL AVVERSARIO!';
      subtitle = 'Colpo finale da leggenda!';
      fxColorHex = '#fde047';
      isSpecial = true;
    } else if (isMagicGoal) {
      title = 'SUPERNOVA MAGICA!';
      subtitle = 'Tiro incantato imprendibile';
      fxColorHex = '#fde047';
      isSpecial = true;
    } else if (isAerialGoal) {
      title = 'GOL AL VOLO CELESTE!';
      subtitle = 'Conclusione aerea spettacolare';
      fxColorHex = '#38bdf8';
      isSpecial = true;
    } else if (isTopCornerOrRocket) {
      title = "BOLIDE ALL'INCROCIO!";
      subtitle = this.lastShotDist > 16.5 ? 'Siluro dalla distanza!' : 'Sotto la traversa!';
      fxColorHex = '#fb923c';
      isSpecial = true;
    } else if (isTeamCombo) {
      title = 'AZIONE PERFETTA!';
      subtitle = 'Assist filtrante al bacio';
      fxColorHex = '#34d399';
      isSpecial = true;
    }

    this.specialGoalTitle = title;
    this.specialGoalSubtitle = subtitle;

    if (scoringTeam === 'player') {
      this.stats.playerScore++;
      if (isMagicGoal) {
        this.stats.magicGoals++;
      }
      this.bannerText = title;
      this.bannerTone = 'goal_player';
      this.playerMagicCharge = Math.min(100, this.playerMagicCharge + (isSpecial ? 32 : 25));
      soundEngine.playSpecialGoalFanfare(true, isSpecial);
      this.spawnParticles(goalX, 1.65, this.ballPos.z * 0.4, fxColorHex, isSpecial ? 46 : 32, 9.6, 1.45);
    } else {
      this.stats.aiScore++;
      this.bannerText = title;
      this.bannerTone = 'goal_ai';
      this.playerMagicCharge = Math.min(100, this.playerMagicCharge + 35);
      soundEngine.playSpecialGoalFanfare(false, isSpecial);
      this.spawnParticles(goalX, 1.65, this.ballPos.z * 0.4, fxColorHex, isSpecial ? 38 : 28, 8.8, 1.35);
    }

    // Fire 3D confetti cannons BEHIND the scored goal net + activate special goal light pillar!
    this.triggerGoalCelebrationFX(scoringTeam, fxColorHex, isSpecial);
    this.spawnGoalConfettiBehindNet(scoringTeam, fxColorHex);
    this.bannerTimer = 2.6;
    this.emitHud();
  }

  private triggerGoalCelebrationFX(
    scoringTeam: 'player' | 'ai',
    colorHex: string,
    isSpecial: boolean,
  ): void {
    const goalX = scoringTeam === 'player' ? PITCH_HALF_W + 0.35 : -PITCH_HALF_W - 0.35;
    this.goalFxGroup.position.set(goalX, 0, this.lastGoalBallZ * 0.35);
    this.goalFxColor.set(colorHex);
    (this.goalBeamOuter.material as THREE.MeshBasicMaterial).color.copy(this.goalFxColor);
    (this.goalShockRingA.material as THREE.MeshBasicMaterial).color.copy(this.goalFxColor);
    this.goalFlashLight.color.copy(this.goalFxColor);
    this.goalFxMaxTime = isSpecial ? 2.1 : 1.45;
    this.goalFxTimer = this.goalFxMaxTime;
    this.goalFxGroup.visible = true;
  }

  private spawnGoalConfettiBehindNet(scoringTeam: 'player' | 'ai', accentHex: string): void {
    const sign = scoringTeam === 'player' ? 1 : -1;
    // Twin cannons positioned right behind the goal posts + center back-net mortar
    const cannonX = sign * (PITCH_HALF_W + GOAL_DEPTH + 0.55);
    const cannonZs = [-GOAL_HALF_W * 0.72, 0, GOAL_HALF_W * 0.72];
    const teamColor = scoringTeam === 'player' ? this.config.kitPrimary : '#a855f7';

    for (let i = 0; i < CONFETTI_POOL_SIZE; i++) {
      const c = this.confettiPool[i];
      const cz = cannonZs[i % 3];
      const spreadAngle = (Math.random() - 0.5) * 1.65;
      const forwardPush = -sign * (2.2 + Math.random() * 6.8);
      c.active = true;
      c.x = cannonX + (Math.random() - 0.5) * 0.6;
      c.y = 0.55 + Math.random() * 0.5;
      c.z = cz + (Math.random() - 0.5) * 0.8;
      c.vx = forwardPush + Math.cos(spreadAngle) * (Math.random() - 0.5) * 4.5;
      c.vy = 8.5 + Math.random() * 9.5;
      c.vz = Math.sin(spreadAngle) * (4.0 + Math.random() * 6.5);
      c.rx = Math.random() * Math.PI * 2;
      c.ry = Math.random() * Math.PI * 2;
      c.rz = Math.random() * Math.PI * 2;
      c.vrx = (Math.random() - 0.5) * 12;
      c.vry = (Math.random() - 0.5) * 12;
      c.vrz = (Math.random() - 0.5) * 12;
      c.maxLife = 2.8 + Math.random() * 2.2;
      c.life = c.maxLife;
      c.scaleX = 0.75 + Math.random() * 0.9;
      c.scaleY = 0.75 + Math.random() * 0.85;
      c.swayPhase = Math.random() * Math.PI * 2;

      const palettePick = i % 10;
      if (palettePick === 0) c.color.set(teamColor);
      else if (palettePick === 1) c.color.set(accentHex);
      else c.color.set(CONFETTI_PALETTE[i % CONFETTI_PALETTE.length]);
    }
    this.confettiInstanced.visible = true;
  }

  private updateConfetti(dt: number): void {
    let anyActive = false;
    for (let i = 0; i < CONFETTI_POOL_SIZE; i++) {
      const c = this.confettiPool[i];
      if (!c.active) continue;
      anyActive = true;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        _vec3A.set(0, -50, 0);
        _scaleVec.set(0, 0, 0);
        _quat.identity();
      } else {
        // Air drag & fluttering gentle descent
        const drag = Math.exp(-1.55 * dt);
        c.vx *= drag;
        c.vz *= drag;
        c.vy = Math.max(-2.6, c.vy - 9.8 * dt);
        c.swayPhase += dt * 6.2;
        c.x += (c.vx + Math.sin(c.swayPhase) * 0.9) * dt;
        c.z += (c.vz + Math.cos(c.swayPhase * 0.85) * 0.9) * dt;
        c.y += c.vy * dt;

        if (c.y <= 0.05) {
          c.y = 0.05;
          c.vx *= 0.6;
          c.vz *= 0.6;
          c.vy = 0;
          c.vrx *= 0.4;
          c.vry *= 0.4;
          c.vrz *= 0.4;
        } else {
          c.rx += c.vrx * dt;
          c.ry += c.vry * dt;
          c.rz += c.vrz * dt;
        }

        const fade = Math.min(1, c.life / 0.55);
        _vec3A.set(c.x, c.y, c.z);
        _euler.set(c.rx, c.ry, c.rz);
        _quat.setFromEuler(_euler);
        _scaleVec.set(c.scaleX * fade, c.scaleY * fade, 1);
      }
      _mat4.compose(_vec3A, _quat, _scaleVec);
      this.confettiInstanced.setMatrixAt(i, _mat4);
      this.confettiInstanced.setColorAt(i, c.color);
    }

    this.confettiInstanced.visible = anyActive;
    if (anyActive) {
      this.confettiInstanced.instanceMatrix.needsUpdate = true;
      if (this.confettiInstanced.instanceColor) {
        this.confettiInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  private updateGoalCelebrationFX(dt: number): void {
    if (this.goalFxTimer <= 0) {
      if (this.goalFxGroup.visible) {
        this.goalFxGroup.visible = false;
        this.goalFlashLight.intensity = 0;
      }
      return;
    }

    this.goalFxTimer = Math.max(0, this.goalFxTimer - dt);
    const progress = 1 - this.goalFxTimer / Math.max(0.01, this.goalFxMaxTime);
    const fade = Math.pow(1 - progress, 1.35);

    const beamScaleXZ = 0.7 + progress * 1.45;
    this.goalBeamOuter.scale.set(beamScaleXZ, 1, beamScaleXZ);
    this.goalBeamOuter.rotation.y += dt * 3.8;
    (this.goalBeamOuter.material as THREE.MeshBasicMaterial).opacity = fade * 0.42;

    this.goalBeamInner.scale.set(0.5 + (1 - progress) * 0.9, 1, 0.5 + (1 - progress) * 0.9);
    (this.goalBeamInner.material as THREE.MeshBasicMaterial).opacity = fade * 0.65;

    const ringAScale = 1.2 + progress * 12.5;
    this.goalShockRingA.scale.set(ringAScale, ringAScale, 1);
    (this.goalShockRingA.material as THREE.MeshBasicMaterial).opacity = fade * 0.85;

    const ringBScale = 0.8 + progress * 8.5;
    this.goalShockRingB.scale.set(ringBScale, ringBScale, 1);
    this.goalShockRingB.position.y = 1.2 + progress * 4.5;
    (this.goalShockRingB.material as THREE.MeshBasicMaterial).opacity = fade * 0.72;

    this.goalFlashLight.intensity = fade * 22;
  }

  private recordReplayFrame(): void {
    if (this.replayBuffer.length === 0) return;
    const frame = this.replayBuffer[this.replayWriteIdx];
    frame.ballX = this.ballPos.x;
    frame.ballY = this.ballPos.y;
    frame.ballZ = this.ballPos.z;
    frame.ballRotX = this.ballMesh.rotation.x;
    frame.ballRotZ = this.ballMesh.rotation.z;
    frame.ballMagicActive = this.ballMagicShotTimer > 0;
    frame.ballMagicHex = this.ballMagicColor.getHex();
    frame.hazardActive = this.hazard.active;
    frame.hazardType = this.hazard.type;
    frame.hazardX = this.hazard.x;
    frame.hazardZ = this.hazard.z;
    frame.hazardYaw = this.hazard.yaw;

    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      const rig = p.rig;
      const dst = frame.players[i];
      dst.x = p.x;
      dst.y = p.y;
      dst.z = p.z;
      dst.yaw = rig.bodyPivot.rotation.y;
      dst.bodyY = rig.bodyPivot.position.y;
      dst.bodyRoll = rig.bodyPivot.rotation.z;
      dst.pelvisY = rig.pelvis.rotation.y;
      dst.pelvisZ = rig.pelvis.rotation.z;
      dst.torsoX = rig.torso.rotation.x;
      dst.torsoY = rig.torso.rotation.y;
      dst.torsoZ = rig.torso.rotation.z;
      dst.chestX = rig.chest.rotation.x;
      dst.chestY = rig.chest.rotation.y;
      dst.chestZ = rig.chest.rotation.z;
      dst.neckX = rig.neck.rotation.x;
      dst.headX = rig.headGroup.rotation.x;
      dst.headY = rig.headGroup.rotation.y;
      dst.hairX = rig.hairSwing.rotation.x;
      dst.hairZ = rig.hairSwing.rotation.z;
      dst.legLX = rig.legL.rotation.x;
      dst.legRX = rig.legR.rotation.x;
      dst.legLZ = rig.legL.rotation.z;
      dst.legRZ = rig.legR.rotation.z;
      dst.kneeLX = rig.kneeL.rotation.x;
      dst.kneeRX = rig.kneeR.rotation.x;
      dst.ankleLX = rig.ankleL.rotation.x;
      dst.ankleRX = rig.ankleR.rotation.x;
      dst.armLX = rig.armL.rotation.x;
      dst.armRX = rig.armR.rotation.x;
      dst.armLZ = rig.armL.rotation.z;
      dst.armRZ = rig.armR.rotation.z;
      dst.elbowLX = rig.elbowL.rotation.x;
      dst.elbowRX = rig.elbowR.rotation.x;
      dst.wristLX = rig.wristL.rotation.x;
      dst.wristRX = rig.wristR.rotation.x;
      dst.wingLY = rig.wingL.rotation.y;
      dst.wingRY = rig.wingR.rotation.y;
      dst.wingPitch = rig.wingL.rotation.x;
      dst.auraOpacity = (rig.auraMesh.material as THREE.MeshBasicMaterial).opacity;
      dst.shadowScale = rig.shadowMesh.scale.x;
      dst.shadowOpacity = (rig.shadowMesh.material as THREE.MeshBasicMaterial).opacity;
    }

    this.replayWriteIdx = (this.replayWriteIdx + 1) % REPLAY_BUFFER_SIZE;
    if (this.replayCount < REPLAY_BUFFER_SIZE) {
      this.replayCount++;
    }
  }

  private startGoalReplay(): void {
    const count = Math.min(this.replayCount, 210);
    if (count < 16) {
      this.afterGoalSequenceComplete();
      return;
    }

    const startRingIdx =
      (this.replayWriteIdx - count + REPLAY_BUFFER_SIZE) % REPLAY_BUFFER_SIZE;
    for (let i = 0; i < count; i++) {
      this.replayOrder[i] = (startRingIdx + i) % REPLAY_BUFFER_SIZE;
    }

    this.replayTotalFrames = count;
    // Goal crossing happened ~32 frames before the end of post-goal recording
    this.replayGoalFrameIdx = Math.max(Math.floor(count * 0.45), count - 34);
    this.replayCursor = 0;
    this.isReplay = true;
    this.replayCutIndex = -1;
    this.replayGoalBurstTriggered = false;
    this.replayCameraLabel = 'CAM TV LATERALE';
    this.replaySpeedLabel = '0.8×';
    this.trajectoryDots.visible = false;
    this.trajectoryTargetRing.visible = false;

    soundEngine.playReplayWhoosh();
    this.applyReplayFrame(0);
    this.emitHud();
  }

  private applyReplayFrame(cursor: number): void {
    const maxIdx = Math.max(0, this.replayTotalFrames - 1);
    const clamped = THREE.MathUtils.clamp(cursor, 0, maxIdx);
    const idx0 = Math.floor(clamped);
    const idx1 = Math.min(maxIdx, idx0 + 1);
    const alpha = clamped - idx0;

    const a = this.replayBuffer[this.replayOrder[idx0]];
    const b = this.replayBuffer[this.replayOrder[idx1]];

    const bx = THREE.MathUtils.lerp(a.ballX, b.ballX, alpha);
    const by = THREE.MathUtils.lerp(a.ballY, b.ballY, alpha);
    const bz = THREE.MathUtils.lerp(a.ballZ, b.ballZ, alpha);
    this.replayCurrentBallX = bx;
    this.replayCurrentBallY = by;
    this.replayCurrentBallZ = bz;

    this.ballGroup.position.set(bx, by, bz);
    this.ballMesh.rotation.x = THREE.MathUtils.lerp(a.ballRotX, b.ballRotX, alpha);
    this.ballMesh.rotation.z = THREE.MathUtils.lerp(a.ballRotZ, b.ballRotZ, alpha);
    const heightScale = THREE.MathUtils.clamp(1 - (by - BALL_RADIUS) * 0.14, 0.38, 1);
    this.ballShadow.position.set(bx, 0.025, bz);
    this.ballShadow.scale.setScalar(heightScale);

    const ballMat = this.ballMesh.material as THREE.MeshStandardMaterial;
    if (a.ballMagicActive || b.ballMagicActive) {
      ballMat.emissive.setHex(b.ballMagicHex);
      ballMat.emissiveIntensity = 1.05;
    } else {
      ballMat.emissiveIntensity = 0.25;
    }

    for (let i = 0; i < this.players.length; i++) {
      const pa = a.players[i];
      const pb = b.players[i];
      const rig = this.players[i].rig;

      const px = THREE.MathUtils.lerp(pa.x, pb.x, alpha);
      const py = THREE.MathUtils.lerp(pa.y, pb.y, alpha);
      const pz = THREE.MathUtils.lerp(pa.z, pb.z, alpha);

      rig.root.position.set(px, 0, pz);
      rig.bodyPivot.rotation.y = lerpAngle(pa.yaw, pb.yaw, alpha);
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(pa.bodyY, pb.bodyY, alpha);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(pa.bodyRoll, pb.bodyRoll, alpha);
      rig.pelvis.rotation.y = THREE.MathUtils.lerp(pa.pelvisY, pb.pelvisY, alpha);
      rig.pelvis.rotation.z = THREE.MathUtils.lerp(pa.pelvisZ, pb.pelvisZ, alpha);
      rig.torso.rotation.x = THREE.MathUtils.lerp(pa.torsoX, pb.torsoX, alpha);
      rig.torso.rotation.y = THREE.MathUtils.lerp(pa.torsoY, pb.torsoY, alpha);
      rig.torso.rotation.z = THREE.MathUtils.lerp(pa.torsoZ, pb.torsoZ, alpha);
      rig.chest.rotation.x = THREE.MathUtils.lerp(pa.chestX, pb.chestX, alpha);
      rig.chest.rotation.y = THREE.MathUtils.lerp(pa.chestY, pb.chestY, alpha);
      rig.chest.rotation.z = THREE.MathUtils.lerp(pa.chestZ, pb.chestZ, alpha);
      rig.neck.rotation.x = THREE.MathUtils.lerp(pa.neckX, pb.neckX, alpha);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(pa.headX, pb.headX, alpha);
      rig.headGroup.rotation.y = THREE.MathUtils.lerp(pa.headY, pb.headY, alpha);
      rig.hairSwing.rotation.x = THREE.MathUtils.lerp(pa.hairX, pb.hairX, alpha);
      rig.hairSwing.rotation.z = THREE.MathUtils.lerp(pa.hairZ, pb.hairZ, alpha);
      rig.legL.rotation.x = THREE.MathUtils.lerp(pa.legLX, pb.legLX, alpha);
      rig.legR.rotation.x = THREE.MathUtils.lerp(pa.legRX, pb.legRX, alpha);
      rig.legL.rotation.z = THREE.MathUtils.lerp(pa.legLZ, pb.legLZ, alpha);
      rig.legR.rotation.z = THREE.MathUtils.lerp(pa.legRZ, pb.legRZ, alpha);
      rig.kneeL.rotation.x = THREE.MathUtils.lerp(pa.kneeLX, pb.kneeLX, alpha);
      rig.kneeR.rotation.x = THREE.MathUtils.lerp(pa.kneeRX, pb.kneeRX, alpha);
      rig.ankleL.rotation.x = THREE.MathUtils.lerp(pa.ankleLX, pb.ankleLX, alpha);
      rig.ankleR.rotation.x = THREE.MathUtils.lerp(pa.ankleRX, pb.ankleRX, alpha);
      rig.armL.rotation.x = THREE.MathUtils.lerp(pa.armLX, pb.armLX, alpha);
      rig.armR.rotation.x = THREE.MathUtils.lerp(pa.armRX, pb.armRX, alpha);
      rig.armL.rotation.z = THREE.MathUtils.lerp(pa.armLZ, pb.armLZ, alpha);
      rig.armR.rotation.z = THREE.MathUtils.lerp(pa.armRZ, pb.armRZ, alpha);
      rig.elbowL.rotation.x = THREE.MathUtils.lerp(pa.elbowLX, pb.elbowLX, alpha);
      rig.elbowR.rotation.x = THREE.MathUtils.lerp(pa.elbowRX, pb.elbowRX, alpha);
      rig.wristL.rotation.x = THREE.MathUtils.lerp(pa.wristLX, pb.wristLX, alpha);
      rig.wristR.rotation.x = THREE.MathUtils.lerp(pa.wristRX, pb.wristRX, alpha);
      rig.wingL.rotation.y = THREE.MathUtils.lerp(pa.wingLY, pb.wingLY, alpha);
      rig.wingR.rotation.y = THREE.MathUtils.lerp(pa.wingRY, pb.wingRY, alpha);
      const wp = THREE.MathUtils.lerp(pa.wingPitch, pb.wingPitch, alpha);
      rig.wingL.rotation.x = wp;
      rig.wingR.rotation.x = wp;

      // Hide ground selection ring during TV replay for maximum realism
      (rig.ringMesh.material as THREE.MeshBasicMaterial).opacity = 0;
      rig.shadowMesh.scale.setScalar(THREE.MathUtils.lerp(pa.shadowScale, pb.shadowScale, alpha));
      (rig.shadowMesh.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp(
        pa.shadowOpacity,
        pb.shadowOpacity,
        alpha,
      );
      (rig.auraMesh.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp(
        pa.auraOpacity,
        pb.auraOpacity,
        alpha,
      );
      rig.auraMesh.position.y = py + 0.95;
    }

    // Sync field hazard visuals during replay
    const v = this.hazardVisuals;
    v.impGroup.visible = a.hazardActive && a.hazardType === 'ball_snatcher_monster';
    v.wispGroup.visible = a.hazardActive && a.hazardType === 'distraction_wisp';
    v.spellGroup.visible = a.hazardActive && a.hazardType === 'chaos_spell';
    if (a.hazardActive) {
      const hx = THREE.MathUtils.lerp(a.hazardX, b.hazardX, alpha);
      const hz = THREE.MathUtils.lerp(a.hazardZ, b.hazardZ, alpha);
      v.impGroup.position.set(hx, 0, hz);
      v.wispGroup.position.set(hx, 0, hz);
      v.spellGroup.position.set(hx, 0, hz);
    }
  }

  private stepReplay(dt: number): void {
    const progress = this.replayCursor / Math.max(1, this.replayTotalFrames - 1);
    let cutIndex = 0;
    let speedScale = 0.78;
    let camLabel = 'CAM TV LATERALE';
    let speedLabel = '0.8×';

    if (progress >= 0.72) {
      cutIndex = 2;
      speedScale = 0.58;
      camLabel = 'CAM REGIA AEREA';
      speedLabel = '0.6×';
    } else if (progress >= 0.34) {
      cutIndex = 1;
      speedScale = 0.45;
      camLabel = 'CAM DIETRO PORTA';
      speedLabel = '0.45× SLOW-MO';
    }

    if (cutIndex !== this.replayCutIndex) {
      this.replayCutIndex = cutIndex;
      this.replayCameraLabel = camLabel;
      this.replaySpeedLabel = speedLabel;
      if (cutIndex > 0) {
        soundEngine.playReplayWhoosh();
      }
      this.emitHud();
    }

    // Advance cursor at 60fps-normalized slow motion speed
    this.replayCursor += dt * 60 * speedScale;

    // Re-trigger confetti cannons & goal pillar right when ball crosses the line in slow-mo!
    if (!this.replayGoalBurstTriggered && this.replayCursor >= this.replayGoalFrameIdx) {
      this.replayGoalBurstTriggered = true;
      const fxHex = `#${this.goalFxColor.getHexString()}`;
      this.spawnGoalConfettiBehindNet(this.lastGoalTeam, fxHex);
      this.triggerGoalCelebrationFX(this.lastGoalTeam, fxHex, true);
      soundEngine.playConfettiPop();
    }

    if (this.replayCursor >= this.replayTotalFrames - 1) {
      this.finishReplay();
      return;
    }

    this.applyReplayFrame(this.replayCursor);
    this.updateParticles(dt * speedScale);
    this.updateConfetti(dt * speedScale);
    this.updateGoalCelebrationFX(dt * speedScale);
  }

  private updateReplayCamera(dt: number): void {
    const progress = this.replayCursor / Math.max(1, this.replayTotalFrames - 1);
    const goalSign = this.lastGoalTeam === 'player' ? 1 : -1;
    const goalX = goalSign * PITCH_HALF_W;
    const bx = this.replayCurrentBallX;
    const by = this.replayCurrentBallY;
    const bz = this.replayCurrentBallZ;

    let targetPosX = 0;
    let targetPosY = 6;
    let targetPosZ = 14;
    let lookX = bx;
    let lookY = Math.max(0.8, by);
    let lookZ = bz;
    let targetFov = 30;
    let snap = false;

    if (this.replayCutIndex === 0) {
      // Angle 1: Low Broadcast Sideline Dolly Camera
      const cutT = progress / 0.34;
      targetPosX = THREE.MathUtils.clamp(bx * 0.85 - goalSign * 3.5, -24, 24);
      targetPosY = 4.3 + cutT * 0.7;
      targetPosZ = (bz >= 0 ? -1 : 1) * -13.8;
      lookX = bx;
      lookY = Math.max(0.95, by + 0.3);
      lookZ = bz;
      targetFov = 28;
      snap = cutT < 0.06;
    } else if (this.replayCutIndex === 1) {
      // Angle 2: Dramatic Behind-the-Goal Net Camera (ball flying straight toward lens!)
      const cutT = (progress - 0.34) / 0.38;
      targetPosX = goalSign * (PITCH_HALF_W + GOAL_DEPTH + 3.2 - cutT * 0.8);
      targetPosY = 2.05 + cutT * 0.35;
      targetPosZ = THREE.MathUtils.clamp(this.lastGoalBallZ * 0.42, -2.1, 2.1);
      lookX = THREE.MathUtils.lerp(bx, goalX - goalSign * 5.0, 0.32);
      lookY = Math.max(1.0, by + 0.15);
      lookZ = THREE.MathUtils.lerp(bz, this.lastGoalBallZ * 0.35, 0.28);
      targetFov = 35 - cutT * 5;
      snap = cutT < 0.05;
    } else {
      // Angle 3: Sweeping Elevated Aerial SpiderCam Orbiting the Goal & Confetti
      const cutT = Math.min(1, (progress - 0.72) / 0.28);
      const orbitAng = (cutT - 0.35) * 1.15;
      const radius = 12.2 - cutT * 2.2;
      targetPosX = goalX - goalSign * Math.cos(orbitAng) * radius;
      targetPosY = 7.6 - cutT * 2.1;
      targetPosZ = Math.sin(orbitAng) * radius + (this.lastGoalBallZ >= 0 ? 3.5 : -3.5);
      lookX = goalX - goalSign * 1.1;
      lookY = 1.65;
      lookZ = this.lastGoalBallZ * 0.45;
      targetFov = 31;
      snap = cutT < 0.06;
    }

    if (snap) {
      this.replayCamPosX = targetPosX;
      this.replayCamPosY = targetPosY;
      this.replayCamPosZ = targetPosZ;
      this.replayLookX = lookX;
      this.replayLookY = lookY;
      this.replayLookZ = lookZ;
    } else {
      this.replayCamPosX = THREE.MathUtils.damp(this.replayCamPosX, targetPosX, 7.5, dt);
      this.replayCamPosY = THREE.MathUtils.damp(this.replayCamPosY, targetPosY, 7.5, dt);
      this.replayCamPosZ = THREE.MathUtils.damp(this.replayCamPosZ, targetPosZ, 7.5, dt);
      this.replayLookX = THREE.MathUtils.damp(this.replayLookX, lookX, 9.0, dt);
      this.replayLookY = THREE.MathUtils.damp(this.replayLookY, lookY, 9.0, dt);
      this.replayLookZ = THREE.MathUtils.damp(this.replayLookZ, lookZ, 9.0, dt);
    }

    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.set(this.replayCamPosX, this.replayCamPosY, this.replayCamPosZ);
    this.camera.lookAt(this.replayLookX, this.replayLookY, this.replayLookZ);
  }

  private finishReplay(): void {
    this.isReplay = false;
    this.replayCutIndex = -1;
    this.replayCameraLabel = null;
    this.replaySpeedLabel = null;
    this.specialGoalTitle = null;
    this.specialGoalSubtitle = null;
    this.goalFxTimer = 0;
    this.goalFxGroup.visible = false;
    this.goalFlashLight.intensity = 0;
    this.camera.fov = 34;
    this.camera.updateProjectionMatrix();
    this.afterGoalSequenceComplete();
  }

  private afterGoalSequenceComplete(): void {
    this.replayCount = 0;
    this.replayWriteIdx = 0;
    this.specialGoalTitle = null;
    this.specialGoalSubtitle = null;
    this.bannerText = null;

    if (this.lastGoalWasGoldenGoal) {
      this.matchEnded = true;
      soundEngine.playWhistle();
      this.emitHud();
      this.onMatchEnd({ ...this.stats });
      return;
    }

    this.resetPositions();
    soundEngine.playWhistle();
    this.emitHud();
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const slot = this.particlePool[i];
      if (!slot.active) continue;
      anyChanged = true;
      slot.life -= dt;
      if (slot.life <= 0) {
        slot.active = false;
        _vec3A.set(0, -50, 0);
        _scaleVec.set(0, 0, 0);
      } else {
        slot.vy -= 6.5 * dt;
        slot.x += slot.vx * dt;
        slot.y = Math.max(0.08, slot.y + slot.vy * dt);
        slot.z += slot.vz * dt;
        const t = slot.life / slot.maxLife;
        const s = slot.scale * t;
        _vec3A.set(slot.x, slot.y, slot.z);
        _scaleVec.set(s, s, s);
      }
      _quat.identity();
      _mat4.compose(_vec3A, _quat, _scaleVec);
      this.particleInstanced.setMatrixAt(i, _mat4);
      this.particleInstanced.setColorAt(i, slot.color);
    }

    this.particleInstanced.visible = anyChanged;
    if (anyChanged) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) {
        this.particleInstanced.instanceColor.needsUpdate = true;
      }
    }

    if (this.magicRingLife > 0) {
      this.magicRingLife = Math.max(0, this.magicRingLife - dt);
      const t = 1 - this.magicRingLife / 0.7;
      const scale = 2.5 + t * 14;
      this.magicRingEffectMesh.scale.set(scale, scale, 1);
      (this.magicRingEffectMesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.88;
    } else {
      (this.magicRingEffectMesh.material as THREE.MeshBasicMaterial).opacity = 0;
    }
  }

  private updateVisuals(dt: number, elapsed: number): void {
    for (let i = 0; i < this.floatingClouds.length; i++) {
      const c = this.floatingClouds[i];
      c.position.y += Math.sin(elapsed * 0.65 + i) * dt * 0.35;
    }
    if (this.floatingCrystals) {
      this.floatingCrystals.rotation.y = elapsed * 0.06;
    }
    for (let i = 0; i < this.cornerFlags.length; i++) {
      this.cornerFlags[i].rotation.y = Math.sin(elapsed * 4.5 + i) * 0.25;
    }

    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      const rig = p.rig;

      // Keep root on ground so shadow & active ring stay anchored to the pitch
      rig.root.position.set(p.x, 0, p.z);
      rig.bodyPivot.rotation.y = p.yaw;

      const shadowScale = 1 / (1 + p.y * 0.22);
      rig.shadowMesh.scale.setScalar(shadowScale);
      (rig.shadowMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0.24,
        0.88 / (1 + p.y * 0.26),
      );

      const speed = Math.hypot(p.vx, p.vz);
      const isMoving = speed > 0.4;
      if (isMoving) {
        p.animPhase += dt * (speed * 2.25);
      } else {
        p.animPhase += dt * 2.2;
      }

      // Compute natural lateral banking roll into sharp turns (zero GC)
      let yawDelta = p.yaw - p.prevYaw;
      while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
      while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
      p.prevYaw = p.yaw;
      const safeDt = Math.max(0.004, dt);
      const rawBank = THREE.MathUtils.clamp(
        -(yawDelta / safeDt) * Math.min(1, speed * 0.14) * 0.055,
        -0.24,
        0.24,
      );
      p.turnRoll = THREE.MathUtils.damp(p.turnRoll, rawBank, 10, dt);

      // Zero-GC biomechanical target pose variables for all 18 articulated joints
      let tBodyY = p.y;
      let tBodyRoll = p.turnRoll;
      let tPelvisY = 0;
      let tPelvisZ = 0;
      let tTorsoX = 0;
      let tTorsoY = 0;
      let tTorsoZ = 0;
      let tChestX = 0;
      let tChestY = 0;
      let tChestZ = 0;
      let tLegLX = 0;
      let tLegRX = 0;
      let tLegLZ = -0.04;
      let tLegRZ = 0.04;
      let tKneeLX = 0.08;
      let tKneeRX = 0.08;
      let tAnkleLX = 0;
      let tAnkleRX = 0;
      let tArmLX = 0;
      let tArmRX = 0;
      let tArmLZ = -0.18;
      let tArmRZ = 0.18;
      let tElbowLX = -0.24;
      let tElbowRX = -0.24;
      let tWristLX = 0;
      let tWristRX = 0;
      let poseLambda = 16;

      if (p.stunTimer > 0) {
        const wobble = Math.sin(elapsed * 16 + i);
        tBodyY = p.y;
        tBodyRoll = wobble * 0.12;
        tTorsoX = 0.14;
        tTorsoZ = wobble * 0.16;
        tChestX = 0.1;
        tChestZ = -wobble * 0.1;
        tKneeLX = 0.24;
        tKneeRX = 0.24;
        tAnkleLX = -0.12;
        tAnkleRX = -0.12;
        tArmLZ = -0.45;
        tArmRZ = 0.45;
        tElbowLX = -0.42;
        tElbowRX = -0.42;
        tWristLX = 0.25;
        tWristRX = 0.25;
      } else if (p.role === 'gk' && p.gkAction === 'smother' && p.gkActionTimer > 0) {
        const smArc = Math.sin((p.gkActionTimer / Math.max(0.1, p.gkActionMaxTime)) * Math.PI);
        poseLambda = 24;
        tBodyY = p.y - 0.32 * smArc;
        tTorsoX = 0.58 * smArc;
        tChestX = 0.56 * smArc;
        tChestZ = 0.14 * smArc;
        tArmLX = -2.22 * smArc;
        tArmRX = -2.22 * smArc;
        tArmLZ = -0.34 * smArc;
        tArmRZ = 0.34 * smArc;
        tElbowLX = -0.16;
        tElbowRX = -0.16;
        tWristLX = -0.35 * smArc;
        tWristRX = -0.35 * smArc;
        tLegLX = 0.65 * smArc;
        tLegRX = 0.32 * smArc;
        tKneeLX = 0.45 * smArc;
        tKneeRX = 0.88 * smArc;
        tAnkleLX = 0.48 * smArc;
        tAnkleRX = 0.36 * smArc;
      } else if (p.role === 'gk' && p.gkAction === 'punch' && p.gkActionTimer > 0) {
        const pArc = Math.sin((p.gkActionTimer / Math.max(0.1, p.gkActionMaxTime)) * Math.PI);
        poseLambda = 24;
        tBodyY = p.y + 0.12 * pArc;
        tPelvisY = 0.16 * pArc;
        tTorsoX = -0.08 * pArc;
        tChestX = -0.1 * pArc;
        tChestY = -0.32 * pArc;
        tChestZ = -0.16 * pArc;
        tArmRX = -2.75 * pArc;
        tArmRZ = 0.32 * pArc;
        tElbowRX = -0.1;
        tWristRX = -0.22 * pArc;
        tArmLX = -0.65 * pArc;
        tArmLZ = -0.95 * pArc;
        tElbowLX = -0.68;
        tLegLX = -0.95 * pArc;
        tKneeLX = 1.38 * pArc;
        tAnkleLX = 0.48 * pArc;
        tLegRX = 0.25 * pArc;
        tKneeRX = 0.22;
        tAnkleRX = 0.42 * pArc;
      } else if (p.role === 'gk' && p.gkAction === 'throw' && p.gkActionTimer > 0) {
        const tProg = 1 - p.gkActionTimer / Math.max(0.1, p.gkActionMaxTime);
        const tArc = Math.sin(tProg * Math.PI);
        poseLambda = 24;
        tBodyY = p.y + 0.05 * tArc;
        tPelvisY = (0.25 - tProg * 0.5) * 0.65;
        tTorsoX = 0.1 * tArc;
        tChestX = 0.16 * tArc;
        tChestY = (0.48 - tProg * 1.02) * 0.82;
        tChestZ = 0.14 * tArc;
        tArmRX = -2.55 + tProg * 2.25;
        tArmRZ = 0.44;
        tElbowRX = -0.22 - (1 - tProg) * 0.4;
        tWristRX = -0.45 + tProg * 0.95;
        tArmLX = 0.45 * tArc;
        tArmLZ = -0.54;
        tElbowLX = -0.5;
        tLegLX = -0.48 * tArc;
        tLegRX = 0.36 * tArc;
        tKneeLX = 0.36;
        tKneeRX = 0.26;
        tAnkleLX = -0.15;
        tAnkleRX = 0.35 * tArc;
      } else if (p.role === 'gk' && p.gkAction === 'dropkick' && p.gkActionTimer > 0) {
        const dkArc = Math.sin((p.gkActionTimer / Math.max(0.1, p.gkActionMaxTime)) * Math.PI);
        poseLambda = 26;
        tBodyY = p.y + 0.14 * dkArc;
        tPelvisY = -0.24 * dkArc;
        tTorsoX = -0.12 * dkArc;
        tChestX = -0.18 * dkArc;
        tChestY = 0.28 * dkArc;
        tChestZ = -0.14 * dkArc;
        tLegRX = -1.52 * dkArc;
        tKneeRX = 0.16 * dkArc;
        tAnkleRX = 0.62 * dkArc;
        tLegLX = 0.28 * dkArc;
        tKneeLX = 0.24;
        tAnkleLX = -0.16 * dkArc;
        tArmLX = -0.82 * dkArc;
        tArmRX = 0.65 * dkArc;
        tArmLZ = -0.88 * dkArc;
        tArmRZ = 0.72 * dkArc;
        tElbowLX = -0.42;
        tElbowRX = -0.42;
        tWristLX = -0.2;
        tWristRX = 0.2;
      } else if (p.role === 'gk' && p.diveTimer > 0) {
        const diveArc = Math.sin((p.diveTimer / 0.52) * Math.PI);
        const sideSign = p.team === 'player' ? -p.diveDirZ : p.diveDirZ;
        poseLambda = 24;
        tBodyY = p.y + 0.24 * diveArc;
        tBodyRoll = sideSign * 0.92 * diveArc;
        tTorsoX = 0.08 * diveArc;
        tChestX = 0.08 * diveArc;
        tChestY = sideSign * 0.2 * diveArc;
        tChestZ = sideSign * 0.42 * diveArc;
        tArmLZ = -2.72 * diveArc;
        tArmRZ = 2.72 * diveArc;
        tArmLX = -0.35 * diveArc;
        tArmRX = -0.35 * diveArc;
        tElbowLX = -0.14;
        tElbowRX = -0.14;
        tWristLX = -0.3 * diveArc;
        tWristRX = -0.3 * diveArc;
        tLegLX = 0.28 * diveArc;
        tLegRX = -0.22 * diveArc;
        tKneeLX = 0.58 * diveArc;
        tKneeRX = 0.34 * diveArc;
        tAnkleLX = 0.46 * diveArc;
        tAnkleRX = 0.42 * diveArc;
      } else if (p.role === 'gk' && this.ballOwner === p) {
        const stride = isMoving ? Math.sin(p.animPhase) * 0.52 : 0;
        tBodyY = p.y + Math.abs(Math.cos(p.animPhase)) * (isMoving ? 0.05 : 0.015);
        tPelvisY = stride * 0.14;
        tTorsoX = 0.06;
        tChestX = 0.08;
        tArmLX = -1.02;
        tArmRX = -1.02;
        tArmLZ = 0.24;
        tArmRZ = -0.24;
        tElbowLX = -1.08;
        tElbowRX = -1.08;
        tWristLX = -0.28;
        tWristRX = -0.28;
        tLegLX = stride;
        tLegRX = -stride;
        tKneeLX = Math.max(0, -stride) * 0.58 + 0.14;
        tKneeRX = Math.max(0, stride) * 0.58 + 0.14;
        tAnkleLX = stride * 0.32;
        tAnkleRX = -stride * 0.32;
      } else if (p.slideTimer > 0) {
        const s = Math.sin((p.slideTimer / 0.44) * Math.PI);
        poseLambda = 24;
        tBodyY = p.y - 0.34 * s;
        tBodyRoll = 0.18 * s;
        tPelvisY = -0.22 * s;
        tTorsoX = -0.44 * s;
        tChestX = -0.36 * s;
        tChestY = 0.18 * s;
        tLegRX = -1.4 * s;
        tKneeRX = 0.08;
        tAnkleRX = 0.56 * s;
        tLegLX = 0.44 * s;
        tKneeLX = 1.38 * s;
        tAnkleLX = 0.42 * s;
        tArmLZ = -1.08 * s;
        tArmRZ = 1.08 * s;
        tArmLX = 0.35 * s;
        tArmRX = -0.25 * s;
        tElbowLX = -0.45 * s;
        tElbowRX = -0.55 * s;
        tWristLX = 0.3 * s;
        tWristRX = -0.2 * s;
      } else if (p.castTimer > 0) {
        poseLambda = 20;
        tBodyY = p.y + 0.32 + Math.sin(elapsed * 14) * 0.06;
        tTorsoX = -0.08;
        tChestX = -0.14;
        tArmLZ = -2.42;
        tArmRZ = 2.42;
        tArmLX = -0.18;
        tArmRX = -0.18;
        tElbowLX = -0.28;
        tElbowRX = -0.28;
        tWristLX = -0.42;
        tWristRX = -0.42;
        tLegLX = 0.24;
        tLegRX = -0.24;
        tKneeLX = 0.48;
        tKneeRX = 0.32;
        tAnkleLX = 0.45;
        tAnkleRX = 0.45;
      } else if (p.kickTimer > 0) {
        // Two-phase realistic football strike: quick wind-up -> whip follow-through with locked instep
        const kProg = 1 - p.kickTimer / 0.36;
        const strikeWave = Math.sin(kProg * Math.PI);
        const followSwing = kProg < 0.25 ? -0.45 : strikeWave;
        poseLambda = 28;
        tBodyY = p.y + 0.06 * strikeWave;
        tBodyRoll = -0.14 * strikeWave;
        tPelvisY = -0.32 * followSwing;
        tTorsoX = 0.1;
        tChestX = 0.12 - strikeWave * 0.1;
        tChestY = 0.44 * followSwing;
        tLegRX = -1.24 * followSwing;
        tKneeRX = kProg < 0.25 ? 1.05 : 0.18 + (1 - strikeWave) * 0.25;
        tAnkleRX = kProg < 0.25 ? 0.25 : 0.64 * strikeWave;
        tLegLX = 0.24 * strikeWave;
        tKneeLX = 0.28;
        tAnkleLX = -0.18;
        tArmLX = -0.82 * strikeWave;
        tArmRX = 0.65 * strikeWave;
        tArmLZ = -0.48;
        tArmRZ = 0.36;
        tElbowLX = -0.78;
        tElbowRX = -0.58;
        tWristLX = -0.22;
        tWristRX = 0.22;
      } else if (p.y > 0.14) {
        // Graceful aerial jump & fairy wing-flight glide with arched upper spine and pointed toes
        const hoverBob = p.isFlying ? Math.sin(elapsed * 10 + i) * 0.055 : 0;
        const flyLean = p.isFlying ? 0.22 + Math.min(0.18, speed * 0.025) : 0.09;
        tBodyY = p.y + hoverBob;
        tTorsoX = flyLean;
        tChestX = p.isFlying ? 0.18 - Math.min(0.08, p.vy * 0.02) : 0.08;
        tLegLX = 0.36 + (p.isFlying ? Math.sin(elapsed * 6 + i) * 0.08 : 0);
        tLegRX = 0.18 - (p.isFlying ? Math.sin(elapsed * 6 + i) * 0.08 : 0);
        tLegLZ = -0.06;
        tLegRZ = 0.06;
        tKneeLX = 0.56;
        tKneeRX = 0.78;
        tAnkleLX = 0.54;
        tAnkleRX = 0.58;
        tArmLX = -0.32;
        tArmRX = -0.32;
        tArmLZ = p.isFlying ? -1.04 : -0.84;
        tArmRZ = p.isFlying ? 1.04 : 0.84;
        tElbowLX = -0.38;
        tElbowRX = -0.38;
        tWristLX = -0.28;
        tWristRX = -0.28;
      } else if (isMoving) {
        // Biomechanical athletic running cycle with pelvic counter-twist, knee lift & ankle push-off
        const stride = Math.sin(p.animPhase);
        const cosPhase = Math.cos(p.animPhase);
        const speedNorm = Math.min(1, speed / 9.2);
        const strideAmp = Math.min(0.96, 0.28 + speedNorm * 0.68);
        const dashBonus = p.dashTimer > 0 ? 1.18 : 1.0;

        tBodyY = Math.abs(cosPhase) * (0.045 + speedNorm * 0.055);
        tPelvisY = stride * strideAmp * 0.24;
        tPelvisZ = -cosPhase * (0.045 + speedNorm * 0.04);

        tTorsoX = (0.08 + speedNorm * 0.16) * dashBonus;
        tTorsoY = -stride * strideAmp * 0.12;
        tChestX = (0.06 + speedNorm * 0.12) * dashBonus;
        tChestY = -stride * strideAmp * 0.26;
        tChestZ = cosPhase * (0.03 + speedNorm * 0.035);

        tLegLX = stride * strideAmp;
        tLegRX = -stride * strideAmp;
        tLegLZ = -0.03;
        tLegRZ = 0.03;

        // Sharp knee flexion on recovery swing + clean extension before foot strike
        const recL = Math.max(0, -stride * 0.65 + cosPhase * 0.55);
        const recR = Math.max(0, stride * 0.65 - cosPhase * 0.55);
        tKneeLX = 0.1 + recL * (0.65 + speedNorm * 0.52);
        tKneeRX = 0.1 + recR * (0.65 + speedNorm * 0.52);

        // Ankle plantarflexion push-off on backswing, dorsiflexion toes-up during forward swing
        tAnkleLX = stride > 0 ? stride * 0.46 : stride * 0.24 - 0.1;
        tAnkleRX = -stride > 0 ? -stride * 0.46 : -stride * 0.24 - 0.1;

        tArmLX = -stride * strideAmp * 0.92;
        tArmRX = stride * strideAmp * 0.92;
        tArmLZ = -0.18 - speedNorm * 0.08;
        tArmRZ = 0.18 + speedNorm * 0.08;
        tElbowLX = -0.68 - Math.max(0, -stride) * (0.48 + speedNorm * 0.22);
        tElbowRX = -0.68 - Math.max(0, stride) * (0.48 + speedNorm * 0.22);
        tWristLX = -0.12 + stride * 0.16;
        tWristRX = -0.12 - stride * 0.16;
      } else if (p.role === 'gk') {
        // Athletic crouched goalkeeper ready-stance on balls of feet with poised gloves
        const bounce = Math.sin(p.animPhase * 1.4);
        tBodyY = -0.08 + Math.abs(bounce) * 0.025;
        tPelvisZ = bounce * 0.025;
        tTorsoX = 0.14;
        tChestX = 0.14;
        tLegLX = -0.18;
        tLegRX = -0.18;
        tLegLZ = -0.16;
        tLegRZ = 0.16;
        tKneeLX = 0.42;
        tKneeRX = 0.42;
        tAnkleLX = -0.22;
        tAnkleRX = -0.22;
        tArmLX = -0.62;
        tArmRX = -0.62;
        tArmLZ = -0.44;
        tArmRZ = 0.44;
        tElbowLX = -0.92;
        tElbowRX = -0.92;
        tWristLX = -0.32;
        tWristRX = -0.32;
      } else {
        // Natural athletic breathing idle stance
        const breath = Math.sin(p.animPhase);
        tBodyY = breath * 0.018;
        tPelvisZ = Math.sin(p.animPhase * 0.5) * 0.02;
        tTorsoX = 0.02;
        tChestX = 0.02 + breath * 0.028;
        tChestY = Math.sin(p.animPhase * 0.5) * 0.045;
        tLegLX = 0.04;
        tLegRX = -0.04;
        tLegLZ = -0.05;
        tLegRZ = 0.05;
        tKneeLX = 0.09;
        tKneeRX = 0.09;
        tAnkleLX = -0.05;
        tAnkleRX = -0.05;
        tArmLX = breath * 0.03;
        tArmRX = -breath * 0.03;
        tArmLZ = -0.18 - breath * 0.02;
        tArmRZ = 0.18 + breath * 0.02;
        tElbowLX = -0.24;
        tElbowRX = -0.24;
        tWristLX = -0.06;
        tWristRX = -0.06;
      }

      if (p.distractTimer > 0 && p.stunTimer <= 0 && p.slideTimer <= 0) {
        tChestZ += Math.sin(elapsed * 14 + i) * 0.22;
        if (Math.random() < 0.25) {
          this.spawnParticles(p.x, p.y + 1.85, p.z, '#f0abfc', 1, 1.5, 0.55);
        }
      }

      // Smoothly damp every joint to its target pose so state transitions are 100% fluid!
      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, tBodyY, poseLambda, dt);
      rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, tBodyRoll, 12, dt);
      rig.pelvis.rotation.y = THREE.MathUtils.damp(rig.pelvis.rotation.y, tPelvisY, poseLambda, dt);
      rig.pelvis.rotation.z = THREE.MathUtils.damp(rig.pelvis.rotation.z, tPelvisZ, poseLambda, dt);
      rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, tTorsoX, poseLambda, dt);
      rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, tTorsoY, poseLambda, dt);
      rig.torso.rotation.z = THREE.MathUtils.damp(rig.torso.rotation.z, tTorsoZ, poseLambda, dt);
      rig.chest.rotation.x = THREE.MathUtils.damp(rig.chest.rotation.x, tChestX, poseLambda, dt);
      rig.chest.rotation.y = THREE.MathUtils.damp(rig.chest.rotation.y, tChestY, poseLambda, dt);
      rig.chest.rotation.z = THREE.MathUtils.damp(rig.chest.rotation.z, tChestZ, poseLambda, dt);
      rig.legL.rotation.x = THREE.MathUtils.damp(rig.legL.rotation.x, tLegLX, poseLambda, dt);
      rig.legR.rotation.x = THREE.MathUtils.damp(rig.legR.rotation.x, tLegRX, poseLambda, dt);
      rig.legL.rotation.z = THREE.MathUtils.damp(rig.legL.rotation.z, tLegLZ, poseLambda, dt);
      rig.legR.rotation.z = THREE.MathUtils.damp(rig.legR.rotation.z, tLegRZ, poseLambda, dt);
      rig.kneeL.rotation.x = THREE.MathUtils.damp(rig.kneeL.rotation.x, tKneeLX, poseLambda, dt);
      rig.kneeR.rotation.x = THREE.MathUtils.damp(rig.kneeR.rotation.x, tKneeRX, poseLambda, dt);
      rig.ankleL.rotation.x = THREE.MathUtils.damp(rig.ankleL.rotation.x, tAnkleLX, poseLambda, dt);
      rig.ankleR.rotation.x = THREE.MathUtils.damp(rig.ankleR.rotation.x, tAnkleRX, poseLambda, dt);
      rig.armL.rotation.x = THREE.MathUtils.damp(rig.armL.rotation.x, tArmLX, poseLambda, dt);
      rig.armR.rotation.x = THREE.MathUtils.damp(rig.armR.rotation.x, tArmRX, poseLambda, dt);
      rig.armL.rotation.z = THREE.MathUtils.damp(rig.armL.rotation.z, tArmLZ, poseLambda, dt);
      rig.armR.rotation.z = THREE.MathUtils.damp(rig.armR.rotation.z, tArmRZ, poseLambda, dt);
      rig.elbowL.rotation.x = THREE.MathUtils.damp(rig.elbowL.rotation.x, tElbowLX, poseLambda, dt);
      rig.elbowR.rotation.x = THREE.MathUtils.damp(rig.elbowR.rotation.x, tElbowRX, poseLambda, dt);
      rig.wristL.rotation.x = THREE.MathUtils.damp(rig.wristL.rotation.x, tWristLX, poseLambda, dt);
      rig.wristR.rotation.x = THREE.MathUtils.damp(rig.wristR.rotation.x, tWristRX, poseLambda, dt);

      // Cervical neck stabilization + smooth ball gaze tracking (zero allocations)
      const ballDx = this.ballPos.x - p.x;
      const ballDz = this.ballPos.z - p.z;
      const desiredYaw = Math.atan2(ballDx, ballDz);
      let relYaw = desiredYaw - p.yaw;
      while (relYaw > Math.PI) relYaw -= Math.PI * 2;
      while (relYaw < -Math.PI) relYaw += Math.PI * 2;
      const spinePitch = rig.torso.rotation.x + rig.chest.rotation.x;
      const targetNeckX = THREE.MathUtils.clamp(-spinePitch * 0.45, -0.35, 0.35);
      const targetHeadY = Math.max(-0.56, Math.min(0.56, relYaw * 0.58));
      const targetHeadX = Math.max(
        -0.3,
        Math.min(0.22, -(this.ballPos.y - (p.y + 1.15)) * 0.08 - spinePitch * 0.25),
      );
      rig.neck.rotation.x = THREE.MathUtils.damp(rig.neck.rotation.x, targetNeckX, 12, dt);
      rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, targetHeadY, 12, dt);
      rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, targetHeadX, 12, dt);

      // Secondary hair-trail physics (reacts to sprint velocity, jumps & turning momentum)
      const hairTrailX = THREE.MathUtils.clamp(
        speed * 0.068 + (p.isFlying ? 0.26 : 0) + Math.max(0, -p.vy) * 0.055 + Math.abs(Math.sin(p.animPhase)) * (isMoving ? 0.1 : 0.015),
        -0.18,
        0.82,
      );
      const hairTrailZ = THREE.MathUtils.clamp(
        -p.turnRoll * 1.45 + Math.sin(p.animPhase) * (isMoving ? 0.08 : 0.015),
        -0.42,
        0.42,
      );
      rig.hairSwing.rotation.x = THREE.MathUtils.damp(rig.hairSwing.rotation.x, hairTrailX, 9.5, dt);
      rig.hairSwing.rotation.z = THREE.MathUtils.damp(rig.hairSwing.rotation.z, hairTrailZ, 9.5, dt);

      // Iridescent wing flutter + aerodynamic flight pitch
      const wingFreq = p.isFlying ? 24 : p.castTimer > 0 ? 18 : isMoving ? 12 : 5.5;
      const wingAmp = p.isFlying ? 0.52 : 0.34;
      const flap = Math.sin(elapsed * wingFreq + i) * wingAmp;
      const wingPitch = p.isFlying ? 0.28 + Math.sin(elapsed * wingFreq * 0.5 + i) * 0.12 : isMoving ? 0.1 : 0;
      rig.wingL.rotation.y = 0.35 + flap;
      rig.wingR.rotation.y = -0.35 - flap;
      rig.wingL.rotation.x = THREE.MathUtils.damp(rig.wingL.rotation.x, wingPitch, 10, dt);
      rig.wingR.rotation.x = THREE.MathUtils.damp(rig.wingR.rotation.x, wingPitch, 10, dt);

      // Active player ring & magic aura
      const ringMat = rig.ringMesh.material as THREE.MeshBasicMaterial;
      if (i === this.activePlayerIndex) {
        ringMat.opacity = 0.92;
        rig.ringMesh.rotation.z = elapsed * 2.2;
      } else if (this.ballOwner === p) {
        ringMat.opacity = 0.65;
        rig.ringMesh.rotation.z = -elapsed * 1.6;
      } else {
        ringMat.opacity = 0;
      }

      const auraMat = rig.auraMesh.material as THREE.MeshBasicMaterial;
      auraMat.opacity =
        p.castTimer > 0 || p.boostTimer > 0 || p.superShotTimer > 0 || p.distractTimer > 0 || p.isFlying
          ? 0.32
          : 0;
      rig.auraMesh.position.y = p.y + 0.95;
      rig.auraMesh.rotation.y = elapsed * 3.0;
    }

    // Animate active 3D field bonus orbs
    for (let i = 0; i < this.fieldBonuses.length; i++) {
      const b = this.fieldBonuses[i];
      if (!b.active) continue;
      const bobY = 1.05 + Math.sin(elapsed * 3.4 + b.phase) * 0.22;
      b.coreMesh.position.y = bobY;
      b.coreMesh.rotation.y += dt * 2.3;
      b.coreMesh.rotation.x = Math.sin(elapsed * 2.1 + b.phase) * 0.28;

      b.ringMesh.position.y = bobY;
      b.ringMesh.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 2.2 + b.phase) * 0.28;
      b.ringMesh.rotation.z += dt * 2.7;

      b.satellitePivot.position.y = bobY;
      b.satellitePivot.rotation.y -= dt * 3.2;

      const pulse = 0.92 + Math.sin(elapsed * 5.0 + b.phase) * 0.12;
      b.floorRingMesh.scale.setScalar(pulse);
      const expiringBlink = b.life < 3.0 ? 0.42 + Math.abs(Math.sin(elapsed * 10)) * 0.5 : 0.85;
      b.floorRingMat.opacity = expiringBlink;
      b.floorGlowMat.opacity = expiringBlink * 0.28;
    }

    // Animate active 3D field monster or chaos spell
    if (this.hazard.active) {
      const h = this.hazard;
      const v = this.hazardVisuals;
      if (h.type === 'ball_snatcher_monster') {
        v.impGroup.position.set(h.x, 0, h.z);
        v.impBodyPivot.rotation.y = h.yaw;
        v.impBodyPivot.position.y = Math.abs(Math.sin(elapsed * 10.5)) * 0.32;
        v.impBodyPivot.rotation.z = Math.sin(elapsed * 10.5) * 0.12;
        const wingFlap = Math.sin(elapsed * 20) * 0.55;
        v.impWingL.rotation.y = 0.35 + wingFlap;
        v.impWingR.rotation.y = -0.35 - wingFlap;
      } else if (h.type === 'distraction_wisp') {
        v.wispGroup.position.set(h.x, 0, h.z);
        v.wispBodyPivot.rotation.y = h.yaw;
        v.wispBodyPivot.position.y = Math.sin(elapsed * 4.2) * 0.24;
        v.wispHalo.rotation.z = elapsed * 4.5;
        v.wispOrbiter.rotation.y = elapsed * 3.8;
      } else {
        v.spellGroup.position.set(h.x, 0, h.z);
        const warmupScale = h.warmupTimer > 0 ? 0.45 + (1 - h.warmupTimer / 0.95) * 0.55 : 1.0;
        v.spellGroup.scale.setScalar(warmupScale);
        v.spellOuterRing.rotation.z = elapsed * 1.8;
        v.spellInnerRing.rotation.z = -elapsed * 3.2;
        v.spellBandA.rotation.z = elapsed * 5.2;
        v.spellBandA.position.y = 0.65 + Math.sin(elapsed * 4.5) * 0.22;
        v.spellBandB.rotation.z = -elapsed * 4.4;
        v.spellBandB.position.y = 1.45 + Math.cos(elapsed * 4.5) * 0.22;
        v.spellCrystal.rotation.y = elapsed * 3.4;
        v.spellCrystal.position.y = 1.15 + Math.sin(elapsed * 5.0) * 0.18;
      }
    }

    this.updateTrajectoryPreview(elapsed);
  }

  private updateTrajectoryPreview(elapsed: number): void {
    const active = this.players[this.activePlayerIndex];
    const show =
      this.input.shootHeld &&
      active &&
      this.ballOwner === active &&
      !this.isPaused &&
      !this.goalPauseTimer &&
      !this.matchEnded;

    if (!show) {
      if (this.trajectoryWasVisible) {
        this.trajectoryDots.visible = false;
        this.trajectoryTargetRing.visible = false;
        this.trajectoryWasVisible = false;
      }
      return;
    }
    this.trajectoryDots.visible = true;
    this.trajectoryWasVisible = true;

    const chargeRatio = Math.min(1, this.shootChargeTime / 0.85);
    const powerFactor = 0.92 + chargeRatio * 0.42;
    this.computeAimedShotVelocity(active, powerFactor, false, this.shotVelScratch);

    let px = this.ballPos.x;
    let py = this.ballPos.y;
    let pz = this.ballPos.z;
    let vx = this.shotVelScratch.x;
    let vy = this.shotVelScratch.y;
    let vz = this.shotVelScratch.z;

    const gravity = 20 * this.stadium.gravityScale;
    const stepDt = 0.048;
    const drag = Math.exp(-1.15 * stepDt);
    let endX = px;
    let endZ = pz;

    for (let i = 0; i < TRAJECTORY_DOT_COUNT; i++) {
      vy -= gravity * stepDt;
      px += vx * stepDt;
      py += vy * stepDt;
      pz += vz * stepDt;
      if (py < BALL_RADIUS) {
        py = BALL_RADIUS;
        vy = Math.abs(vy) * 0.56;
      }
      vx *= drag;
      vz *= drag;

      const pastGoal = px > PITCH_HALF_W + 0.6;
      if (pastGoal) {
        _vec3A.set(0, -50, 0);
        _scaleVec.set(0, 0, 0);
      } else {
        endX = px;
        endZ = THREE.MathUtils.clamp(pz, -PITCH_HALF_D + 0.4, PITCH_HALF_D - 0.4);
        const fade = 1 - (i / TRAJECTORY_DOT_COUNT) * 0.55;
        _vec3A.set(px, py, endZ);
        _scaleVec.setScalar(fade * (0.85 + chargeRatio * 0.35));
      }

      _quat.identity();
      _mat4.compose(_vec3A, _quat, _scaleVec);
      this.trajectoryDots.setMatrixAt(i, _mat4);

      if (chargeRatio > 0.72) {
        _colorTmp.set('#fb7185');
      } else if (chargeRatio > 0.35) {
        _colorTmp.set('#fde047');
      } else {
        _colorTmp.set('#38bdf8');
      }
      this.trajectoryDots.setColorAt(i, _colorTmp);
    }

    this.trajectoryDots.instanceMatrix.needsUpdate = true;
    if (this.trajectoryDots.instanceColor) {
      this.trajectoryDots.instanceColor.needsUpdate = true;
    }

    this.trajectoryTargetRing.visible = true;
    this.trajectoryTargetRing.position.set(
      THREE.MathUtils.clamp(endX, -PITCH_HALF_W, PITCH_HALF_W + 0.5),
      0.06,
      endZ,
    );
    const pulse = 0.92 + Math.sin(elapsed * 10) * 0.14;
    this.trajectoryTargetRing.scale.setScalar(pulse);
    (this.trajectoryTargetRing.material as THREE.MeshBasicMaterial).color.set(
      chargeRatio > 0.7 ? '#fb7185' : '#fde047',
    );
  }

  private emitHud(): void {
    const active = this.players[this.activePlayerIndex] ?? this.players[0];
    const hasBall = this.ballOwner === active;
    const activeBonusLabel =
      this.isGoldenGoal
        ? 'GOLDEN GOAL'
        : active && active.distractTimer > 0.15
        ? 'Distratto!'
        : active && active.superShotTimer > 0
        ? 'Tiro Meteora'
        : active && active.boostTimer > 0.3
        ? 'Turbo Stellare'
        : null;

    this.onHudUpdate({
      playerScore: this.stats.playerScore,
      aiScore: this.stats.aiScore,
      timeRemaining: this.timeRemaining,
      playerMagicCharge: this.playerMagicCharge,
      aiMagicCharge: this.aiMagicCharge,
      activeCharacterName: active ? active.def.name : 'Bluma',
      activePowerName: active ? active.def.powerName : 'Magia',
      activeBonusLabel,
      hasBall,
      isSliding: active ? active.slideTimer > 0 : false,
      slideCooldownRatio: active ? Math.min(1, active.slideCooldown / 1.2) : 0,
      isAimingShot: Boolean(hasBall && this.input.shootHeld),
      shootChargeRatio: hasBall && this.input.shootHeld ? Math.min(1, this.shootChargeTime / 0.85) : 0,
      canFly: true,
      isFlying: Boolean(active && (active.y > 0.12 || active.isFlying)),
      flightFuel: active ? active.flightFuel : 100,
      bannerText: this.bannerText,
      bannerTone: this.bannerTone,
      isPaused: this.isPaused,
      radarPlayers: this.players.map((p, idx) => ({
        x: p.x / PITCH_HALF_W,
        z: p.z / PITCH_HALF_D,
        team: p.team,
        isActive: idx === this.activePlayerIndex,
      })),
      radarBall: {
        x: this.ballPos.x / PITCH_HALF_W,
        z: this.ballPos.z / PITCH_HALF_D,
      },
      radarBonuses: this.fieldBonuses
        .filter((b) => b.active)
        .map((b) => ({
          x: b.x / PITCH_HALF_W,
          z: b.z / PITCH_HALF_D,
          color: b.color,
        })),
      radarHazard: this.hazard.active
        ? {
            x: this.hazard.x / PITCH_HALF_W,
            z: this.hazard.z / PITCH_HALF_D,
            color: this.hazard.color,
          }
        : null,
      isReplay: this.isReplay,
      replayCameraLabel: this.replayCameraLabel,
      replaySpeedLabel: this.replaySpeedLabel,
      specialGoalTitle: this.specialGoalTitle,
      specialGoalSubtitle: this.specialGoalSubtitle,
      isGoldenGoal: this.isGoldenGoal,
    });
  }

  private startLoop(): void {
    const afterSoftwareDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(0.05, rawDt);
      const elapsed = this.clock.elapsedTime;

      // Adaptive Complexity vs. Fluidity guard: monitors rolling frame time and steps down
      // DPR / shadow maps / particle emission rate automatically without sacrificing articulation or physics
      if (!this.isSoftwareGl && this.perfQualityLevel < 2 && !this.isPaused && rawDt > 0 && rawDt < 0.25) {
        this.perfFrameCount++;
        this.perfFrameTimeAcc += rawDt;
        if (this.perfFrameCount >= 40) {
          const avg = this.perfFrameTimeAcc / this.perfFrameCount;
          this.perfFrameCount = 0;
          this.perfFrameTimeAcc = 0;
          if (this.perfQualityLevel === 0 && avg > 0.024) {
            this.perfQualityLevel = 1;
            this.renderer.setPixelRatio(1);
            if (this.renderer.shadowMap.enabled) {
              this.renderer.shadowMap.enabled = false;
              this.renderer.shadowMap.needsUpdate = true;
            }
          } else if (this.perfQualityLevel === 1 && avg > 0.032) {
            this.perfQualityLevel = 2;
            this.renderer.setPixelRatio(0.88);
          }
        }
      }

      this.stepSimulation(dt);
      if (!this.isReplay) {
        this.updateVisuals(dt, elapsed);
        if (!this.isPaused && !this.matchEnded && this.goalPauseTimer <= 0) {
          this.recordReplayFrame();
        }
      }
      this.updateCameraTransform(dt);

      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.12) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }

      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) {
        afterSoftwareDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    this.frameId = requestAnimationFrame(tick);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public dispose(): void {
    this.disposed = true;
    soundEngine.stopStadiumAmbience();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    this.sharedCharAssets.dispose();
    this.disposableGeos.forEach((g) => g.dispose());
    this.disposableMats.forEach((m) => m.dispose());
    this.disposableTexs.forEach((t) => t.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
