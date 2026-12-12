import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { CharacterDef, WingStyle } from '../types/game';

export interface Character3DRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  headGroup: THREE.Group;
  hairSwing: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  wristL: THREE.Group;
  wristR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  ankleL: THREE.Group;
  ankleR: THREE.Group;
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
    lowerTorso: THREE.BufferGeometry;
    upperChest: THREE.BufferGeometry;
    collar: THREE.BufferGeometry;
    emblem: THREE.BufferGeometry;
    neck: THREE.BufferGeometry;
    head: THREE.BufferGeometry;
    earsPair: THREE.BufferGeometry;
    hairCapWithBangs: THREE.BufferGeometry;
    tiara: THREE.BufferGeometry;
    sleeve: THREE.BufferGeometry;
    upperArmWithElbow: THREE.BufferGeometry;
    forearm: THREE.BufferGeometry;
    wristBand: THREE.BufferGeometry;
    handL: THREE.BufferGeometry;
    handR: THREE.BufferGeometry;
    thighWithKnee: THREE.BufferGeometry;
    calfSock: THREE.BufferGeometry;
    ankleJoint: THREE.BufferGeometry;
    cleat: THREE.BufferGeometry;
    shadow: THREE.BufferGeometry;
    ring: THREE.BufferGeometry;
    aura: THREE.BufferGeometry;
    hairStyles: Record<CharacterDef['hairStyle'], THREE.BufferGeometry>;
    wingFairy: THREE.BufferGeometry;
    wingShadow: THREE.BufferGeometry;
  };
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

/**
 * Safely merges multiple static sibling BufferGeometries (matching material)
 * into a single draw call while keeping clean normals and UVs.
 */
function mergeStaticParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const g = part.index ? part.toNonIndexed() : part.clone();
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    if (!g.getAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    // Keep only standard position/normal/uv attributes so mergeGeometries never rejects mismatches
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') {
        g.deleteAttribute(key);
      }
    }
    normalized.push(g);
  }
  const merged = mergeGeometries(normalized, false);
  for (const g of normalized) g.dispose();
  if (!merged) {
    throw new Error('Failed to merge static character geometry parts');
  }
  return merged;
}

/**
 * Remaps the V texture coordinate of a LatheGeometry so split lower/upper torso
 * sections share one seamless jersey texture with zero visual seam when bending.
 */
function remapGeometryUVY(geo: THREE.BufferGeometry, vMin: number, vMax: number): void {
  const uv = geo.getAttribute('uv');
  if (!uv) return;
  for (let i = 0; i < uv.count; i++) {
    const v = uv.getY(i);
    uv.setY(i, vMin + v * (vMax - vMin));
  }
  uv.needsUpdate = true;
}

function buildWingGeometry(isShadowShape: boolean, lowPower: boolean): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (isShadowShape) {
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
    curveSegments: lowPower ? 5 : 8,
    bevelEnabled: !lowPower,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 1,
  });
}

