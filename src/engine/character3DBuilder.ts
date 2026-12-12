import * as THREE from 'three';
import type { CharacterDef, WingStyle } from '../types/game';

export interface Character3DRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  ringMesh: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  auraMesh: THREE.Mesh;
}

export interface SharedCharacterAssets {
  fabricBump: THREE.CanvasTexture;
  hairBump: THREE.CanvasTexture;
  geometries: {
    hip: THREE.BufferGeometry;
    belt: THREE.BufferGeometry;
    torso: THREE.BufferGeometry;
    collar: THREE.BufferGeometry;
    emblem: THREE.BufferGeometry;
    neck: THREE.BufferGeometry;
    head: THREE.BufferGeometry;
    ear: THREE.BufferGeometry;
    hairCap: THREE.BufferGeometry;
    frontBang: THREE.BufferGeometry;
    tiara: THREE.BufferGeometry;
    sleeve: THREE.BufferGeometry;
    upperArm: THREE.BufferGeometry;
    elbowJoint: THREE.BufferGeometry;
    forearm: THREE.BufferGeometry;
    wrist: THREE.BufferGeometry;
    hand: THREE.BufferGeometry;
    thigh: THREE.BufferGeometry;
    kneeJoint: THREE.BufferGeometry;
    calfSock: THREE.BufferGeometry;
    bootUpper: THREE.BufferGeometry;
    bootSole: THREE.BufferGeometry;
    shadow: THREE.BufferGeometry;
    ring: THREE.BufferGeometry;
    aura: THREE.BufferGeometry;
  };
  soleMat: THREE.Material;
  dispose: () => void;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function shadeHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  const r = clampByte(c.r * 255 * factor);
  const g = clampByte(c.g * 255 * factor);
  const b = clampByte(c.b * 255 * factor);
  return `rgb(${r},${g},${b})`;
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const a = new THREE.Color(hexA);
  const b = new THREE.Color(hexB);
  a.lerp(b, t);
  return `rgb(${clampByte(a.r * 255)},${clampByte(a.g * 255)},${clampByte(a.b * 255)})`;
}

