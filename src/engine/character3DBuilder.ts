import * as THREE from 'three';
import type { CharacterDef, WingStyle } from '../types/game';

export interface Character3DRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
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
  dispose: () => void;
}

export function createSharedCharacterAssets(maxAnisotropy: number): SharedCharacterAssets {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const v = (x + y) % 4 === 0 ? 156 : 102;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const fabricBump = new THREE.CanvasTexture(canvas);
  fabricBump.wrapS = THREE.RepeatWrapping;
  fabricBump.wrapT = THREE.RepeatWrapping;
  fabricBump.repeat.set(6, 6);
  fabricBump.anisotropy = Math.min(4, maxAnisotropy);
  fabricBump.needsUpdate = true;

  return {
    fabricBump,
    dispose: () => fabricBump.dispose(),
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

  // Base skin tone
  ctx.fillStyle = char.skinColor;
  ctx.fillRect(0, 0, vSize, vSize);

  // Soft volumetric cheek & forehead shading (face front sits around u=0.5, v=0.5)
  const cx = vSize * 0.5;
  const cy = vSize * 0.52;

  // Forehead highlight
  const fGrad = ctx.createRadialGradient(cx, cy - 58, 10, cx, cy - 45, 95);
  fGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
  fGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fGrad;
  ctx.fillRect(0, 0, vSize, vSize);

  // Rosy natural cheek blush
  for (const dir of [-1, 1]) {
    const blush = ctx.createRadialGradient(cx + dir * 42, cy + 16, 4, cx + dir * 42, cy + 16, 30);
    blush.addColorStop(0, 'rgba(239, 98, 120, 0.28)');
    blush.addColorStop(1, 'rgba(239, 98, 120, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx + dir * 42, cy + 16, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  // Detailed realistic eyes
  for (const dir of [-1, 1]) {
    const ex = cx + dir * 28;
    const ey = cy - 6;

    // Eye socket shadow
    const sock = ctx.createRadialGradient(ex, ey - 3, 4, ex, ey, 22);
    sock.addColorStop(0, 'rgba(80,40,30,0.16)');
    sock.addColorStop(1, 'rgba(80,40,30,0)');
    ctx.fillStyle = sock;
    ctx.beginPath();
    ctx.arc(ex, ey, 22, 0, Math.PI * 2);
    ctx.fill();

    // Sclera
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris gradient
    const irisGrad = ctx.createRadialGradient(ex, ey - 2, 2, ex, ey, 9);
    irisGrad.addColorStop(0, '#ffffff');
    irisGrad.addColorStop(0.25, char.eyeColor);
    irisGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ex, ey + 0.5, 8.2, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, ey + 0.5, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Crisp specular catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2.6, ey - 2.6, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 2.4, ey + 2.2, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash & brow
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 14, 10.5, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    ctx.strokeStyle = char.hairColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    if (char.faction === 'witches') {
      ctx.moveTo(ex - dir * 10, ey - 16);
      ctx.lineTo(ex + dir * 12, ey - 22);
    } else {
      ctx.quadraticCurveTo(ex, ey - 22, ex + dir * 13, ey - 16);
      ctx.moveTo(ex - dir * 12, ey - 17);
      ctx.quadraticCurveTo(ex, ey - 23, ex + dir * 13, ey - 17);
    }
    ctx.stroke();
  }

  // Subtle nose bridge highlight & shadow
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, 3, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(130,70,60,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 22, 6, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Contoured lips
  ctx.fillStyle = char.faction === 'witches' ? '#9f1239' : '#e11d48';
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy + 34);
  ctx.quadraticCurveTo(cx, cy + 42, cx + 13, cy + 34);
  ctx.quadraticCurveTo(cx, cy + 36, cx - 13, cy + 34);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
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
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = wingStyle === 'crystal' ? 3 : 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(10 * (size / 256), size * 0.5);
    ctx.quadraticCurveTo(size * 0.45, i * 42 * (size / 256), size - 12 * (size / 256), i * 46 * (size / 256));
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
): Character3DRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const castShadow = !lowPowerMode;
  const latheSegs = lowPowerMode ? 10 : 16;
  const sphereSegsW = lowPowerMode ? 14 : 24;
  const sphereSegsH = lowPowerMode ? 10 : 20;

  // Materials (standard PBR on lowPowerMode tablets to avoid heavy physical shader passes)
  const skinMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          color: char.skinColor,
          roughness: 0.52,
          metalness: 0.0,
        })
      : new THREE.MeshPhysicalMaterial({
          color: char.skinColor,
          roughness: 0.5,
          metalness: 0.0,
          clearcoat: 0.08,
        }),
  );

  const faceTex = trackTex(createRealisticFaceTexture(char, lowPowerMode));
  const headMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          map: faceTex,
          roughness: 0.48,
          metalness: 0.0,
        })
      : new THREE.MeshPhysicalMaterial({
          map: faceTex,
          roughness: 0.46,
          metalness: 0.0,
          clearcoat: 0.1,
        }),
  );

  const jerseyMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          color: kitPrimary,
          roughness: 0.56,
          metalness: 0.06,
        })
      : new THREE.MeshPhysicalMaterial({
          color: kitPrimary,
          bumpMap: sharedAssets.fabricBump,
          bumpScale: 0.015,
          roughness: 0.56,
          metalness: 0.04,
          sheen: 0.75,
          sheenRoughness: 0.45,
          sheenColor: new THREE.Color(kitSecondary),
        }),
  );

  const secondaryMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          color: kitSecondary,
          roughness: 0.46,
          metalness: 0.12,
        })
      : new THREE.MeshPhysicalMaterial({
          color: kitSecondary,
          bumpMap: sharedAssets.fabricBump,
          bumpScale: 0.012,
          roughness: 0.44,
          metalness: 0.12,
          sheen: 0.65,
        }),
  );

  const hairMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          color: char.hairColor,
          roughness: 0.36,
          metalness: 0.08,
        })
      : new THREE.MeshPhysicalMaterial({
          color: char.hairColor,
          roughness: 0.34,
          metalness: 0.08,
          clearcoat: 0.32,
          clearcoatRoughness: 0.25,
        }),
  );

  const metalAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: char.accentColor,
      roughness: 0.2,
      metalness: 0.86,
      emissive: char.accentColor,
      emissiveIntensity: 0.2,
    }),
  );

  const bootMat = trackMat(
    lowPowerMode
      ? new THREE.MeshStandardMaterial({
          color: kitPrimary,
          roughness: 0.32,
          metalness: 0.22,
        })
      : new THREE.MeshPhysicalMaterial({
          color: kitPrimary,
          roughness: 0.28,
          metalness: 0.22,
          clearcoat: 0.65,
        }),
  );

  const wingTex = trackTex(createWingTexture(char, wingStyle, lowPowerMode));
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

  // 1. Contoured Pelvis / Skirt / Shorts
  const hipGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, -0.02),
        new THREE.Vector2(0.24, -0.02),
        new THREE.Vector2(0.2, 0.16),
        new THREE.Vector2(0.16, 0.22),
      ],
      latheSegs,
    ),
  );
  const hipMesh = new THREE.Mesh(hipGeo, secondaryMat);
  hipMesh.position.y = 0.72;
  hipMesh.castShadow = castShadow;
  bodyPivot.add(hipMesh);

  // Metallic waist belt
  const beltGeo = trackGeo(new THREE.TorusGeometry(0.17, 0.024, 8, 18));
  const beltMesh = new THREE.Mesh(beltGeo, metalAccentMat);
  beltMesh.rotation.x = Math.PI / 2;
  beltMesh.position.y = 0.92;
  bodyPivot.add(beltMesh);

  // 2. Sculpted Athletic Torso
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  bodyPivot.add(torso);

  const torsoGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.15, 0),
        new THREE.Vector2(0.19, 0.24),
        new THREE.Vector2(0.21, 0.42),
        new THREE.Vector2(0.13, 0.5),
        new THREE.Vector2(0.07, 0.54),
      ],
      latheSegs,
    ),
  );
  const torsoMesh = new THREE.Mesh(torsoGeo, jerseyMat);
  torsoMesh.castShadow = castShadow;
  torso.add(torsoMesh);

  // Chest crest emblem
  const emblemGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
  const emblemMesh = new THREE.Mesh(emblemGeo, metalAccentMat);
  emblemMesh.position.set(0, 0.34, 0.19);
  emblemMesh.scale.set(1, 1.3, 0.45);
  torso.add(emblemMesh);

  // 3. Sculpted Neck, Head, Face & Layered Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torso.add(headGroup);

  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.14, lowPowerMode ? 8 : 12));
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.position.y = 0.04;
  headGroup.add(neckMesh);

  const headGeo = trackGeo(new THREE.SphereGeometry(0.2, sphereSegsW, sphereSegsH));
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.position.y = 0.24;
  headMesh.scale.set(0.95, 1.07, 0.98);
  // Rotate so UV center (u=0.5) faces +Z
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = castShadow;
  headGroup.add(headMesh);

  // Hair cap
  const hairCapGeo = trackGeo(
    new THREE.SphereGeometry(0.214, lowPowerMode ? 12 : 20, lowPowerMode ? 10 : 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
  );
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.y = 0.255;
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = castShadow;
  headGroup.add(hairCap);

  // Hairstyle-specific 3D sculpted locks
  if (char.hairStyle === 'long_wave') {
    const backCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, -0.14),
      new THREE.Vector3(0, 0.12, -0.22),
      new THREE.Vector3(0, -0.2, -0.18),
    ]);
    const backHairGeo = trackGeo(new THREE.TubeGeometry(backCurve, 12, 0.14, 10, false));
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
      const tailGeo = trackGeo(new THREE.TubeGeometry(curve, 10, 0.068, 8, false));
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
        const beadGeo = trackGeo(new THREE.SphereGeometry(0.055 - seg * 0.008, 10, 10));
        const bead = new THREE.Mesh(beadGeo, hairMat);
        bead.position.set(dir * (0.17 + seg * 0.02), 0.18 - seg * 0.09, -0.09);
        headGroup.add(bead);
      }
    }
  } else if (char.hairStyle === 'crown_bun') {
    const bunGeo = trackGeo(new THREE.SphereGeometry(0.11, 14, 12));
    const bun = new THREE.Mesh(bunGeo, hairMat);
    bun.position.set(0, 0.47, -0.04);
    headGroup.add(bun);
  } else {
    // Sleek bob
    const bobGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.22, 0.22, 16, 1, false, Math.PI * 0.4, Math.PI * 1.2));
    const bob = new THREE.Mesh(bobGeo, hairMat);
    bob.position.set(0, 0.22, -0.02);
    headGroup.add(bob);
  }

  // Tiara / Headband
  const tiaraGeo = trackGeo(new THREE.TorusGeometry(0.18, 0.016, 6, 16, Math.PI * 0.85));
  const tiara = new THREE.Mesh(tiaraGeo, metalAccentMat);
  tiara.position.set(0, 0.37, 0.03);
  tiara.rotation.x = -0.7;
  tiara.rotation.z = Math.PI * 0.08;
  headGroup.add(tiara);

  // 4. Articulated Arms
  const makeArm = (dir: number): THREE.Group => {
    const shoulder = new THREE.Group();
    shoulder.position.set(dir * 0.24, 0.44, 0);

    const upperGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.2, 6, 10));
    const upper = new THREE.Mesh(upperGeo, skinMat);
    upper.position.y = -0.14;
    upper.castShadow = castShadow;
    shoulder.add(upper);

    const wristGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.048, 0.09, 10));
    const wrist = new THREE.Mesh(wristGeo, secondaryMat);
    wrist.position.y = -0.3;
    shoulder.add(wrist);

    const handGeo = trackGeo(new THREE.SphereGeometry(0.05, 10, 10));
    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -0.38;
    shoulder.add(hand);

    return shoulder;
  };

  const armL = makeArm(-1);
  const armR = makeArm(1);
  torso.add(armL);
  torso.add(armR);

  // 5. Articulated Legs (Hip + Knee + Cleat)
  const makeLeg = (dir: number): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(dir * 0.1, 0.74, 0);

    const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.22, 6, 12));
    const thigh = new THREE.Mesh(thighGeo, skinMat);
    thigh.position.y = -0.18;
    thigh.castShadow = castShadow;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.35;
    hip.add(knee);

    const sockGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.048, 0.26, 12));
    const sock = new THREE.Mesh(sockGeo, secondaryMat);
    sock.position.y = -0.15;
    sock.castShadow = castShadow;
    knee.add(sock);

    // Cleat shoe
    const bootGeo = trackGeo(new THREE.CapsuleGeometry(0.056, 0.12, 6, 10));
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.32, 0.05);
    boot.castShadow = castShadow;
    knee.add(boot);

    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg.hip);
  bodyPivot.add(rightLeg.hip);

  // 6. Iridescent 3D Wings
  const wingGeo = trackGeo(createWingGeometry(wingStyle, char.faction, lowPowerMode));
  const wingL = new THREE.Group();
  wingL.position.set(-0.08, 0.36, -0.14);
  const wingLMesh = new THREE.Mesh(wingGeo, wingMat);
  wingLMesh.scale.set(-1, 1, 1);
  wingLMesh.rotation.y = 0.35;
  wingL.add(wingLMesh);
  torso.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(0.08, 0.36, -0.14);
  const wingRMesh = new THREE.Mesh(wingGeo, wingMat);
  wingRMesh.rotation.y = -0.35;
  wingR.add(wingRMesh);
  torso.add(wingR);

  // 7. Ground Contact Shadow + Active Ring + Magic Aura Shell
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.35, 1.35));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    }),
  );
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.025;
  root.add(shadowMesh);

  const ringGeo = trackGeo(new THREE.PlaneGeometry(1.75, 1.75));
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    }),
  );
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.035;
  root.add(ringMesh);

  const auraGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 1.8, 16, 1, true));
  const auraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: char.accentColor,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const auraMesh = new THREE.Mesh(auraGeo, auraMat);
  auraMesh.position.y = 0.95;
  root.add(auraMesh);

  return {
    root,
    bodyPivot,
    torso,
    headGroup,
    armL,
    armR,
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