function buildSharedHairStyles(lowPower: boolean): Record<CharacterDef['hairStyle'], THREE.BufferGeometry> {
  // All hair styles pivot around hairSwing origin at (0, 0.31, -0.13) on headGroup
  // 1. Long wave
  const waveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, -0.01),
    new THREE.Vector3(0, -0.19, -0.09),
    new THREE.Vector3(0, -0.5, -0.05),
  ]);
  const longWave = new THREE.TubeGeometry(
    waveCurve,
    lowPower ? 7 : 10,
    0.135,
    lowPower ? 7 : 9,
    false,
  );
  longWave.scale(1.24, 1, 0.64);

  // 2. Twin tail (merged left + right into 1 draw call)
  const twinParts: THREE.BufferGeometry[] = [];
  for (const dir of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dir * 0.16, 0.05, 0.07),
      new THREE.Vector3(dir * 0.29, -0.07, 0.01),
      new THREE.Vector3(dir * 0.25, -0.38, -0.02),
    ]);
    twinParts.push(
      new THREE.TubeGeometry(curve, lowPower ? 6 : 9, 0.066, lowPower ? 6 : 8, false),
    );
  }
  const twinTail = mergeStaticParts(twinParts);
  twinParts.forEach((p) => p.dispose());

  // 3. Spiky (merged 6 spikes into 1 draw call)
  const spikeParts: THREE.BufferGeometry[] = [];
  for (let s = 0; s < 6; s++) {
    const ang = (s / 6) * Math.PI - Math.PI / 2;
    const sp = new THREE.ConeGeometry(0.078, 0.25, 6);
    sp.rotateX(-0.35);
    sp.rotateZ(-ang * 0.85);
    sp.translate(Math.sin(ang) * 0.21, -0.01 + (s % 2) * 0.075, 0.01);
    spikeParts.push(sp);
  }
  const spiky = mergeStaticParts(spikeParts);
  spikeParts.forEach((p) => p.dispose());

  // 4. Braids (merged 8 spheres into 1 draw call)
  const braidParts: THREE.BufferGeometry[] = [];
  for (const dir of [-1, 1]) {
    for (let seg = 0; seg < 4; seg++) {
      const bead = new THREE.SphereGeometry(0.054 - seg * 0.008, 7, 7);
      bead.translate(dir * (0.17 + seg * 0.02), -0.13 - seg * 0.088, 0.04);
      braidParts.push(bead);
    }
  }
  const braids = mergeStaticParts(braidParts);
  braidParts.forEach((p) => p.dispose());

  // 5. Crown bun
  const crownBun = new THREE.SphereGeometry(0.11, 10, 9);
  crownBun.translate(0, 0.16, 0.09);

  // 6. Sleek bob
  const sleekBob = new THREE.CylinderGeometry(
    0.208,
    0.218,
    0.22,
    lowPower ? 10 : 14,
    1,
    false,
    Math.PI * 0.4,
    Math.PI * 1.2,
  );
  sleekBob.translate(0, -0.09, 0.11);

  return {
    long_wave: longWave,
    twin_tail: twinTail,
    spiky,
    braids,
    crown_bun: crownBun,
    bob: sleekBob,
  };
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

  // 3. Balanced segment budgets for high articulation + 60fps fluidity
  const latheSegs = lowPowerMode ? 10 : 14;
  const limbSegs = lowPowerMode ? 8 : 11;
  const sphereW = lowPowerMode ? 14 : 20;
  const sphereH = lowPowerMode ? 10 : 16;

  // Contoured athletic shorts / pelvis (pivoted at pelvis origin y = 0.72)
  const hip = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.05),
      new THREE.Vector2(0.242, -0.03),
      new THREE.Vector2(0.232, 0.05),
      new THREE.Vector2(0.204, 0.14),
      new THREE.Vector2(0.16, 0.215),
      new THREE.Vector2(0.146, 0.24),
    ],
    latheSegs,
  );

  const belt = new THREE.TorusGeometry(0.164, 0.021, 6, lowPowerMode ? 12 : 16);

  // Two-segment articulated spine: lower waist (lumbar) + upper chest (thoracic)
  // Overlapping rounded waist ball prevents any gap during forward leans or twisting kicks
  const lowerTorso = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.135, -0.02),
      new THREE.Vector2(0.15, 0.03),
      new THREE.Vector2(0.162, 0.1),
      new THREE.Vector2(0.184, 0.19),
      new THREE.Vector2(0.172, 0.235),
      new THREE.Vector2(0.04, 0.245),
    ],
    latheSegs,
  );
  remapGeometryUVY(lowerTorso, 0.0, 0.42);

  const upperChest = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.04, -0.035),
      new THREE.Vector2(0.172, -0.015),
      new THREE.Vector2(0.194, 0.04),
      new THREE.Vector2(0.214, 0.15),
      new THREE.Vector2(0.218, 0.235),
      new THREE.Vector2(0.166, 0.295),
      new THREE.Vector2(0.095, 0.33),
      new THREE.Vector2(0.068, 0.35),
    ],
    latheSegs,
  );
  remapGeometryUVY(upperChest, 0.35, 1.0);

  const collar = new THREE.TorusGeometry(0.088, 0.015, 6, lowPowerMode ? 10 : 14);
  const emblem = new THREE.OctahedronGeometry(0.05, 0);

  // Tapered anatomical neck (pivoted at base of neck on upperChest)
  const neck = new THREE.CylinderGeometry(0.054, 0.072, 0.145, lowPowerMode ? 8 : 10);

  // Sculpted head sphere
  const head = new THREE.SphereGeometry(0.196, sphereW, sphereH);

  // Merged left + right ears (1 draw call instead of 2)
  const earL = new THREE.SphereGeometry(0.031, 6, 6);
  earL.scale(0.55, 1.25, 0.85);
  earL.translate(-0.182, 0.165, -0.01);
  const earR = new THREE.SphereGeometry(0.031, 6, 6);
  earR.scale(0.55, 1.25, 0.85);
  earR.translate(0.182, 0.165, -0.01);
  const earsPair = mergeStaticParts([earL, earR]);
  earL.dispose();
  earR.dispose();

  // Merged cranial hair cap + 4 forehead framing bangs (1 draw call instead of 5!)
  const hairCapPart = new THREE.SphereGeometry(
    0.21,
    lowPowerMode ? 12 : 18,
    lowPowerMode ? 9 : 14,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.59,
  );
  hairCapPart.rotateX(-0.22);
  hairCapPart.translate(0, 0.195, 0);

  const hairCapParts: THREE.BufferGeometry[] = [hairCapPart];
  const bangConfigs: Array<[number, number, number, number, number]> = [
    [-0.125, 0.245, 0.148, 0.28, 0.22],
    [-0.045, 0.29, 0.172, 0.12, 0.34],
    [0.055, 0.29, 0.17, -0.14, 0.34],
    [0.128, 0.24, 0.146, -0.28, 0.22],
  ];
  for (const [bx, by, bz, rz, rx] of bangConfigs) {
    const bang = new THREE.ConeGeometry(0.05, 0.135, 6);
    bang.scale(1.0, 1.0, 0.55);
    bang.rotateX(Math.PI + rx);
    bang.rotateZ(rz);
    bang.translate(bx, by, bz);
    hairCapParts.push(bang);
  }
  const hairCapWithBangs = mergeStaticParts(hairCapParts);
  hairCapParts.forEach((p) => p.dispose());

  const tiara = new THREE.TorusGeometry(0.178, 0.014, 6, lowPowerMode ? 10 : 14, Math.PI * 0.86);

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

  // Merged upper arm + elbow joint ball (1 draw call instead of 2 per arm)
  const upperArmPart = new THREE.CylinderGeometry(0.048, 0.04, 0.21, limbSegs);
  upperArmPart.translate(0, -0.14, 0);
  const elbowBall = new THREE.SphereGeometry(0.041, 7, 7);
  elbowBall.translate(0, -0.245, 0);
  const upperArmWithElbow = mergeStaticParts([upperArmPart, elbowBall]);
  upperArmPart.dispose();
  elbowBall.dispose();

  // Tapered athletic forearm (elbow -> wrist)
  const forearm = new THREE.CylinderGeometry(0.04, 0.033, 0.185, limbSegs);
  const wristBand = new THREE.CylinderGeometry(0.042, 0.039, 0.062, limbSegs);

  // Articulated sculpted hands (palm + fingers + angled thumb merged into 1 draw call per hand)
  const buildHand = (side: -1 | 1): THREE.BufferGeometry => {
    const palm = new THREE.SphereGeometry(0.042, 8, 7);
    palm.scale(0.82, 1.18, 0.62);
    palm.translate(0, -0.042, 0.005);

    const fingers = new THREE.CapsuleGeometry(0.025, 0.045, 4, 6);
    fingers.scale(1.18, 1.0, 0.56);
    fingers.rotateX(0.14);
    fingers.translate(0, -0.088, 0.012);

    const thumb = new THREE.CapsuleGeometry(0.014, 0.032, 3, 5);
    thumb.rotateZ(-side * 0.55);
    thumb.rotateX(0.28);
    thumb.translate(-side * 0.032, -0.046, 0.024);

    const merged = mergeStaticParts([palm, fingers, thumb]);
    palm.dispose();
    fingers.dispose();
    thumb.dispose();
    return merged;
  };
  const handL = buildHand(-1);
  const handR = buildHand(1);

  // Merged athletic thigh + knee joint cap (1 draw call instead of 2 per leg)
  const thighPart = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.052, -0.348),
      new THREE.Vector2(0.058, -0.26),
      new THREE.Vector2(0.072, -0.14),
      new THREE.Vector2(0.082, -0.04),
      new THREE.Vector2(0.068, 0.03),
      new THREE.Vector2(0.01, 0.05),
    ],
    limbSegs,
  );
  const kneeBall = new THREE.SphereGeometry(0.054, 8, 7);
  kneeBall.translate(0, -0.35, 0.004);
  const thighWithKnee = mergeStaticParts([thighPart, kneeBall]);
  thighPart.dispose();
  kneeBall.dispose();

  // Anatomically sculpted lower leg / football sock (full calf tapering to articulated ankle)
  const calfSock = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.038, -0.292),
      new THREE.Vector2(0.044, -0.21),
      new THREE.Vector2(0.063, -0.11),
      new THREE.Vector2(0.061, -0.04),
      new THREE.Vector2(0.054, 0.0),
    ],
    limbSegs,
  );

  // Small ankle ball at foot pivot so flexing ankle never reveals a gap
  const ankleJoint = new THREE.SphereGeometry(0.041, 7, 6);

  // Sculpted single-mesh anatomical cleat pivoted at ankle (0, 0, 0)
  // Heel wraps cleanly under ankle; tapered forefoot extends along +Z; bottom sole baked into bootTex
  const cleatUpper = new THREE.CapsuleGeometry(0.051, 0.132, lowPowerMode ? 4 : 6, limbSegs);
  cleatUpper.rotateX(Math.PI / 2);
  cleatUpper.scale(0.98, 0.84, 1.04);
  cleatUpper.translate(0, -0.048, 0.058);

  const cleatToe = new THREE.SphereGeometry(0.046, 8, 6);
  cleatToe.scale(0.96, 0.62, 1.12);
  cleatToe.translate(0, -0.058, 0.138);

  const cleat = mergeStaticParts([cleatUpper, cleatToe]);
  cleatUpper.dispose();
  cleatToe.dispose();

  const shadow = new THREE.PlaneGeometry(1.38, 1.38);
  const ring = new THREE.PlaneGeometry(1.78, 1.78);
  const aura = new THREE.CylinderGeometry(0.45, 0.65, 1.82, lowPowerMode ? 10 : 14, 1, true);

  const hairStyles = buildSharedHairStyles(lowPowerMode);
  const wingFairy = buildWingGeometry(false, lowPowerMode);
  const wingShadow = buildWingGeometry(true, lowPowerMode);

  const geometries = {
    hip,
    belt,
    lowerTorso,
    upperChest,
    collar,
    emblem,
    neck,
    head,
    earsPair,
    hairCapWithBangs,
    tiara,
    sleeve,
    upperArmWithElbow,
    forearm,
    wristBand,
    handL,
    handR,
    thighWithKnee,
    calfSock,
    ankleJoint,
    cleat,
    shadow,
    ring,
    aura,
    hairStyles,
    wingFairy,
    wingShadow,
  };

  return {
    fabricBump,
    hairBump,
    geometries,
    dispose: () => {
      fabricBump.dispose();
      hairBump.dispose();
      for (const [key, geo] of Object.entries(geometries)) {
        if (key === 'hairStyles') {
          for (const hGeo of Object.values(hairStyles)) {
            hGeo.dispose();
          }
        } else {
          (geo as THREE.BufferGeometry).dispose();
        }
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

  ctx.fillStyle = char.skinColor;
  ctx.fillRect(0, 0, vSize, vSize);

  const cx = vSize * 0.5;
  const cy = vSize * 0.52;

  const chinAo = ctx.createLinearGradient(0, cy + 38, 0, vSize);
  chinAo.addColorStop(0, 'rgba(90,45,35,0)');
  chinAo.addColorStop(0.45, 'rgba(90,45,35,0.16)');
  chinAo.addColorStop(1, 'rgba(70,32,26,0.28)');
  ctx.fillStyle = chinAo;
  ctx.fillRect(0, cy + 38, vSize, vSize - (cy + 38));

  const fGrad = ctx.createRadialGradient(cx, cy - 56, 8, cx, cy - 42, 102);
  fGrad.addColorStop(0, skinHighlight);
  fGrad.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  fGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = fGrad;
  ctx.fillRect(0, 0, vSize, vSize);
  ctx.globalAlpha = 1;

  for (const dir of [-1, 1]) {
    const temple = ctx.createRadialGradient(cx + dir * 74, cy + 2, 10, cx + dir * 74, cy + 2, 54);
    temple.addColorStop(0, 'rgba(110,58,48,0.16)');
    temple.addColorStop(1, 'rgba(110,58,48,0)');
    ctx.fillStyle = temple;
    ctx.beginPath();
    ctx.arc(cx + dir * 74, cy + 2, 54, 0, Math.PI * 2);
    ctx.fill();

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

  for (const dir of [-1, 1]) {
    const ex = cx + dir * 28;
    const ey = cy - 6;

    const sock = ctx.createRadialGradient(ex, ey - 3, 5, ex, ey, 24);
    sock.addColorStop(0, 'rgba(88,46,38,0.18)');
    sock.addColorStop(1, 'rgba(88,46,38,0)');
    ctx.fillStyle = sock;
    ctx.beginPath();
    ctx.arc(ex, ey, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = skinWarmShadow;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(ex, ey - 3.5, 14.5, 11.2, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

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

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.8;
    for (let ray = 0; ray < 10; ray++) {
      const a = (ray / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(a) * 3.5, irisY + Math.sin(a) * 3.5);
      ctx.lineTo(ex + Math.cos(a) * 7.6, irisY + Math.sin(a) * 7.6);
      ctx.stroke();
    }

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, irisY, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(ex - 14, ey - 10, 28, 5.2);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2.8, ey - 2.3, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 2.8, ey + 2.5, 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 14.2, 10.2, 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();

    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(ex + dir * 12.5, ey - 2.5);
    ctx.lineTo(ex + dir * 16.5, ey - 5.2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(40, 25, 25, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 12.6, 9.4, 0, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();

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

  const lipMain = char.faction === 'witches' ? '#9f1239' : '#e11d48';
  const lipUpper = shadeHex(lipMain, 0.82);

  ctx.fillStyle = 'rgba(110,55,48,0.18)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 43.5, 9, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = lipMain;
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy + 34.5);
  ctx.quadraticCurveTo(cx, cy + 43.5, cx + 13, cy + 34.5);
  ctx.quadraticCurveTo(cx, cy + 35.5, cx - 13, cy + 34.5);
  ctx.fill();

  ctx.fillStyle = lipUpper;
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy + 34.5);
  ctx.quadraticCurveTo(cx - 5, cy + 30.8, cx, cy + 33.2);
  ctx.quadraticCurveTo(cx + 5, cy + 30.8, cx + 13, cy + 34.5);
  ctx.quadraticCurveTo(cx, cy + 36.2, cx - 13, cy + 34.5);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 38.2, 4.6, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();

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

  const baseGrad = ctx.createLinearGradient(0, 0, 0, vH);
  baseGrad.addColorStop(0, mixHex(kitPrimary, '#ffffff', 0.14));
  baseGrad.addColorStop(0.52, kitPrimary);
  baseGrad.addColorStop(1, shadeHex(kitPrimary, 0.78));
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, vW, vH);

  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  for (let x = 0; x < vW; x += 24) {
    ctx.fillRect(x, 0, 10, vH);
  }

  const panelColor = shadeHex(kitPrimary, 0.72);
  for (const px of [vW * 0.25, vW * 0.75]) {
    ctx.fillStyle = panelColor;
    ctx.fillRect(px - 26, 85, 52, vH - 95);
    ctx.fillStyle = kitSecondary;
    ctx.fillRect(px - 28, 100, 5, vH - 120);
    ctx.fillRect(px + 23, 100, 5, vH - 120);
  }

  const drawFrontDesign = (centerX: number) => {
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

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX - 84, 212);
    ctx.lineTo(centerX, 276);
    ctx.lineTo(centerX + 84, 212);
    ctx.stroke();

    ctx.strokeStyle = kitSecondary;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(centerX - 58, 24);
    ctx.lineTo(centerX, 118);
    ctx.lineTo(centerX + 58, 24);
    ctx.stroke();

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

  const backX = vW * 0.5;
  ctx.fillStyle = kitSecondary;
  ctx.fillRect(backX - 78, 86, 156, 10);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(faction === 'fairies' ? 'ALTEA' : 'OMBRA', backX, 132);

  const numStr = String(jerseyNumber);
  ctx.font = '900 132px system-ui, -apple-system, sans-serif';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.lineWidth = 14;
  ctx.strokeText(numStr, backX, 262);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(numStr, backX, 262);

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

  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, 0, 6, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 6, 0, 4, 256);
  }

  for (const sx of [64, 192]) {
    ctx.fillStyle = kitPrimary;
    ctx.fillRect(sx - 9, 0, 18, 256);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 2, 0, 4, 256);
  }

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

  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < 256; x += 8) {
    ctx.fillRect(x, 0, 3, 256);
  }

  ctx.fillStyle = kitPrimary;
  ctx.fillRect(0, 18, 256, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 46, 256, 12);
  ctx.fillStyle = kitPrimary;
  ctx.fillRect(0, 66, 256, 14);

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
  grad.addColorStop(0, mixHex(kitPrimary, '#ffffff', 0.14));
  grad.addColorStop(0.58, kitPrimary);
  grad.addColorStop(0.74, '#0f172a');
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Speed stripes along cleat flanks
  ctx.fillStyle = kitSecondary;
  ctx.fillRect(0, 96, 256, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 118, 256, 9);

  // Lace zone accent on instep
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.fillRect(98, 28, 60, 128);
  ctx.fillStyle = '#f8fafc';
  for (let y = 44; y <= 140; y += 20) {
    ctx.fillRect(104, y, 48, 6);
  }

  // Studded sole accents along bottom edge
  ctx.fillStyle = '#334155';
  for (let x = 18; x < 240; x += 28) {
    ctx.fillRect(x, 214, 14, 34);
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

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, shadeHex(hairColor, 0.72));
  grad.addColorStop(0.32, hairColor);
  grad.addColorStop(0.65, mixHex(hairColor, '#ffffff', 0.14));
  grad.addColorStop(1, shadeHex(hairColor, 0.84));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const darkStrand = shadeHex(hairColor, 0.64);
  const lightStrand = mixHex(hairColor, '#ffffff', 0.28);
  for (let x = 0; x < 256; x += 3) {
    ctx.fillStyle = (x / 3) % 3 === 0 ? darkStrand : lightStrand;
    ctx.globalAlpha = (x / 3) % 2 === 0 ? 0.28 : 0.18;
    ctx.fillRect(x, 0, 2, 256);
  }
  ctx.globalAlpha = 1;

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

export function buildHyperRealisticCharacter(
  char: CharacterDef,
  kitPrimary: string,
  kitSecondary: string,
  wingStyle: WingStyle,
  lowPowerMode: boolean,
  sharedAssets: SharedCharacterAssets,
  shadowTex: THREE.Texture,
  ringTex: THREE.Texture,
  _trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  jerseyNumber = 10,
  isGoalkeeper = false,
): Character3DRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const castShadow = !lowPowerMode;
  const g = sharedAssets.geometries;

  // Baked procedural textures (shared geometries keep GPU draw calls ~30% lower than unmerged rigs)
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
  const hasWings = char.faction !== 'witches';
  const hairTex = trackTex(createHairTexture(char.hairColor, lowPowerMode));
  const wingTex = hasWings ? trackTex(createWingTexture(char, wingStyle, lowPowerMode)) : null;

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

  const handMat = isGoalkeeper
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: '#f8fafc',
          emissive: char.accentColor,
          emissiveIntensity: 0.12,
          roughness: 0.36,
          metalness: 0.06,
        }),
      )
    : skinMat;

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

  const wingMat =
    hasWings && wingTex
      ? trackMat(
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
        )
      : null;

  // 1. Articulated Pelvis (Hip counter-twist, lateral drop & shorts + belt)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.72;
  bodyPivot.add(pelvis);

  const hipMesh = new THREE.Mesh(g.hip, shortsMat);
  hipMesh.castShadow = castShadow;
  pelvis.add(hipMesh);

  const beltMesh = new THREE.Mesh(g.belt, metalAccentMat);
  beltMesh.rotation.x = Math.PI / 2;
  beltMesh.position.y = 0.2;
  pelvis.add(beltMesh);

  // 2. Two-Segment Articulated Spine: Lumbar Waist (torso) -> Thoracic Upper Chest (chest)
  const torso = new THREE.Group();
  torso.position.y = 0.2;
  pelvis.add(torso);

  const lowerTorsoMesh = new THREE.Mesh(g.lowerTorso, jerseyMat);
  lowerTorsoMesh.castShadow = castShadow;
  torso.add(lowerTorsoMesh);

  const chest = new THREE.Group();
  chest.position.y = 0.195;
  torso.add(chest);

  const upperChestMesh = new THREE.Mesh(g.upperChest, jerseyMat);
  upperChestMesh.castShadow = castShadow;
  chest.add(upperChestMesh);

  const collarMesh = new THREE.Mesh(g.collar, wristMat);
  collarMesh.rotation.x = Math.PI / 2;
  collarMesh.position.y = 0.335;
  chest.add(collarMesh);

  const emblemMesh = new THREE.Mesh(g.emblem, metalAccentMat);
  emblemMesh.position.set(0, 0.15, 0.205);
  emblemMesh.scale.set(1, 1.28, 0.42);
  chest.add(emblemMesh);

  // 3. Articulated Neck -> Head -> Secondary Hair Swing Pivot
  const neck = new THREE.Group();
  neck.position.set(0, 0.355, 0);
  chest.add(neck);

  const neckMesh = new THREE.Mesh(g.neck, skinMat);
  neckMesh.position.y = 0.045;
  neck.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.068, 0);
  neck.add(headGroup);

  const headMesh = new THREE.Mesh(g.head, headMat);
  headMesh.position.y = 0.175;
  headMesh.scale.set(0.94, 1.08, 0.97);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = castShadow;
  headGroup.add(headMesh);

  const earsMesh = new THREE.Mesh(g.earsPair, skinMat);
  headGroup.add(earsMesh);

  const hairCapMesh = new THREE.Mesh(g.hairCapWithBangs, hairMat);
  hairCapMesh.castShadow = castShadow;
  headGroup.add(hairCapMesh);

  const tiara = new THREE.Mesh(g.tiara, metalAccentMat);
  tiara.position.set(0, 0.308, 0.03);
  tiara.rotation.x = -0.7;
  tiara.rotation.z = Math.PI * 0.08;
  headGroup.add(tiara);

  // Secondary articulated hair-motion pivot (trails behind running, jumping & diving!)
  const hairSwing = new THREE.Group();
  hairSwing.position.set(0, 0.245, -0.13);
  headGroup.add(hairSwing);

  const hairStyleMesh = new THREE.Mesh(g.hairStyles[char.hairStyle], hairMat);
  hairStyleMesh.castShadow = castShadow;
  hairSwing.add(hairStyleMesh);

  // 4. Articulated 3-Joint Arms: Shoulder -> Elbow -> Wrist/Hand
  const makeArm = (
    dir: -1 | 1,
  ): { shoulder: THREE.Group; elbow: THREE.Group; wrist: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(dir * 0.242, 0.252, 0);

    const sleeve = new THREE.Mesh(g.sleeve, sleeveMat);
    sleeve.position.y = -0.02;
    sleeve.castShadow = castShadow;
    shoulder.add(sleeve);

    const upper = new THREE.Mesh(g.upperArmWithElbow, skinMat);
    upper.castShadow = castShadow;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.245;
    shoulder.add(elbow);

    const lower = new THREE.Mesh(g.forearm, skinMat);
    lower.position.y = -0.092;
    lower.castShadow = castShadow;
    elbow.add(lower);

    const wristBandMesh = new THREE.Mesh(g.wristBand, wristMat);
    wristBandMesh.position.y = -0.156;
    elbow.add(wristBandMesh);

    const wrist = new THREE.Group();
    wrist.position.y = -0.184;
    elbow.add(wrist);

    const handMesh = new THREE.Mesh(dir === -1 ? g.handL : g.handR, handMat);
    if (isGoalkeeper) {
      handMesh.scale.set(1.26, 1.18, 1.32);
    }
    wrist.add(handMesh);

    return { shoulder, elbow, wrist };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  chest.add(leftArm.shoulder);
  chest.add(rightArm.shoulder);

  // 5. Articulated 3-Joint Legs: Hip -> Knee -> Ankle/Cleat (attached to pelvis!)
  const makeLeg = (
    dir: -1 | 1,
  ): { hip: THREE.Group; knee: THREE.Group; ankle: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(dir * 0.105, 0.02, 0);

    const thigh = new THREE.Mesh(g.thighWithKnee, skinMat);
    thigh.castShadow = castShadow;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.35;
    hip.add(knee);

    const sock = new THREE.Mesh(g.calfSock, sockMat);
    sock.castShadow = castShadow;
    knee.add(sock);

    const ankle = new THREE.Group();
    ankle.position.y = -0.292;
    knee.add(ankle);

    const ankleBall = new THREE.Mesh(g.ankleJoint, sockMat);
    ankle.add(ankleBall);

    const cleatMesh = new THREE.Mesh(g.cleat, bootMat);
    cleatMesh.castShadow = castShadow;
    ankle.add(cleatMesh);

    return { hip, knee, ankle };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  pelvis.add(leftLeg.hip);
  pelvis.add(rightLeg.hip);

  // 6. Shared Iridescent 3D Wings attached to Upper Chest (fairies only; witches levitate without wings)
  const wingL = new THREE.Group();
  wingL.position.set(-0.08, 0.17, -0.155);
  wingL.visible = hasWings;

  const wingR = new THREE.Group();
  wingR.position.set(0.08, 0.17, -0.155);
  wingR.visible = hasWings;

  if (hasWings && wingMat) {
    const wingGeo = wingStyle === 'shadow' ? g.wingShadow : g.wingFairy;
    const wingLMesh = new THREE.Mesh(wingGeo, wingMat);
    wingLMesh.scale.set(-1, 1, 1);
    wingLMesh.rotation.y = 0.35;
    wingL.add(wingLMesh);

    const wingRMesh = new THREE.Mesh(wingGeo, wingMat);
    wingRMesh.rotation.y = -0.35;
    wingR.add(wingRMesh);
  }
  chest.add(wingL);
  chest.add(wingR);

  // 7. Ground Contact Shadow + Active Ring + Magic Aura Shell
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
    pelvis,
    torso,
    chest,
    neck,
    headGroup,
    hairSwing,
    armL: leftArm.shoulder,
    armR: rightArm.shoulder,
    elbowL: leftArm.elbow,
    elbowR: rightArm.elbow,
    wristL: leftArm.wrist,
    wristR: rightArm.wrist,
    legL: leftLeg.hip,
    legR: rightLeg.hip,
    kneeL: leftLeg.knee,
    kneeR: rightLeg.knee,
    ankleL: leftLeg.ankle,
    ankleR: rightLeg.ankle,
    wingL,
    wingR,
    ringMesh,
    shadowMesh,
    auraMesh,
  };
}