export function createSharedCharacterAssets(
  maxAnisotropy: number,
  lowPowerMode = false,
): SharedCharacterAssets {
  // 1. Athletic micro-weave fabric bump map (shared across all jerseys & shorts)
  const fabricSize = 128;
  const fabricCanvas = document.createElement('canvas');
  fabricCanvas.width = fabricSize;
  fabricCanvas.height = fabricSize;
  const fCtx = fabricCanvas.getContext('2d')!;
  fCtx.fillStyle = '#808080';
  fCtx.fillRect(0, 0, fabricSize, fabricSize);
  for (let y = 0; y < fabricSize; y += 2) {
    for (let x = 0; x < fabricSize; x += 2) {
      const weave = ((x >> 1) + (y >> 1)) % 2 === 0 ? 152 : 104;
      fCtx.fillStyle = `rgb(${weave},${weave},${weave})`;
      fCtx.fillRect(x, y, 2, 2);
    }
  }
  const fabricBump = new THREE.CanvasTexture(fabricCanvas);
  fabricBump.wrapS = THREE.RepeatWrapping;
  fabricBump.wrapT = THREE.RepeatWrapping;
  fabricBump.repeat.set(6, 6);
  fabricBump.anisotropy = Math.min(4, maxAnisotropy);
  fabricBump.needsUpdate = true;

  // 2. Anisotropic hair strand bump map (shared across all hairstyles)
  const hairSize = 128;
  const hairCanvas = document.createElement('canvas');
  hairCanvas.width = hairSize;
  hairCanvas.height = hairSize;
  const hCtx = hairCanvas.getContext('2d')!;
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, hairSize, hairSize);
  for (let x = 0; x < hairSize; x += 2) {
    const shade = 92 + ((x * 37) % 72);
    hCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    hCtx.fillRect(x, 0, 2, hairSize);
  }
  const hairBump = new THREE.CanvasTexture(hairCanvas);
  hairBump.wrapS = THREE.RepeatWrapping;
  hairBump.wrapT = THREE.RepeatWrapping;
  hairBump.repeat.set(4, 2);
  hairBump.anisotropy = Math.min(4, maxAnisotropy);
  hairBump.needsUpdate = true;

  // 3. Shared sculpted anatomical geometries (built once, reused by all 6-12 players)
  const latheSegs = lowPowerMode ? 12 : 18;
  const limbSegs = lowPowerMode ? 10 : 14;
  const sphereW = lowPowerMode ? 16 : 24;
  const sphereH = lowPowerMode ? 12 : 20;

  // Contoured athletic shorts / pelvis
  const hip = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.04),
      new THREE.Vector2(0.245, -0.03),
      new THREE.Vector2(0.235, 0.05),
      new THREE.Vector2(0.205, 0.14),
      new THREE.Vector2(0.162, 0.22),
      new THREE.Vector2(0.148, 0.24),
    ],
    latheSegs,
  );

  const belt = new THREE.TorusGeometry(0.168, 0.022, lowPowerMode ? 6 : 8, lowPowerMode ? 14 : 20);

  // Anatomically contoured athletic torso (narrow waist -> sculpted ribcage/chest -> broad shoulder bevel -> neckline)
  const torso = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.148, 0.0),
      new THREE.Vector2(0.162, 0.09),
      new THREE.Vector2(0.192, 0.22),
      new THREE.Vector2(0.214, 0.34),
      new THREE.Vector2(0.218, 0.43),
      new THREE.Vector2(0.165, 0.49),
      new THREE.Vector2(0.095, 0.525),
      new THREE.Vector2(0.068, 0.545),
    ],
    latheSegs,
  );

  // Athletic jersey neckline collar
  const collar = new THREE.TorusGeometry(0.088, 0.016, 6, lowPowerMode ? 12 : 18);

  const emblem = new THREE.OctahedronGeometry(0.052, 0);

  // Tapered anatomical neck with subtle trapezius flare
  const neck = new THREE.CylinderGeometry(0.056, 0.074, 0.15, lowPowerMode ? 8 : 12);

  // Sculpted head sphere
  const head = new THREE.SphereGeometry(0.198, sphereW, sphereH);

  // Subtle sculpted ears
  const ear = new THREE.SphereGeometry(0.032, 8, 8);

  // Cranial hair cap
  const hairCap = new THREE.SphereGeometry(
    0.212,
    lowPowerMode ? 14 : 22,
    lowPowerMode ? 10 : 16,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.59,
  );

  // Sculpted forehead framing bang lock (softens hairline dramatically)
  const frontBang = new THREE.ConeGeometry(0.052, 0.14, lowPowerMode ? 6 : 8);

  const tiara = new THREE.TorusGeometry(0.18, 0.015, 6, lowPowerMode ? 12 : 18, Math.PI * 0.86);

  // Short jersey sleeve cap at shoulder
  const sleeve = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.054, -0.115),
      new THREE.Vector2(0.062, -0.05),
      new THREE.Vector2(0.068, 0.025),
      new THREE.Vector2(0.048, 0.065),
      new THREE.Vector2(0.005, 0.075),
    ],
    limbSegs,
  );

  // Tapered upper arm (deltoid -> elbow)
  const upperArm = new THREE.CylinderGeometry(0.048, 0.041, 0.21, limbSegs);
  const elbowJoint = new THREE.SphereGeometry(0.041, 8, 8);

  // Tapered athletic forearm (elbow -> wrist)
  const forearm = new THREE.CylinderGeometry(0.041, 0.034, 0.19, limbSegs);
  const wrist = new THREE.CylinderGeometry(0.043, 0.041, 0.068, limbSegs);
  const hand = new THREE.SphereGeometry(0.044, 10, 8);

  // Anatomically contoured athletic thigh (strong upper quad tapering smoothly to knee)
  const thigh = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.052, -0.35),
      new THREE.Vector2(0.058, -0.26),
      new THREE.Vector2(0.072, -0.14),
      new THREE.Vector2(0.082, -0.04),
      new THREE.Vector2(0.068, 0.03),
      new THREE.Vector2(0.01, 0.05),
    ],
    limbSegs,
  );

  const kneeJoint = new THREE.SphereGeometry(0.054, 10, 8);

  // Anatomically sculpted lower leg / football sock (full calf muscle tapering to ankle)
  const calfSock = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.039, -0.29),
      new THREE.Vector2(0.044, -0.21),
      new THREE.Vector2(0.064, -0.11),
      new THREE.Vector2(0.062, -0.04),
      new THREE.Vector2(0.055, 0.0),
    ],
    limbSegs,
  );

  // Football cleat upper & studded dark soleplate
  const bootUpper = new THREE.CapsuleGeometry(0.052, 0.125, lowPowerMode ? 5 : 7, limbSegs);
  const bootSole = new THREE.BoxGeometry(0.104, 0.028, 0.235);

  const shadow = new THREE.PlaneGeometry(1.38, 1.38);
  const ring = new THREE.PlaneGeometry(1.78, 1.78);
  const aura = new THREE.CylinderGeometry(0.45, 0.65, 1.82, lowPowerMode ? 12 : 16, 1, true);

  const soleMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.78,
    metalness: 0.12,
  });

  const geometries = {
    hip,
    belt,
    torso,
    collar,
    emblem,
    neck,
    head,
    ear,
    hairCap,
    frontBang,
    tiara,
    sleeve,
    upperArm,
    elbowJoint,
    forearm,
    wrist,
    hand,
    thigh,
    kneeJoint,
    calfSock,
    bootUpper,
    bootSole,
    shadow,
    ring,
    aura,
  };

  return {
    fabricBump,
    hairBump,
    geometries,
    soleMat,
    dispose: () => {
      fabricBump.dispose();
      hairBump.dispose();
      soleMat.dispose();
      for (const geo of Object.values(geometries)) {
        geo.dispose();
      }
    },
  };
}

