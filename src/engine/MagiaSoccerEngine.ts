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
  rig: Character3DRig;
}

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

const PITCH_HALF_W = 30.0; // 60 units long realistic field
const PITCH_HALF_D = 16.0; // 32 units wide
const GOAL_HALF_W = 3.8;
const GOAL_HEIGHT = 2.95;
const GOAL_DEPTH = 2.1;
const BALL_RADIUS = 0.44;
const PLAYER_RADIUS = 0.72;
const PARTICLE_POOL_SIZE = 96;
const TRAJECTORY_DOT_COUNT = 20;

const _vec3A = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3();
const _colorTmp = new THREE.Color();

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
  private ballPickupLock = 0;
  private ballMagicShotTimer = 0;
  private ballMagicColor = new THREE.Color('#fb7185');

  private particleInstanced!: THREE.InstancedMesh;
  private particlePool: ParticleSlot[] = [];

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
  private perfFrameCount = 0;
  private perfFrameTimeAcc = 0;
  private perfScaledDown = false;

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
  ) {
    this.container = container;
    this.config = config;
    this.stadium = getStadiumById(config.stadiumId);
    this.onHudUpdate = onHudUpdate;
    this.onMatchEnd = onMatchEnd;
    this.timeRemaining = config.durationSec;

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
    this.sharedCharAssets = createSharedCharacterAssets(maxAniso);

    this.setupLights();
    this.buildFloatingStadium(maxAniso);
    this.buildBall();
    this.buildParticles();
    this.buildTrajectoryPreview();
    this.buildTeams(maxAniso);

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
    const aiColor = this.config.faction === 'fairies' ? '#a855f7' : '#ec4899';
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

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    hexColor: string,
    count: number,
    speed: number,
    scale = 1,
  ): void {
    let spawned = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE && spawned < count; i++) {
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
    teamSize: 3 | 6,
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
    const aiKitPrimary = this.config.faction === 'fairies' ? '#7e22ce' : '#ec4899';
    const aiKitSecondary = this.config.faction === 'fairies' ? '#38bdf8' : '#fde047';
    const aiRingTex = this.trackTex(createRingTexture(aiKitPrimary));

    const teamSize = this.config.teamSize === 6 ? 6 : 3;
    const ownRoster = this.config.faction === 'fairies' ? FAIRIES_ROSTER : WITCHES_ROSTER;
    const oppRoster = this.config.faction === 'fairies' ? WITCHES_ROSTER : FAIRIES_ROSTER;

    // Build player squad of size 3 or 6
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

    finalPlayerChars.forEach((def, idx) => {
      const slot = playerSlots[idx];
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
        rig,
      });
    });

    // Build AI squad of matching size 3 or 6
    const aiSlots = this.getFormationSlots(teamSize, 'ai');
    const aiChars = oppRoster.slice(0, teamSize);

    aiChars.forEach((def, idx) => {
      const slot = aiSlots[idx];
      const rig = buildHyperRealisticCharacter(
        def,
        aiKitPrimary,
        aiKitSecondary,
        def.faction === 'witches' ? 'shadow' : 'iridescent',
        this.isLowPowerMode,
        this.sharedCharAssets,
        shadowTex,
        aiRingTex,
        this.trackGeo,
        this.trackMat,
        this.trackTex,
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
    const active = this.players[this.activePlayerIndex];
    if (held && !this.input.flyHeld && active && active.def.faction === 'fairies') {
      if (
        !this.isPaused &&
        !this.matchEnded &&
        !this.goalPauseTimer &&
        active.y <= 0.08 &&
        active.stunTimer <= 0 &&
        active.slideTimer <= 0 &&
        active.flightFuel >= 10
      ) {
        active.vy = 8.9;
        active.y = 0.09;
        active.flightFuel = Math.max(0, active.flightFuel - 8);
        active.isFlying = true;
        active.flutterSoundTimer = 0.28;
        soundEngine.playJump();
        this.spawnParticles(active.x, 0.45, active.z, active.def.wingColor, 12, 4.4, 0.9);
      }
    }
    this.input.flyHeld = held;
  }

  public togglePause(): void {
    this.isPaused = !this.isPaused;
    soundEngine.setStadiumPaused(this.isPaused);
    this.emitHud();
  }

  private resetPositions(): void {
    this.ballPos = { x: 0, y: BALL_RADIUS, z: 0 };
    this.ballVel = { x: 0, y: 0, z: 0 };
    this.ballOwner = null;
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
      p.yaw = p.team === 'player' ? Math.PI / 2 : -Math.PI / 2;
    }
    this.activePlayerIndex = 0;
  }

  private updateCameraTransform(dt: number): void {
    const aspect = this.camera.aspect || 1.6;
    // Horizontal scrolling camera smoothly follows ball across the 60-unit pitch
    const targetX = THREE.MathUtils.clamp(this.ballPos.x * 0.72, -19.5, 19.5);
    const targetZ = THREE.MathUtils.clamp(this.ballPos.z * 0.45, -6.5, 6.5);

    this.camTargetX = THREE.MathUtils.damp(this.camTargetX, targetX, 4.2, dt);
    this.camTargetZ = THREE.MathUtils.damp(this.camTargetZ, targetZ, 4.2, dt);

    const zoomFactor = aspect < 1.0 ? 1.48 : aspect < 1.35 ? 1.2 : 1.0;
    this.camera.position.set(
      this.camTargetX,
      23.5 * zoomFactor,
      this.camTargetZ + 25.5 * zoomFactor,
    );
    this.camera.lookAt(this.camTargetX, 0, this.camTargetZ);
  }

  private stepSimulation(dt: number): void {
    if (this.isPaused || this.matchEnded) return;

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) {
        this.bannerText = null;
      }
    }

    if (this.goalPauseTimer > 0) {
      this.goalPauseTimer = Math.max(0, this.goalPauseTimer - dt);
      if (this.goalPauseTimer === 0) {
        this.resetPositions();
        soundEngine.playWhistle();
      }
      this.updateParticles(dt);
      return;
    }

    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.matchEnded = true;
      soundEngine.playWhistle();
      this.emitHud();
      this.onMatchEnd({ ...this.stats });
      return;
    }

    this.playerMagicCharge = Math.min(100, this.playerMagicCharge + dt * 7.0);
    this.aiMagicCharge = Math.min(100, this.aiMagicCharge + dt * 4.8);

    if (this.ballPickupLock > 0) this.ballPickupLock = Math.max(0, this.ballPickupLock - dt);
    if (this.ballMagicShotTimer > 0) {
      this.ballMagicShotTimer = Math.max(0, this.ballMagicShotTimer - dt);
    }

    const activePlayer = this.players[this.activePlayerIndex];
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

      if (p.stunTimer > 0) {
        p.vx *= 0.86;
        p.vz *= 0.86;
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

      // Fairy Jump & Wing Flight vertical physics
      const isHumanControlled = p.team === 'player' && i === this.activePlayerIndex;
      const aiWantsAerial =
        !isHumanControlled &&
        p.def.faction === 'fairies' &&
        p.role !== 'gk' &&
        p.flightFuel > 32 &&
        ((!this.ballOwner &&
          this.ballPos.y > 1.35 &&
          Math.hypot(this.ballPos.x - p.x, this.ballPos.z - p.z) < 4.4) ||
          (this.ballOwner === p &&
            this.players.some(
              (other) =>
                other.team !== p.team &&
                other.slideTimer > 0 &&
                Math.hypot(other.x - p.x, other.z - p.z) < 3.0,
            )));

      const wantsFly =
        p.def.faction === 'fairies' &&
        p.stunTimer <= 0 &&
        p.slideTimer <= 0 &&
        (isHumanControlled ? this.input.flyHeld : aiWantsAerial);

      if (wantsFly && p.flightFuel > 0) {
        if (p.y <= 0.05 && p.vy <= 0 && p.flightFuel >= 10) {
          p.vy = 8.9;
          p.y = 0.07;
          p.flightFuel = Math.max(0, p.flightFuel - 8);
          p.isFlying = true;
          p.flutterSoundTimer = 0.26;
          if (isHumanControlled) soundEngine.playJump();
          this.spawnParticles(p.x, 0.45, p.z, p.def.wingColor, 10, 4.2, 0.85);
        } else if (p.y > 0.05) {
          p.isFlying = true;
          p.flightFuel = Math.max(0, p.flightFuel - dt * 28);
          const targetHoverY = 2.55;
          const targetVy =
            p.y < targetHoverY
              ? THREE.MathUtils.clamp((targetHoverY - p.y) * 3.8, 0.7, 6.2)
              : -0.35;
          p.vy = THREE.MathUtils.damp(p.vy, targetVy, 6.5, dt);
          p.flutterSoundTimer -= dt;
          if (p.flutterSoundTimer <= 0) {
            p.flutterSoundTimer = 0.28;
            if (isHumanControlled) soundEngine.playWingFlutter();
          }
          if (Math.random() < 0.45) {
            this.spawnParticles(p.x, p.y + 0.75, p.z, p.def.wingColor, 1, 1.8, 0.65);
          }
        }
      } else {
        p.isFlying = false;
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

      if (p.y <= 0.02 && p.def.faction === 'fairies') {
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
    this.updateBall(dt);
    this.updateParticles(dt);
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
    // Grounded, realistic pace so building attacks across 60-unit pitch takes tactical time
    const baseSpeed = 4.15 + p.def.stats.speed * 0.22;
    const isAiming = this.input.shootHeld && this.ballOwner === p;
    const mult =
      (p.dashTimer > 0 ? 1.55 : 1.0) *
      (p.boostTimer > 0 ? 1.28 : 1.0) *
      (p.y > 0.25 ? (p.isFlying ? 1.24 : 1.08) : 1.0) *
      (p.slowTimer > 0 ? 0.58 : 1.0) *
      (this.ballOwner === p ? 0.92 : 1.0) *
      (isAiming ? 0.35 : 1.0);

    const mx = this.input.moveX;
    const mz = this.input.moveY;
    const mag = Math.hypot(mx, mz);
    let targetVx = 0;
    let targetVz = 0;
    if (mag > 0.08) {
      const nx = mx / Math.max(1, mag);
      const nz = mz / Math.max(1, mag);
      targetVx = nx * baseSpeed * mult;
      targetVz = nz * baseSpeed * mult;
    }

    p.vx = THREE.MathUtils.damp(p.vx, targetVx, 9.5, dt);
    p.vz = THREE.MathUtils.damp(p.vz, targetVz, 9.5, dt);
  }

  private controlAiPlayer(p: PlayerEntity, dt: number): void {
    const diffSpeed =
      p.team === 'player'
        ? 0.95
        : this.config.difficulty === 'leggenda'
        ? 1.08
        : this.config.difficulty === 'incantatore'
        ? 0.9
        : 0.74;
    const baseSpeed = (3.85 + p.def.stats.speed * 0.2) * diffSpeed;
    const mult =
      (p.dashTimer > 0 ? 1.48 : 1.0) *
      (p.boostTimer > 0 ? 1.25 : 1.0) *
      (p.y > 0.25 ? (p.isFlying ? 1.2 : 1.06) : 1.0) *
      (p.slowTimer > 0 ? 0.58 : 1.0) *
      (this.ballOwner === p ? 0.92 : 1.0);

    let targetX = p.homeX;
    let targetZ = p.homeZ;
    const attackDir = p.team === 'player' ? 1 : -1;

    if (p.role === 'gk') {
      const goalX = p.team === 'player' ? -PITCH_HALF_W + 1.8 : PITCH_HALF_W - 1.8;
      targetX = goalX;
      targetZ = THREE.MathUtils.clamp(
        this.ballPos.z * 0.5,
        -GOAL_HALF_W + 0.4,
        GOAL_HALF_W - 0.4,
      );
      if (this.ballOwner === p) {
        this.passBall(p);
        return;
      }
    } else if (this.ballOwner === p) {
      const goalX = attackDir * PITCH_HALF_W;
      targetX = goalX;
      targetZ = THREE.MathUtils.clamp(p.z * 0.7, -3.2, 3.2);

      const distToGoal = Math.hypot(goalX - p.x, 0 - p.z);
      if (
        p.team === 'ai' &&
        this.aiMagicCharge >= 100 &&
        distToGoal < 16.5 &&
        Math.random() < dt * 1.4
      ) {
        this.castMagicPower(p);
        this.aiMagicCharge = 0;
      } else if (distToGoal < 13.5 && Math.random() < dt * 2.1) {
        this.shootBall(p, 0.92, false);
      } else if (Math.random() < dt * 0.45) {
        this.passBall(p);
      }
    } else {
      const isTeamWithBall = this.ballOwner?.team === p.team;
      if (isTeamWithBall) {
        // Spread dynamically by tactical role
        const advance =
          p.role === 'fwd' ? 9.5 : p.role === 'mid' ? 4.5 : -2.5;
        targetX = THREE.MathUtils.clamp(
          this.ballPos.x + attackDir * advance,
          -PITCH_HALF_W + 4,
          PITCH_HALF_W - 4,
        );
        targetZ = p.homeZ;
      } else {
        const isClosestChaser = this.isClosestFieldTeammateToBall(p);
        if (isClosestChaser) {
          targetX = this.ballPos.x;
          targetZ = this.ballPos.z;
          if (
            p.team === 'ai' &&
            this.ballOwner &&
            this.ballOwner.team === 'player' &&
            p.slideCooldown <= 0 &&
            this.config.difficulty !== 'apprendista'
          ) {
            const distBall = Math.hypot(this.ballPos.x - p.x, this.ballPos.z - p.z);
            const rate = this.config.difficulty === 'leggenda' ? 0.95 : 0.42;
            if (distBall > 1.3 && distBall < 3.1 && Math.random() < dt * rate) {
              this.startSlideTackle(p, false);
              return;
            }
          }
        } else {
          // Hold tactical zone shifting gently toward ball
          targetX = THREE.MathUtils.clamp(
            p.homeX * 0.55 + this.ballPos.x * 0.45,
            -PITCH_HALF_W + 4,
            PITCH_HALF_W - 4,
          );
          targetZ = p.homeZ * 0.65 + this.ballPos.z * 0.35;
        }
      }
    }

    const dx = targetX - p.x;
    const dz = targetZ - p.z;
    const dist = Math.hypot(dx, dz);
    let targetVx = 0;
    let targetVz = 0;
    if (dist > 0.4) {
      targetVx = (dx / dist) * baseSpeed * mult;
      targetVz = (dz / dist) * baseSpeed * mult;
    }

    p.vx = THREE.MathUtils.damp(p.vx, targetVx, 8.5, dt);
    p.vz = THREE.MathUtils.damp(p.vz, targetVz, 8.5, dt);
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
  }

  private passBall(passer: PlayerEntity): void {
    // Pick best forward/nearest teammate in facing or open lane
    const teammates = this.players.filter(
      (p) => p.team === passer.team && p.id !== passer.id && p.role !== 'gk',
    );
    if (teammates.length === 0) return;

    const aimX = Math.sin(passer.yaw);
    const aimZ = Math.cos(passer.yaw);
    let bestTarget = teammates[0];
    let bestScore = -Infinity;

    for (const tm of teammates) {
      const dx = tm.x - passer.x;
      const dz = tm.z - passer.z;
      const dist = Math.max(0.5, Math.hypot(dx, dz));
      const align = (dx / dist) * aimX + (dz / dist) * aimZ;
      const score = align * 2.2 - dist * 0.05;
      if (score > bestScore) {
        bestScore = score;
        bestTarget = tm;
      }
    }

    const dx = bestTarget.x + bestTarget.vx * 0.35 - this.ballPos.x;
    const dz = bestTarget.z + bestTarget.vz * 0.35 - this.ballPos.z;
    const dist = Math.max(0.1, Math.hypot(dx, dz));
    const speed = THREE.MathUtils.clamp(12 + dist * 0.42, 12, 22) * this.stadium.ballSpeedBonus;

    this.ballOwner = null;
    this.ballPickupLock = 0.2;
    this.ballVel.x = (dx / dist) * speed;
    this.ballVel.z = (dz / dist) * speed;
    this.ballVel.y = 1.85;
    passer.kickTimer = 0.32;

    if (passer.team === 'player') {
      this.stats.passes++;
      this.playerMagicCharge = Math.min(100, this.playerMagicCharge + 8);
      const targetIdx = this.players.indexOf(bestTarget);
      if (targetIdx !== -1 && bestTarget.role !== 'gk') {
        this.activePlayerIndex = targetIdx;
      }
    }
    soundEngine.playPass();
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
      aimZ = (Math.random() - 0.5) * (GOAL_HALF_W * 1.45);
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
    this.computeAimedShotVelocity(shooter, powerFactor, isMagic, this.shotVelScratch);

    this.ballOwner = null;
    this.ballPickupLock = 0.25;
    this.ballVel.x = this.shotVelScratch.x;
    this.ballVel.z = this.shotVelScratch.z;
    this.ballVel.y = this.shotVelScratch.y;
    shooter.kickTimer = 0.36;

    if (isMagic) {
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
      isMagic ? 22 : 10,
      5.5,
      1,
    );
    soundEngine.playKick(isMagic ? 1.5 : powerFactor);
  }

  private castMagicPower(caster: PlayerEntity): void {
    caster.castTimer = 0.6;
    soundEngine.playMagicCast();

    this.bannerText = `${caster.def.name}: ${caster.def.powerName}!`;
    this.bannerTone = 'magic';
    this.bannerTimer = 1.7;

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
          this.ballPos.x = caster.x + Math.sin(caster.yaw) * 0.8;
          this.ballPos.z = caster.z + Math.cos(caster.yaw) * 0.8;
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
        const goalDir = caster.team === 'player' ? 1 : -1;
        if (this.ballOwner === caster) {
          caster.x = THREE.MathUtils.clamp(
            caster.x + goalDir * 7.2,
            -PITCH_HALF_W + 2,
            PITCH_HALF_W - 2,
          );
          this.ballPos.x = caster.x + goalDir * 0.8;
        } else {
          caster.x = THREE.MathUtils.clamp(
            this.ballPos.x - goalDir * 0.9,
            -PITCH_HALF_W + 2,
            PITCH_HALF_W - 2,
          );
          caster.z = this.ballPos.z;
          this.ballOwner = caster;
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
        if (Math.abs(a.y - b.y) > 1.05) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minDist = PLAYER_RADIUS * 1.55;
        if (dist < minDist && dist > 0.001) {
          const overlap = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;

          if (a.team !== b.team && this.ballPickupLock <= 0) {
            if (this.ballOwner === a && (b.dashTimer > 0 || b.slideTimer > 0 || Math.random() < 0.12)) {
              this.ballOwner = b;
              this.ballPickupLock = 0.42;
              a.stunTimer = Math.max(a.stunTimer, b.slideTimer > 0 ? 0.75 : 0.35);
              if (b.team === 'player') this.stats.steals++;
              soundEngine.playSteal();
            } else if (this.ballOwner === b && (a.dashTimer > 0 || a.slideTimer > 0 || Math.random() < 0.12)) {
              this.ballOwner = a;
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

  private updateBall(dt: number): void {
    if (this.ballOwner) {
      const owner = this.ballOwner;
      const fwdX = Math.sin(owner.yaw);
      const fwdZ = Math.cos(owner.yaw);
      this.ballPos.x = owner.x + fwdX * 0.72;
      this.ballPos.z = owner.z + fwdZ * 0.72;
      this.ballPos.y = owner.y > 0.05 ? owner.y + BALL_RADIUS + 0.14 : BALL_RADIUS;
      this.ballVel.x = owner.vx;
      this.ballVel.z = owner.vz;
      this.ballVel.y = owner.vy;
      this.ballMesh.rotation.z -= owner.vx * dt * 1.5;
      this.ballMesh.rotation.x += owner.vz * dt * 1.5;
    } else {
      const gravity = 20 * this.stadium.gravityScale;
      this.ballVel.y -= gravity * dt;
      this.ballPos.x += this.ballVel.x * dt;
      this.ballPos.y += this.ballVel.y * dt;
      this.ballPos.z += this.ballVel.z * dt;

      if (this.ballPos.y < BALL_RADIUS) {
        this.ballPos.y = BALL_RADIUS;
        if (Math.abs(this.ballVel.y) > 1.8) {
          soundEngine.playBounce(Math.abs(this.ballVel.y) * 0.14);
          this.ballVel.y = -this.ballVel.y * 0.56;
        } else {
          this.ballVel.y = 0;
        }
      }

      const drag = Math.exp(-1.15 * dt);
      this.ballVel.x *= drag;
      this.ballVel.z *= drag;

      this.ballMesh.rotation.z -= this.ballVel.x * dt * 1.6;
      this.ballMesh.rotation.x += this.ballVel.z * dt * 1.6;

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

      if (this.ballPos.z < -PITCH_HALF_D + BALL_RADIUS) {
        this.ballPos.z = -PITCH_HALF_D + BALL_RADIUS;
        soundEngine.playBounce(Math.abs(this.ballVel.z) * 0.08);
        this.ballVel.z = Math.abs(this.ballVel.z) * 0.82;
      } else if (this.ballPos.z > PITCH_HALF_D - BALL_RADIUS) {
        this.ballPos.z = PITCH_HALF_D - BALL_RADIUS;
        soundEngine.playBounce(Math.abs(this.ballVel.z) * 0.08);
        this.ballVel.z = -Math.abs(this.ballVel.z) * 0.82;
      }

      const inGoalMouthZ = Math.abs(this.ballPos.z) < GOAL_HALF_W - BALL_RADIUS * 0.35;
      const inGoalHeight = this.ballPos.y < GOAL_HEIGHT;

      if (this.ballPos.x > PITCH_HALF_W + BALL_RADIUS) {
        if (inGoalMouthZ && inGoalHeight) {
          this.scoreGoal('player');
          return;
        }
        this.ballPos.x = PITCH_HALF_W - BALL_RADIUS;
        soundEngine.playBounce(Math.abs(this.ballVel.x) * 0.08);
        this.ballVel.x = -Math.abs(this.ballVel.x) * 0.78;
      } else if (this.ballPos.x < -PITCH_HALF_W - BALL_RADIUS) {
        if (inGoalMouthZ && inGoalHeight) {
          this.scoreGoal('ai');
          return;
        }
        this.ballPos.x = -PITCH_HALF_W + BALL_RADIUS;
        soundEngine.playBounce(Math.abs(this.ballVel.x) * 0.08);
        this.ballVel.x = Math.abs(this.ballVel.x) * 0.78;
      }

      if (this.ballPickupLock <= 0) {
        for (let i = 0; i < this.players.length; i++) {
          const p = this.players[i];
          if (p.stunTimer > 0) continue;
          const verticalDiff = Math.abs(this.ballPos.y - (p.y + BALL_RADIUS));
          if (verticalDiff > 1.55) continue;
          const dist = Math.hypot(p.x - this.ballPos.x, p.z - this.ballPos.z);
          const reach = p.role === 'gk' ? 1.45 : p.y > 0.2 ? 1.15 : 0.96;
          if (dist < reach) {
            if (p.role === 'gk' && this.ballMagicShotTimer > 0 && Math.random() < 0.35) {
              this.ballVel.y = 3.2;
              this.ballPickupLock = 0.25;
              break;
            }
            this.ballOwner = p;
            if (p.team === 'player' && p.role !== 'gk') {
              this.activePlayerIndex = i;
            }
            if (p.role === 'gk') {
              this.passBall(p);
            }
            break;
          }
        }
      }
    }

    this.ballGroup.position.set(this.ballPos.x, this.ballPos.y, this.ballPos.z);
    const heightScale = THREE.MathUtils.clamp(1 - (this.ballPos.y - BALL_RADIUS) * 0.14, 0.38, 1);
    this.ballShadow.position.set(this.ballPos.x, 0.025, this.ballPos.z);
    this.ballShadow.scale.setScalar(heightScale);
  }

  private scoreGoal(scoringTeam: 'player' | 'ai'): void {
    this.goalPauseTimer = 2.1;
    this.ballOwner = null;
    this.ballVel.x *= 0.2;
    this.ballVel.z *= 0.2;

    if (scoringTeam === 'player') {
      this.stats.playerScore++;
      if (this.ballMagicShotTimer > 0) {
        this.stats.magicGoals++;
      }
      this.bannerText = this.ballMagicShotTimer > 0 ? 'SUPER GOAL MAGICO!' : 'GOAL!';
      this.bannerTone = 'goal_player';
      this.playerMagicCharge = Math.min(100, this.playerMagicCharge + 25);
      soundEngine.playGoal(true);
      this.spawnParticles(PITCH_HALF_W, 1.6, 0, this.config.kitPrimary, 34, 8.8, 1.4);
    } else {
      this.stats.aiScore++;
      this.bannerText = 'GOAL AVVERSARIO!';
      this.bannerTone = 'goal_ai';
      this.playerMagicCharge = Math.min(100, this.playerMagicCharge + 35);
      soundEngine.playGoal(false);
      this.spawnParticles(-PITCH_HALF_W, 1.6, 0, '#a855f7', 28, 8.2, 1.3);
    }
    this.bannerTimer = 2.0;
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

      // Articulated 3D kinematics: stride, flight/jump, slide tackle, knee bend, arm swing, kick, cast, wing flap
      if (p.stunTimer > 0) {
        rig.bodyPivot.position.y = p.y;
        rig.torso.rotation.x = 0.12;
        rig.torso.rotation.z = Math.sin(elapsed * 18) * 0.18;
        rig.legL.rotation.x = 0;
        rig.legR.rotation.x = 0;
        rig.kneeL.rotation.x = 0.2;
        rig.kneeR.rotation.x = 0.2;
      } else if (p.slideTimer > 0) {
        const s = Math.sin((p.slideTimer / 0.44) * Math.PI);
        rig.bodyPivot.position.y = p.y - 0.34 * s;
        rig.torso.rotation.x = -0.78 * s;
        rig.torso.rotation.z = 0.14 * s;
        rig.legR.rotation.x = -1.38 * s;
        rig.kneeR.rotation.x = 0.08;
        rig.legL.rotation.x = 0.42 * s;
        rig.kneeL.rotation.x = 1.35 * s;
        rig.armL.rotation.z = -1.05 * s;
        rig.armR.rotation.z = 1.05 * s;
        rig.armL.rotation.x = 0.35 * s;
        rig.armR.rotation.x = -0.25 * s;
      } else if (p.castTimer > 0) {
        rig.bodyPivot.position.y = p.y + 0.32 + Math.sin(elapsed * 14) * 0.06;
        rig.torso.rotation.x = -0.15;
        rig.torso.rotation.z = 0;
        rig.armL.rotation.z = -2.4;
        rig.armR.rotation.z = 2.4;
        rig.legL.rotation.x = 0.25;
        rig.legR.rotation.x = -0.25;
        rig.kneeL.rotation.x = 0.45;
        rig.kneeR.rotation.x = 0.3;
      } else if (p.kickTimer > 0) {
        const k = p.kickTimer / 0.36;
        rig.bodyPivot.position.y = p.y + 0.06;
        rig.torso.rotation.x = 0.18;
        rig.torso.rotation.z = 0;
        rig.legR.rotation.x = -Math.sin(k * Math.PI) * 1.15;
        rig.kneeR.rotation.x = Math.sin(k * Math.PI) * 0.35;
        rig.legL.rotation.x = 0.2;
        rig.kneeL.rotation.x = 0.25;
        rig.armL.rotation.x = -0.65;
        rig.armR.rotation.x = 0.55;
        rig.armL.rotation.z = 0;
        rig.armR.rotation.z = 0;
      } else if (p.y > 0.14) {
        // Fairy Jump & Wing Flight aerial glide pose
        const hoverBob = p.isFlying ? Math.sin(elapsed * 10 + i) * 0.05 : 0;
        rig.bodyPivot.position.y = p.y + hoverBob;
        rig.torso.rotation.x = p.isFlying ? 0.32 + Math.min(0.22, speed * 0.03) : 0.14;
        rig.torso.rotation.z = 0;
        rig.legL.rotation.x = 0.34;
        rig.legR.rotation.x = 0.18;
        rig.kneeL.rotation.x = 0.55;
        rig.kneeR.rotation.x = 0.72;
        rig.armL.rotation.x = -0.35;
        rig.armR.rotation.x = -0.35;
        rig.armL.rotation.z = -0.92;
        rig.armR.rotation.z = 0.92;
      } else if (isMoving) {
        const stride = Math.sin(p.animPhase);
        const strideAmp = Math.min(0.85, speed * 0.14);
        rig.bodyPivot.position.y = Math.abs(Math.cos(p.animPhase)) * 0.07;
        rig.torso.rotation.x = Math.min(0.24, speed * 0.04);
        rig.torso.rotation.z = 0;
        rig.legL.rotation.x = stride * strideAmp;
        rig.legR.rotation.x = -stride * strideAmp;
        rig.kneeL.rotation.x = Math.max(0, -stride) * 0.72;
        rig.kneeR.rotation.x = Math.max(0, stride) * 0.72;
        rig.armL.rotation.x = -stride * strideAmp * 0.85;
        rig.armR.rotation.x = stride * strideAmp * 0.85;
        rig.armL.rotation.z = -0.18;
        rig.armR.rotation.z = 0.18;
      } else {
        // Breathing idle stance
        rig.bodyPivot.position.y = Math.sin(p.animPhase) * 0.02;
        rig.torso.rotation.x = 0;
        rig.torso.rotation.z = 0;
        rig.legL.rotation.x = 0.04;
        rig.legR.rotation.x = -0.04;
        rig.kneeL.rotation.x = 0.08;
        rig.kneeR.rotation.x = 0.08;
        rig.armL.rotation.x = 0;
        rig.armR.rotation.x = 0;
        rig.armL.rotation.z = -0.18;
        rig.armR.rotation.z = 0.18;
      }

      // Iridescent wing flutter (faster and wider during fairy flight)
      const wingFreq = p.isFlying ? 24 : p.castTimer > 0 ? 18 : isMoving ? 12 : 5.5;
      const wingAmp = p.isFlying ? 0.5 : 0.34;
      const flap = Math.sin(elapsed * wingFreq + i) * wingAmp;
      rig.wingL.rotation.y = 0.35 + flap;
      rig.wingR.rotation.y = -0.35 - flap;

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
      auraMat.opacity = p.castTimer > 0 || p.boostTimer > 0 || p.isFlying ? 0.32 : 0;
      rig.auraMesh.position.y = p.y + 0.95;
      rig.auraMesh.rotation.y = elapsed * 3.0;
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
    this.onHudUpdate({
      playerScore: this.stats.playerScore,
      aiScore: this.stats.aiScore,
      timeRemaining: this.timeRemaining,
      playerMagicCharge: this.playerMagicCharge,
      aiMagicCharge: this.aiMagicCharge,
      activeCharacterName: active ? active.def.name : 'Bluma',
      activePowerName: active ? active.def.powerName : 'Magia',
      hasBall,
      isSliding: active ? active.slideTimer > 0 : false,
      slideCooldownRatio: active ? Math.min(1, active.slideCooldown / 1.2) : 0,
      isAimingShot: Boolean(hasBall && this.input.shootHeld),
      shootChargeRatio: hasBall && this.input.shootHeld ? Math.min(1, this.shootChargeTime / 0.85) : 0,
      canFly: Boolean(active && active.def.faction === 'fairies'),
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
    });
  }

  private startLoop(): void {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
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

      // Adaptive performance guard: step down DPR/shadows if frame times stay sluggish on tablet
      if (!this.isSoftwareGl && !this.perfScaledDown && !this.isPaused && rawDt > 0 && rawDt < 0.25) {
        this.perfFrameCount++;
        this.perfFrameTimeAcc += rawDt;
        if (this.perfFrameCount >= 40) {
          const avg = this.perfFrameTimeAcc / this.perfFrameCount;
          this.perfFrameCount = 0;
          this.perfFrameTimeAcc = 0;
          if (avg > 0.028) {
            this.perfScaledDown = true;
            this.renderer.setPixelRatio(1);
            if (this.renderer.shadowMap.enabled) {
              this.renderer.shadowMap.enabled = false;
            }
          }
        }
      }

      this.stepSimulation(dt);
      this.updateVisuals(dt, elapsed);
      this.updateCameraTransform(dt);

      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.12) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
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