function createRealisticFaceTexture(char: CharacterDef, lowPower: boolean): THREE.CanvasTexture {
  const size = lowPower ? 256 : 512;
  const scale = size / 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  const vSize = 512;

  const skinDark = shadeHex(char.skinColor, 0.8);
  const skinWarmShadow = mixHex(char.skinColor, '#9a4f45', 0.24);
  const skinHighlight = mixHex(char.skinColor, '#ffffff', 0.26);

  // Base skin tone
  ctx.fillStyle = char.skinColor;
  ctx.fillRect(0, 0, vSize, vSize);

  const cx = vSize * 0.5;
  const cy = vSize * 0.52;

  // Soft jaw/chin & neck ambient occlusion gradient near lower pole
  const chinAo = ctx.createLinearGradient(0, cy + 38, 0, vSize);
  chinAo.addColorStop(0, 'rgba(90,45,35,0)');
  chinAo.addColorStop(0.45, 'rgba(90,45,35,0.16)');
  chinAo.addColorStop(1, 'rgba(70,32,26,0.28)');
  ctx.fillStyle = chinAo;
  ctx.fillRect(0, cy + 38, vSize, vSize - (cy + 38));

  // Forehead & cheekbone sculpted specular highlight
  const fGrad = ctx.createRadialGradient(cx, cy - 56, 8, cx, cy - 42, 102);
  fGrad.addColorStop(0, skinHighlight);
  fGrad.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  fGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = fGrad;
  ctx.fillRect(0, 0, vSize, vSize);
  ctx.globalAlpha = 1;

  // Subtle temple & side-of-face contour shading for 3D depth
  for (const dir of [-1, 1]) {
    const temple = ctx.createRadialGradient(cx + dir * 74, cy + 2, 10, cx + dir * 74, cy + 2, 54);
    temple.addColorStop(0, 'rgba(110,58,48,0.16)');
    temple.addColorStop(1, 'rgba(110,58,48,0)');
    ctx.fillStyle = temple;
    ctx.beginPath();
    ctx.arc(cx + dir * 74, cy + 2, 54, 0, Math.PI * 2);
    ctx.fill();

    // Rosy natural cheek blush + soft cheekbone highlight
    const blush = ctx.createRadialGradient(cx + dir * 40, cy + 16, 4, cx + dir * 40, cy + 16, 30);
    blush.addColorStop(0, 'rgba(232, 96, 118, 0.28)');
    blush.addColorStop(0.6, 'rgba(232, 96, 118, 0.11)');
    blush.addColorStop(1, 'rgba(232, 96, 118, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx + dir * 40, cy + 16, 30, 0, Math.PI * 2);
    ctx.fill();

    const cheekGlow = ctx.createRadialGradient(cx + dir * 36, cy + 8, 2, cx + dir * 36, cy + 8, 16);
    cheekGlow.addColorStop(0, 'rgba(255,255,255,0.22)');
    cheekGlow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cheekGlow;
    ctx.beginPath();
    ctx.arc(cx + dir * 36, cy + 8, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hyper-detailed expressive eyes
  for (const dir of [-1, 1]) {
    const ex = cx + dir * 28;
    const ey = cy - 6;

    // Orbital socket depth
    const sock = ctx.createRadialGradient(ex, ey - 3, 5, ex, ey, 24);
    sock.addColorStop(0, 'rgba(88,46,38,0.18)');
    sock.addColorStop(1, 'rgba(88,46,38,0)');
    ctx.fillStyle = sock;
    ctx.beginPath();
    ctx.arc(ex, ey, 24, 0, Math.PI * 2);
    ctx.fill();

    // Subtle upper eyelid crease
    ctx.strokeStyle = skinWarmShadow;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(ex, ey - 3.5, 14.5, 11.2, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Almond sclera with subtle top shadow under upper lid
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, 13.5, 9.6, 0, 0, Math.PI * 2);
    ctx.clip();

    const scleraGrad = ctx.createLinearGradient(ex, ey - 10, ex, ey + 10);
    scleraGrad.addColorStop(0, '#cbd5e1');
    scleraGrad.addColorStop(0.28, '#f8fafc');
    scleraGrad.addColorStop(1, '#f1f5f9');
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(ex - 16, ey - 12, 32, 24);

    // Multi-tone iris with dark limbal ring and radiant inner glow
    const irisY = ey + 0.6;
    const irisGrad = ctx.createRadialGradient(ex, irisY + 1.5, 1.5, ex, irisY, 8.6);
    irisGrad.addColorStop(0, mixHex(char.eyeColor, '#ffffff', 0.48));
    irisGrad.addColorStop(0.42, char.eyeColor);
    irisGrad.addColorStop(0.82, shadeHex(char.eyeColor, 0.55));
    irisGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ex, irisY, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle radial iris fibers
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.8;
    for (let ray = 0; ray < 10; ray++) {
      const a = (ray / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(a) * 3.5, irisY + Math.sin(a) * 3.5);
      ctx.lineTo(ex + Math.cos(a) * 7.6, irisY + Math.sin(a) * 7.6);
      ctx.stroke();
    }

    // Deep pupil
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, irisY, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Upper-eyelid cast shadow over top of iris
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(ex - 14, ey - 10, 28, 5.2);

    // Crisp dual specular catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2.8, ey - 2.3, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 2.8, ey + 2.5, 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Defined upper lash line with subtle outer flick
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 14.2, 10.2, 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();

    // Outer lash accent
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(ex + dir * 12.5, ey - 2.5);
    ctx.lineTo(ex + dir * 16.5, ey - 5.2);
    ctx.stroke();

    // Soft lower lash rim
    ctx.strokeStyle = 'rgba(40, 25, 25, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 12.6, 9.4, 0, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();

    // Natural tapered eyebrows
    ctx.strokeStyle = shadeHex(char.hairColor, 0.75);
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (char.faction === 'witches') {
      ctx.moveTo(ex - dir * 11, ey - 15.5);
      ctx.quadraticCurveTo(ex + dir * 2, ey - 21.5, ex + dir * 14, ey - 20.5);
    } else {
      ctx.moveTo(ex - dir * 12, ey - 16.5);
      ctx.quadraticCurveTo(ex, ey - 23.5, ex + dir * 13.5, ey - 17.5);
    }
    ctx.stroke();
  }

  // Sculpted nose bridge highlight, side contour & subtle nostrils
  const noseGrad = ctx.createLinearGradient(cx, cy - 4, cx, cy + 20);
  noseGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
  noseGrad.addColorStop(0.75, 'rgba(255,255,255,0.34)');
  noseGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = noseGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 9, 3.2, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(120,62,52,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 22, 6.2, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const dir of [-1, 1]) {
    ctx.fillStyle = 'rgba(95,46,38,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx + dir * 3.6, cy + 21.5, 1.9, 1.1, dir * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Natural contoured lips with cupid's bow & lower-lip gloss highlight
  const lipMain = char.faction === 'witches' ? '#9f1239' : '#e11d48';
  const lipUpper = shadeHex(lipMain, 0.82);

  // Subtle shadow under lower lip
  ctx.fillStyle = 'rgba(110,55,48,0.18)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 43.5, 9, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lower lip
  ctx.fillStyle = lipMain;
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy + 34.5);
  ctx.quadraticCurveTo(cx, cy + 43.5, cx + 13, cy + 34.5);
  ctx.quadraticCurveTo(cx, cy + 35.5, cx - 13, cy + 34.5);
  ctx.fill();

  // Upper lip with cupid's bow
  ctx.fillStyle = lipUpper;
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy + 34.5);
  ctx.quadraticCurveTo(cx - 5, cy + 30.8, cx, cy + 33.2);
  ctx.quadraticCurveTo(cx + 5, cy + 30.8, cx + 13, cy + 34.5);
  ctx.quadraticCurveTo(cx, cy + 36.2, cx - 13, cy + 34.5);
  ctx.fill();

  // Soft glossy highlight on lower lip
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 38.2, 4.6, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle hairline shadow at top of head
  const hairline = ctx.createLinearGradient(0, 0, 0, cy - 68);
  hairline.addColorStop(0, skinDark);
  hairline.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = hairline;
  ctx.fillRect(0, 0, vSize, cy - 68);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createJerseyTexture(
  kitPrimary: string,
  kitSecondary: string,
  accentColor: string,
  jerseyNumber: number,
  faction: CharacterDef['faction'],
  lowPower: boolean,
): THREE.CanvasTexture {
  // LatheGeometry UV layout:
  // u = 0 / 1 -> FRONT (+Z), u = 0.25 -> LEFT (+X), u = 0.5 -> BACK (-Z), u = 0.75 -> RIGHT (-X)
  // canvas y = 0 -> top (collar), canvas y = h -> bottom (waist)
  const w = lowPower ? 256 : 512;
  const h = lowPower ? 256 : 512;
  const scale = w / 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  const vW = 512;
  const vH = 512;

  // Base jersey gradient (subtle athletic depth from shoulders to waist)
  const baseGrad = ctx.createLinearGradient(0, 0, 0, vH);
  baseGrad.addColorStop(0, mixHex(kitPrimary, '#ffffff', 0.14));
  baseGrad.addColorStop(0.52, kitPrimary);
  baseGrad.addColorStop(1, shadeHex(kitPrimary, 0.78));
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, vW, vH);

  // Subtle vertical athletic mesh stripes
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  for (let x = 0; x < vW; x += 24) {
    ctx.fillRect(x, 0, 10, vH);
  }

  // Breathable side panels (centered on u=0.25 left and u=0.75 right)
  const panelColor = shadeHex(kitPrimary, 0.72);
  for (const px of [vW * 0.25, vW * 0.75]) {
    ctx.fillStyle = panelColor;
    ctx.fillRect(px - 26, 85, 52, vH - 95);
    ctx.fillStyle = kitSecondary;
    ctx.fillRect(px - 28, 100, 5, vH - 120);
    ctx.fillRect(px + 23, 100, 5, vH - 120);
  }

  // Front athletic chevron / V-sash (wraps seamlessly across u=0 and u=1)
  const drawFrontDesign = (centerX: number) => {
    // Dynamic chest chevron
    ctx.fillStyle = kitSecondary;
    ctx.beginPath();
    ctx.moveTo(centerX - 88, 168);
    ctx.lineTo(centerX, 232);
    ctx.lineTo(centerX + 88, 168);
    ctx.lineTo(centerX + 88, 200);
    ctx.lineTo(centerX, 266);
    ctx.lineTo(centerX - 88, 200);
    ctx.closePath();
    ctx.fill();

    // Accent metallic piping under chevron
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX - 84, 212);
    ctx.lineTo(centerX, 276);
    ctx.lineTo(centerX + 84, 212);
    ctx.stroke();

    // V-neck collar trim
    ctx.strokeStyle = kitSecondary;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(centerX - 58, 24);
    ctx.lineTo(centerX, 118);
    ctx.lineTo(centerX + 58, 24);
    ctx.stroke();

    // Subtle embroidered club crest on left chest
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(centerX + 46, 146, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  };
  drawFrontDesign(0);
  drawFrontDesign(vW);

  // Back shoulder yoke & crisp athletic jersey number (centered cleanly at u=0.5)
  const backX = vW * 0.5;
  ctx.fillStyle = kitSecondary;
  ctx.fillRect(backX - 78, 86, 156, 10);

  // Subtle decorative arc above jersey number
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(faction === 'fairies' ? 'ALTEA' : 'OMBRA', backX, 132);

  // Bold outlined jersey number on back
  const numStr = String(jerseyNumber);
  ctx.font = '900 132px system-ui, -apple-system, sans-serif';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.lineWidth = 14;
  ctx.strokeText(numStr, backX, 262);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(numStr, backX, 262);

  // Waist hem trim & stitched seam shadow
  ctx.fillStyle = kitSecondary;
  ctx.fillRect(0, vH - 22, vW, 12);
  const waistShadow = ctx.createLinearGradient(0, vH - 58, 0, vH);
  waistShadow.addColorStop(0, 'rgba(0,0,0,0)');
  waistShadow.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = waistShadow;
  ctx.fillRect(0, vH - 58, vW, 58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createShortsTexture(
  kitPrimary: string,
  kitSecondary: string,
  lowPower: boolean,
): THREE.CanvasTexture {
  const size = lowPower ? 128 : 256;
  const scale = size / 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, shadeHex(kitSecondary, 0.85));
  grad.addColorStop(0.5, kitSecondary);
  grad.addColorStop(1, shadeHex(kitSecondary, 0.78));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical athletic pleat/fold shading
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, 0, 6, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 6, 0, 4, 256);
  }

  // Side racing stripes at u=0.25 and u=0.75
  for (const sx of [64, 192]) {
    ctx.fillStyle = kitPrimary;
    ctx.fillRect(sx - 9, 0, 18, 256);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 2, 0, 4, 256);
  }

  // Lower hem accent border
  ctx.fillStyle = kitPrimary;
  ctx.fillRect(0, 232, 256, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSockTexture(
  kitPrimary: string,
  kitSecondary: string,
  lowPower: boolean,
): THREE.CanvasTexture {
  const size = lowPower ? 128 : 256;
  const scale = size / 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  ctx.fillStyle = kitSecondary;
  ctx.fillRect(0, 0, 256, 256);

  // Ribbed knit micro-lines
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < 256; x += 8) {
    ctx.fillRect(x, 0, 3, 256);
  }

  // Classic double football sock hoops near the knee (top of canvas = top of sock)
  ctx.fillStyle = kitPrimary;
  ctx.fillRect(0, 18, 256, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 46, 256, 12);
  ctx.fillStyle = kitPrimary;
  ctx.fillRect(0, 66, 256, 14);

  // Subtle ankle shadow where sock meets cleat
  const ankleShadow = ctx.createLinearGradient(0, 210, 0, 256);
  ankleShadow.addColorStop(0, 'rgba(0,0,0,0)');
  ankleShadow.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = ankleShadow;
  ctx.fillRect(0, 210, 256, 46);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBootTexture(
  kitPrimary: string,
  kitSecondary: string,
  lowPower: boolean,
): THREE.CanvasTexture {
  const size = lowPower ? 128 : 256;
  const scale = size / 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, mixHex(kitPrimary, '#ffffff', 0.12));
  grad.addColorStop(0.65, kitPrimary);
  grad.addColorStop(1, shadeHex(kitPrimary, 0.65));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Speed stripes along cleat flanks
  ctx.fillStyle = kitSecondary;
  ctx.fillRect(0, 96, 256, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 122, 256, 10);

  // Lace zone accent
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.fillRect(98, 34, 60, 140);
  ctx.fillStyle = '#f8fafc';
  for (let y = 52; y <= 156; y += 22) {
    ctx.fillRect(104, y, 48, 7);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHairTexture(hairColor: string, lowPower: boolean): THREE.CanvasTexture {
  const size = lowPower ? 128 : 256;
  const scale = size / 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  // Root-to-tip tonal depth
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, shadeHex(hairColor, 0.72));
  grad.addColorStop(0.32, hairColor);
  grad.addColorStop(0.65, mixHex(hairColor, '#ffffff', 0.14));
  grad.addColorStop(1, shadeHex(hairColor, 0.84));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Fine directional hair strands
  const darkStrand = shadeHex(hairColor, 0.64);
  const lightStrand = mixHex(hairColor, '#ffffff', 0.28);
  for (let x = 0; x < 256; x += 3) {
    ctx.fillStyle = (x / 3) % 3 === 0 ? darkStrand : lightStrand;
    ctx.globalAlpha = (x / 3) % 2 === 0 ? 0.28 : 0.18;
    ctx.fillRect(x, 0, 2, 256);
  }
  ctx.globalAlpha = 1;

  // Silky anisotropic specular crown band
  const sheen = ctx.createLinearGradient(0, 62, 0, 128);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.24)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 62, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWingTexture(
  char: CharacterDef,
  wingStyle: WingStyle,
  lowPower: boolean,
): THREE.CanvasTexture {
  const size = lowPower ? 128 : 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.45, char.wingColor);
  grad.addColorStop(1, char.accentColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Delicate crystalline / fairy veins
  ctx.strokeStyle = 'rgba(255,255,255,0.76)';
  ctx.lineWidth = wingStyle === 'crystal' ? 3 : 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(10 * (size / 256), size * 0.5);
    ctx.quadraticCurveTo(
      size * 0.45,
      i * 42 * (size / 256),
      size - 12 * (size / 256),
      i * 46 * (size / 256),
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWingGeometry(
  wingStyle: WingStyle,
  faction: CharacterDef['faction'],
  lowPower: boolean,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (wingStyle === 'shadow' || (faction === 'witches' && wingStyle === 'crystal')) {
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.28, 0.34, 0.72, 0.48, 0.85, 0.25);
    shape.bezierCurveTo(0.65, 0.05, 0.78, -0.15, 0.56, -0.34);
    shape.bezierCurveTo(0.32, -0.22, 0.14, -0.18, 0, -0.12);
    shape.closePath();
  } else {
    shape.moveTo(0, 0.04);
    shape.bezierCurveTo(0.22, 0.44, 0.76, 0.54, 0.82, 0.12);
    shape.bezierCurveTo(0.84, -0.08, 0.5, -0.16, 0.66, -0.34);
    shape.bezierCurveTo(0.45, -0.48, 0.16, -0.3, 0, -0.1);
    shape.closePath();
  }

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    curveSegments: lowPower ? 5 : 10,
    bevelEnabled: !lowPower,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
}

export function buildHyperRealisticCharacter(
  char: CharacterDef,
  kitPrimary: string,
  kitSecondary: string,
  wingStyle: WingStyle,
  lowPowerMode: boolean,
  sharedAssets: SharedCharacterAssets,
  shadowTex: THREE.Texture,
  ringTex: THREE.Texture,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  jerseyNumber = 10,
): Character3DRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const castShadow = !lowPowerMode;
  const g = sharedAssets.geometries;

  // Baked procedural textures (zero extra draw calls, massive visual fidelity boost)
  const faceTex = trackTex(createRealisticFaceTexture(char, lowPowerMode));
  const jerseyTex = trackTex(
    createJerseyTexture(
      kitPrimary,
      kitSecondary,
      char.accentColor,
      jerseyNumber,
      char.faction,
      lowPowerMode,
    ),
  );
  const shortsTex = trackTex(createShortsTexture(kitPrimary, kitSecondary, lowPowerMode));
  const sockTex = trackTex(createSockTexture(kitPrimary, kitSecondary, lowPowerMode));
  const bootTex = trackTex(createBootTexture(kitPrimary, kitSecondary, lowPowerMode));
  const hairTex = trackTex(createHairTexture(char.hairColor, lowPowerMode));
  const wingTex = trackTex(createWingTexture(char, wingStyle, lowPowerMode));

  // Materials (standard PBR on lowPowerMode tablets to keep 60fps silky smooth)
  const skinMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          color: char.skinColor,
          roughness: 0.5,
          metalness: 0.0,
        })
      : new THREE.MeshPhysicalMaterial({
          color: char.skinColor,
          roughness: 0.48,
          metalness: 0.0,
          clearcoat: 0.08,
          sheen: 0.18,
          sheenColor: new THREE.Color('#ffdfd3'),
        }),
  );

  const headMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          map: faceTex,
          roughness: 0.46,
          metalness: 0.0,
        })
      : new THREE.MeshPhysicalMaterial({
          map: faceTex,
          roughness: 0.44,
          metalness: 0.0,
          clearcoat: 0.1,
          sheen: 0.15,
          sheenColor: new THREE.Color('#ffe4da'),
        }),
  );

  const jerseyMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          map: jerseyTex,
          roughness: 0.56,
          metalness: 0.05,
        })
      : new THREE.MeshPhysicalMaterial({
          map: jerseyTex,
          bumpMap: sharedAssets.fabricBump,
          bumpScale: 0.014,
          roughness: 0.55,
          metalness: 0.04,
          sheen: 0.72,
          sheenRoughness: 0.48,
          sheenColor: new THREE.Color(kitSecondary),
        }),
  );

  const sleeveMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          color: kitPrimary,
          roughness: 0.56,
          metalness: 0.05,
        })
      : new THREE.MeshPhysicalMaterial({
          color: kitPrimary,
          bumpMap: sharedAssets.fabricBump,
          bumpScale: 0.012,
          roughness: 0.54,
          metalness: 0.04,
          sheen: 0.65,
          sheenColor: new THREE.Color(kitSecondary),
        }),
  );

  const shortsMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          map: shortsTex,
          roughness: 0.48,
          metalness: 0.08,
        })
      : new THREE.MeshPhysicalMaterial({
          map: shortsTex,
          bumpMap: sharedAssets.fabricBump,
          bumpScale: 0.012,
          roughness: 0.46,
          metalness: 0.08,
          sheen: 0.55,
        }),
  );

  const sockMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          map: sockTex,
          roughness: 0.62,
          metalness: 0.02,
        })
      : new THREE.MeshPhysicalMaterial({
          map: sockTex,
          bumpMap: sharedAssets.fabricBump,
          bumpScale: 0.01,
          roughness: 0.6,
          metalness: 0.02,
          sheen: 0.45,
        }),
  );

  const wristMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: kitSecondary,
      roughness: 0.5,
      metalness: 0.1,
    }),
  );

  const hairMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          map: hairTex,
          roughness: 0.36,
          metalness: 0.08,
        })
      : new THREE.MeshPhysicalMaterial({
          map: hairTex,
          bumpMap: sharedAssets.hairBump,
          bumpScale: 0.014,
          roughness: 0.32,
          metalness: 0.08,
          clearcoat: 0.38,
          clearcoatRoughness: 0.24,
        }),
  );

  const metalAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: char.accentColor,
      roughness: 0.2,
      metalness: 0.86,
      emissive: char.accentColor,
      emissiveIntensity: 0.22,
    }),
  );

  const bootMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          map: bootTex,
          roughness: 0.3,
          metalness: 0.2,
        })
      : new THREE.MeshPhysicalMaterial({
          map: bootTex,
          roughness: 0.26,
          metalness: 0.22,
          clearcoat: 0.72,
          clearcoatRoughness: 0.2,
        }),
  );

  const wingMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          map: wingTex,
          color: '#ffffff',
          emissive: char.wingColor,
          emissiveIntensity: 0.34,
          roughness: 0.22,
          metalness: 0.08,
          transparent: true,
          opacity: 0.86,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshPhysicalMaterial({
          map: wingTex,
          color: '#ffffff',
          emissive: char.wingColor,
          emissiveIntensity: 0.28,
          roughness: 0.14,
          metalness: 0.05,
          iridescence: 1.0,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.86,
          side: THREE.DoubleSide,
        }),
  );

  // 1. Contoured Pelvis / Athletic Shorts + Belt
  const hipMesh = new THREE.Mesh(g.hip, shortsMat);
  hipMesh.position.y = 0.72;
  hipMesh.castShadow = castShadow;
  bodyPivot.add(hipMesh);

  const beltMesh = new THREE.Mesh(g.belt, metalAccentMat);
  beltMesh.rotation.x = Math.PI / 2;
  beltMesh.position.y = 0.92;
  bodyPivot.add(beltMesh);

  // 2. Sculpted Athletic Torso + Collar + Chest Crest
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  bodyPivot.add(torso);

  const torsoMesh = new THREE.Mesh(g.torso, jerseyMat);
  torsoMesh.castShadow = castShadow;
  torso.add(torsoMesh);

  const collarMesh = new THREE.Mesh(g.collar, wristMat);
  collarMesh.rotation.x = Math.PI / 2;
  collarMesh.position.y = 0.53;
  torso.add(collarMesh);

  const emblemMesh = new THREE.Mesh(g.emblem, metalAccentMat);
  emblemMesh.position.set(0, 0.34, 0.205);
  emblemMesh.scale.set(1, 1.28, 0.42);
  torso.add(emblemMesh);

  // 3. Sculpted Neck, Head, Ears, Face & Layered Hair with Framing Bangs
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.555, 0);
  torso.add(headGroup);

  const neckMesh = new THREE.Mesh(g.neck, skinMat);
  neckMesh.position.y = 0.045;
  headGroup.add(neckMesh);

  const headMesh = new THREE.Mesh(g.head, headMat);
  headMesh.position.y = 0.245;
  headMesh.scale.set(0.94, 1.08, 0.97);
  // Rotate so UV center (u=0.5) faces +Z
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = castShadow;
  headGroup.add(headMesh);

  // Subtle sculpted ears on head flanks
  for (const dir of [-1, 1]) {
    const earMesh = new THREE.Mesh(g.ear, skinMat);
    earMesh.position.set(dir * 0.184, 0.23, -0.01);
    earMesh.scale.set(0.55, 1.25, 0.85);
    headGroup.add(earMesh);
  }

  // Hair cap
  const hairCap = new THREE.Mesh(g.hairCap, hairMat);
  hairCap.position.y = 0.26;
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = castShadow;
  headGroup.add(hairCap);

  // Sculpted forehead framing locks (breaks up rigid helmet look naturally)
  const bangConfigs: Array<[number, number, number, number, number]> = [
    [-0.125, 0.31, 0.15, 0.28, 0.22],
    [-0.045, 0.355, 0.175, 0.12, 0.34],
    [0.055, 0.355, 0.172, -0.14, 0.34],
    [0.128, 0.305, 0.148, -0.28, 0.22],
  ];
  for (const [bx, by, bz, rz, rx] of bangConfigs) {
    const bang = new THREE.Mesh(g.frontBang, hairMat);
    bang.position.set(bx, by, bz);
    bang.rotation.set(Math.PI + rx, 0, rz);
    bang.scale.set(1.0, 1.0, 0.55);
    headGroup.add(bang);
  }

  // Hairstyle-specific 3D sculpted back/side locks
  if (char.hairStyle === 'long_wave') {
    const backCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, -0.14),
      new THREE.Vector3(0, 0.12, -0.22),
      new THREE.Vector3(0, -0.2, -0.18),
    ]);
    const backHairGeo = trackGeo(new THREE.TubeGeometry(backCurve, lowPowerMode ? 8 : 12, 0.14, lowPowerMode ? 8 : 10, false));
    const backHair = new THREE.Mesh(backHairGeo, hairMat);
    backHair.scale.set(1.25, 1, 0.65);
    backHair.castShadow = castShadow;
    headGroup.add(backHair);
  } else if (char.hairStyle === 'twin_tail') {
    for (const dir of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.16, 0.36, -0.06),
        new THREE.Vector3(dir * 0.3, 0.24, -0.12),
        new THREE.Vector3(dir * 0.26, -0.08, -0.14),
      ]);
      const tailGeo = trackGeo(new THREE.TubeGeometry(curve, lowPowerMode ? 7 : 10, 0.068, lowPowerMode ? 6 : 8, false));
      const tail = new THREE.Mesh(tailGeo, hairMat);
      tail.castShadow = castShadow;
      headGroup.add(tail);
    }
  } else if (char.hairStyle === 'spiky') {
    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.26, 7));
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI - Math.PI / 2;
      const spike = new THREE.Mesh(spikeGeo, hairMat);
      spike.position.set(Math.sin(ang) * 0.22, 0.3 + (s % 2) * 0.08, -0.12);
      spike.rotation.z = -ang * 0.85;
      spike.rotation.x = -0.35;
      headGroup.add(spike);
    }
  } else if (char.hairStyle === 'braids') {
    for (const dir of [-1, 1]) {
      for (let seg = 0; seg < 4; seg++) {
        const beadGeo = trackGeo(new THREE.SphereGeometry(0.055 - seg * 0.008, 8, 8));
        const bead = new THREE.Mesh(beadGeo, hairMat);
        bead.position.set(dir * (0.17 + seg * 0.02), 0.18 - seg * 0.09, -0.09);
        headGroup.add(bead);
      }
    }
  } else if (char.hairStyle === 'crown_bun') {
    const bunGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));
    const bun = new THREE.Mesh(bunGeo, hairMat);
    bun.position.set(0, 0.47, -0.04);
    headGroup.add(bun);
  } else {
    const bobGeo = trackGeo(
      new THREE.CylinderGeometry(0.21, 0.22, 0.22, lowPowerMode ? 12 : 16, 1, false, Math.PI * 0.4, Math.PI * 1.2),
    );
    const bob = new THREE.Mesh(bobGeo, hairMat);
    bob.position.set(0, 0.22, -0.02);
    headGroup.add(bob);
  }

  // Tiara / Headband
  const tiara = new THREE.Mesh(g.tiara, metalAccentMat);
  tiara.position.set(0, 0.375, 0.03);
  tiara.rotation.x = -0.7;
  tiara.rotation.z = Math.PI * 0.08;
  headGroup.add(tiara);

  // 4. Articulated Athletic Arms (Shoulder Sleeve + Upper Arm + Articulated Elbow + Forearm + Wristband + Hand)
  const makeArm = (dir: number): { shoulder: THREE.Group; elbow: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(dir * 0.245, 0.445, 0);

    const sleeve = new THREE.Mesh(g.sleeve, sleeveMat);
    sleeve.position.y = -0.02;
    sleeve.castShadow = castShadow;
    shoulder.add(sleeve);

    const upper = new THREE.Mesh(g.upperArm, skinMat);
    upper.position.y = -0.14;
    upper.castShadow = castShadow;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.245;
    shoulder.add(elbow);

    const joint = new THREE.Mesh(g.elbowJoint, skinMat);
    elbow.add(joint);

    const lower = new THREE.Mesh(g.forearm, skinMat);
    lower.position.y = -0.095;
    lower.castShadow = castShadow;
    elbow.add(lower);

    const wrist = new THREE.Mesh(g.wrist, wristMat);
    wrist.position.y = -0.16;
    elbow.add(wrist);

    const hand = new THREE.Mesh(g.hand, skinMat);
    hand.position.y = -0.215;
    hand.scale.set(0.88, 1.15, 0.78);
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm.shoulder);
  torso.add(rightArm.shoulder);

  // 5. Articulated Athletic Legs (Sculpted Thigh + Knee + Sculpted Hooped Sock/Calf + Striped Cleat & Soleplate)
  const makeLeg = (dir: number): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(dir * 0.105, 0.74, 0);

    const thigh = new THREE.Mesh(g.thigh, skinMat);
    thigh.castShadow = castShadow;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.35;
    hip.add(knee);

    const kneeCap = new THREE.Mesh(g.kneeJoint, skinMat);
    knee.add(kneeCap);

    const sock = new THREE.Mesh(g.calfSock, sockMat);
    sock.castShadow = castShadow;
    knee.add(sock);

    // Football cleat upper + dark studded soleplate
    const boot = new THREE.Mesh(g.bootUpper, bootMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.315, 0.055);
    boot.castShadow = castShadow;
    knee.add(boot);

    const sole = new THREE.Mesh(g.bootSole, sharedAssets.soleMat);
    sole.position.set(0, -0.358, 0.055);
    knee.add(sole);

    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg.hip);
  bodyPivot.add(rightLeg.hip);

  // 6. Iridescent 3D Wings
  const wingGeo = trackGeo(createWingGeometry(wingStyle, char.faction, lowPowerMode));
  const wingL = new THREE.Group();
  wingL.position.set(-0.08, 0.36, -0.15);
  const wingLMesh = new THREE.Mesh(wingGeo, wingMat);
  wingLMesh.scale.set(-1, 1, 1);
  wingLMesh.rotation.y = 0.35;
  wingL.add(wingLMesh);
  torso.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(0.08, 0.36, -0.15);
  const wingRMesh = new THREE.Mesh(wingGeo, wingMat);
  wingRMesh.rotation.y = -0.35;
  wingR.add(wingRMesh);
  torso.add(wingR);

  // 7. Ground Contact Shadow + Active Ring + Magic Aura Shell (shared geometries)
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    }),
  );
  const shadowMesh = new THREE.Mesh(g.shadow, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.025;
  root.add(shadowMesh);

  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    }),
  );
  const ringMesh = new THREE.Mesh(g.ring, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.035;
  root.add(ringMesh);

  const auraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: char.accentColor,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const auraMesh = new THREE.Mesh(g.aura, auraMat);
  auraMesh.position.y = 0.95;
  root.add(auraMesh);

  return {
    root,
    bodyPivot,
    torso,
    headGroup,
    armL: leftArm.shoulder,
    armR: rightArm.shoulder,
    elbowL: leftArm.elbow,
    elbowR: rightArm.elbow,
    legL: leftLeg.hip,
    legR: rightLeg.hip,
    kneeL: leftLeg.knee,
    kneeR: rightLeg.knee,
    wingL,
    wingR,
    ringMesh,
    shadowMesh,
    auraMesh,
  };
}
