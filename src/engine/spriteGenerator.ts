import * as THREE from 'three';
import type { CharacterDef, WingStyle } from '../types/game';

export const SPRITE_FRAME_COUNT = 6;
export const SPRITE_FRAME_SIZE = 256;

export interface SpriteSheetBundle {
  texture: THREE.CanvasTexture;
  dispose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function drawWings(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  wingColor: string,
  wingStyle: WingStyle,
  faction: CharacterDef['faction'],
  flapScale: number,
  frameIdx: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  const tilt = frameIdx === 4 ? 1.15 : flapScale;
  ctx.scale(tilt, 1);

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);

    const grad = ctx.createLinearGradient(8, -44, 84, 34);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, wingColor);
    grad.addColorStop(1, faction === 'witches' ? '#312e81' : '#f472b6');

    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.88;

    if (wingStyle === 'shadow' || (faction === 'witches' && wingStyle !== 'iridescent')) {
      // Sharp crystalline / bat-wing silhouette
      ctx.beginPath();
      ctx.moveTo(10, -10);
      ctx.quadraticCurveTo(42, -56, 84, -46);
      ctx.quadraticCurveTo(68, -14, 78, 4);
      ctx.quadraticCurveTo(50, 2, 60, 26);
      ctx.quadraticCurveTo(32, 16, 10, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (wingStyle === 'crystal') {
      // Geometric faceted crystal wings
      ctx.beginPath();
      ctx.moveTo(10, -8);
      ctx.lineTo(48, -54);
      ctx.lineTo(86, -30);
      ctx.lineTo(66, 2);
      ctx.lineTo(74, 24);
      ctx.lineTo(38, 28);
      ctx.lineTo(10, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (wingStyle === 'starlight') {
      // Twin starlight ribbons
      ctx.beginPath();
      ctx.moveTo(8, -12);
      ctx.bezierCurveTo(46, -68, 92, -48, 76, -8);
      ctx.bezierCurveTo(60, 4, 32, 4, 10, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(10, 4);
      ctx.bezierCurveTo(48, 2, 74, 18, 56, 40);
      ctx.bezierCurveTo(36, 42, 20, 26, 10, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Classic Enchantix dual butterfly wings
      ctx.beginPath();
      ctx.moveTo(8, -10);
      ctx.bezierCurveTo(32, -64, 92, -60, 82, -16);
      ctx.bezierCurveTo(78, 2, 42, 6, 10, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(10, 2);
      ctx.bezierCurveTo(44, 0, 76, 14, 62, 38);
      ctx.bezierCurveTo(44, 46, 20, 28, 10, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Inner wing vein highlight
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(14, -4);
    ctx.quadraticCurveTo(46, -24, 68, -28);
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();
}

function drawBackHair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  headY: number,
  char: CharacterDef,
  bounceY: number,
) {
  ctx.save();
  ctx.fillStyle = char.hairColor;
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3;

  if (char.hairStyle === 'long_wave') {
    ctx.beginPath();
    ctx.moveTo(cx - 30, headY - 12);
    ctx.bezierCurveTo(cx - 50, headY + 26, cx - 42, headY + 84 + bounceY, cx - 22, headY + 96);
    ctx.lineTo(cx + 22, headY + 96);
    ctx.bezierCurveTo(cx + 42, headY + 84 + bounceY, cx + 50, headY + 26, cx + 30, headY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (char.hairStyle === 'twin_tail') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 24, headY - 14);
      ctx.bezierCurveTo(
        cx + dir * 56,
        headY - 8,
        cx + dir * 60,
        headY + 46 + bounceY,
        cx + dir * 40,
        headY + 78,
      );
      ctx.bezierCurveTo(
        cx + dir * 32,
        headY + 52,
        cx + dir * 32,
        headY + 14,
        cx + dir * 20,
        headY,
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (char.hairStyle === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(cx - 34, headY - 8);
    ctx.lineTo(cx - 56, headY - 26);
    ctx.lineTo(cx - 40, headY + 12);
    ctx.lineTo(cx - 52, headY + 42);
    ctx.lineTo(cx - 24, headY + 54);
    ctx.lineTo(cx + 24, headY + 54);
    ctx.lineTo(cx + 52, headY + 42);
    ctx.lineTo(cx + 40, headY + 12);
    ctx.lineTo(cx + 56, headY - 26);
    ctx.lineTo(cx + 34, headY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (char.hairStyle === 'braids') {
    for (const dir of [-1, 1]) {
      for (let seg = 0; seg < 4; seg++) {
        ctx.beginPath();
        ctx.arc(cx + dir * (28 + seg * 3), headY + 14 + seg * 16, 10 - seg * 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (char.hairStyle === 'crown_bun') {
    ctx.beginPath();
    ctx.arc(cx, headY - 34, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 28, headY);
    ctx.lineTo(cx - 32, headY + 46);
    ctx.lineTo(cx + 32, headY + 46);
    ctx.lineTo(cx + 28, headY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Sleek bob
    ctx.beginPath();
    ctx.arc(cx, headY + 4, 34, Math.PI * 0.9, Math.PI * 2.1);
    ctx.lineTo(cx + 32, headY + 32);
    ctx.quadraticCurveTo(cx, headY + 40, cx - 32, headY + 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  char: CharacterDef,
  kitPrimary: string,
  kitSecondary: string,
  wingStyle: WingStyle,
  frameIdx: number,
  originX: number,
  originY: number,
) {
  const cx = originX + SPRITE_FRAME_SIZE / 2;
  const baseBottom = originY + SPRITE_FRAME_SIZE - 18;

  const bounceY =
    frameIdx === 1 ? -7 : frameIdx === 2 ? -3 : frameIdx === 3 ? -6 : frameIdx === 4 ? -12 : 0;
  const flapScale = frameIdx === 1 || frameIdx === 4 ? 1.06 : frameIdx === 2 ? 0.86 : 0.96;

  ctx.save();

  // Magic aura glow on cast frame
  if (frameIdx === 4) {
    const aura = ctx.createRadialGradient(cx, baseBottom - 95, 10, cx, baseBottom - 95, 112);
    aura.addColorStop(0, char.accentColor + 'cc');
    aura.addColorStop(0.5, char.wingColor + '55');
    aura.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, baseBottom - 95, 112, 0, Math.PI * 2);
    ctx.fill();
  }

  const headY = baseBottom - 144 + bounceY;
  const torsoY = baseBottom - 104 + bounceY;

  // Wings behind torso (fairies only; witches levitate without wings)
  if (char.faction !== 'witches') {
    drawWings(ctx, cx, torsoY + 6, char.wingColor, wingStyle, char.faction, flapScale, frameIdx);
  }

  // Back hair behind head & body
  drawBackHair(ctx, cx, headY, char, bounceY);

  // Legs + boots
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#18181b';

  const drawLeg = (lx: number, ly: number, angle: number, bootColor: string) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    // Thigh/leg
    ctx.fillStyle = char.skinColor;
    drawRoundedRect(ctx, -7, 0, 14, 30, 6);
    ctx.fill();
    ctx.stroke();
    // High magical soccer boot
    ctx.fillStyle = bootColor;
    drawRoundedRect(ctx, -8, 22, 17, 26, 7);
    ctx.fill();
    ctx.stroke();
    // Boot stripe
    ctx.fillStyle = kitSecondary;
    ctx.fillRect(-7, 26, 15, 5);
    ctx.restore();
  };

  if (frameIdx === 1) {
    drawLeg(cx - 12, torsoY + 46, 0.34, kitPrimary);
    drawLeg(cx + 12, torsoY + 46, -0.34, kitPrimary);
  } else if (frameIdx === 2) {
    drawLeg(cx - 12, torsoY + 46, -0.32, kitPrimary);
    drawLeg(cx + 12, torsoY + 46, 0.32, kitPrimary);
  } else if (frameIdx === 3) {
    // Power kick pose!
    drawLeg(cx - 12, torsoY + 46, 0.14, kitPrimary);
    drawLeg(cx + 14, torsoY + 42, -0.92, kitSecondary);
  } else {
    drawLeg(cx - 11, torsoY + 46, 0.05, kitPrimary);
    drawLeg(cx + 11, torsoY + 46, -0.05, kitPrimary);
  }

  // Torso / Athletic Fairy-Witch Jersey + Skirt/Shorts
  ctx.fillStyle = kitPrimary;
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 18, torsoY);
  ctx.lineTo(cx + 18, torsoY);
  ctx.lineTo(cx + 22, torsoY + 34);
  ctx.lineTo(cx - 22, torsoY + 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Secondary kit V-stripe & skirt flare
  ctx.fillStyle = kitSecondary;
  ctx.beginPath();
  ctx.moveTo(cx - 13, torsoY);
  ctx.lineTo(cx, torsoY + 16);
  ctx.lineTo(cx + 13, torsoY);
  ctx.lineTo(cx + 8, torsoY);
  ctx.lineTo(cx, torsoY + 9);
  ctx.lineTo(cx - 8, torsoY);
  ctx.closePath();
  ctx.fill();

  // Skirt / shorts
  ctx.fillStyle = char.faction === 'witches' ? '#1e1b4b' : kitSecondary;
  ctx.beginPath();
  ctx.moveTo(cx - 21, torsoY + 32);
  ctx.lineTo(cx + 21, torsoY + 32);
  ctx.lineTo(cx + 29, torsoY + 52);
  ctx.lineTo(cx - 29, torsoY + 52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center emblem (star for fairies, diamond rune for witches)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  if (char.faction === 'fairies') {
    ctx.arc(cx, torsoY + 22, 4.5, 0, Math.PI * 2);
  } else {
    ctx.moveTo(cx, torsoY + 16);
    ctx.lineTo(cx + 6, torsoY + 22);
    ctx.lineTo(cx, torsoY + 28);
    ctx.lineTo(cx - 6, torsoY + 22);
    ctx.closePath();
  }
  ctx.fill();

  // Arms
  const drawArm = (ax: number, ay: number, angle: number) => {
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.fillStyle = char.skinColor;
    drawRoundedRect(ctx, -5, 0, 10, 28, 5);
    ctx.fill();
    ctx.stroke();
    // Wristband / glove
    ctx.fillStyle = kitSecondary;
    drawRoundedRect(ctx, -6, 18, 12, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  if (frameIdx === 4) {
    drawArm(cx - 20, torsoY + 6, 2.35);
    drawArm(cx + 20, torsoY + 6, -2.35);
  } else if (frameIdx === 3) {
    drawArm(cx - 20, torsoY + 6, 0.85);
    drawArm(cx + 20, torsoY + 6, -0.55);
  } else if (frameIdx === 1) {
    drawArm(cx - 20, torsoY + 6, 0.55);
    drawArm(cx + 20, torsoY + 6, -0.55);
  } else if (frameIdx === 2) {
    drawArm(cx - 20, torsoY + 6, -0.55);
    drawArm(cx + 20, torsoY + 6, 0.55);
  } else {
    drawArm(cx - 20, torsoY + 6, 0.28);
    drawArm(cx + 20, torsoY + 6, -0.28);
  }

  // Head
  ctx.fillStyle = char.skinColor;
  ctx.beginPath();
  ctx.arc(cx, headY, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Anime eyes
  for (const dir of [-1, 1]) {
    const ex = cx + dir * 10;
    const ey = headY + 2;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 6, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = char.eyeColor;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 0.5, 4.2, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex, ey + 1, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 1.5, ey - 2, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Lash / brow
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (char.faction === 'witches') {
      ctx.moveTo(ex - dir * 5, ey - 8);
      ctx.lineTo(ex + dir * 6, ey - 11);
    } else {
      ctx.arc(ex, ey - 1, 6.5, Math.PI * 1.15, Math.PI * 1.85);
    }
    ctx.stroke();
  }

  // Smile / smirk
  ctx.strokeStyle = '#9f1239';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (frameIdx === 5) {
    ctx.arc(cx, headY + 15, 4, 0, Math.PI * 2);
  } else {
    ctx.arc(cx, headY + 11, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();

  // Front bangs & hair crown
  ctx.fillStyle = char.hairColor;
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, headY - 4, 28, Math.PI * 0.95, Math.PI * 2.05);
  ctx.lineTo(cx + 22, headY - 2);
  ctx.quadraticCurveTo(cx + 10, headY - 12, cx, headY - 2);
  ctx.quadraticCurveTo(cx - 10, headY - 12, cx - 22, headY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tiara / Headband
  ctx.fillStyle = char.accentColor;
  ctx.beginPath();
  if (char.faction === 'fairies') {
    ctx.moveTo(cx - 10, headY - 26);
    ctx.lineTo(cx, headY - 36);
    ctx.lineTo(cx + 10, headY - 26);
    ctx.closePath();
  } else {
    ctx.moveTo(cx - 12, headY - 24);
    ctx.lineTo(cx - 6, headY - 36);
    ctx.lineTo(cx, headY - 27);
    ctx.lineTo(cx + 6, headY - 36);
    ctx.lineTo(cx + 12, headY - 24);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Frame 3 kick spark / Frame 5 stun stars
  if (frameIdx === 3) {
    ctx.strokeStyle = char.accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx + 38, torsoY + 62, 16, 0, Math.PI * 1.4);
    ctx.stroke();
  } else if (frameIdx === 5) {
    ctx.fillStyle = '#bae6fd';
    for (let s = 0; s < 3; s++) {
      ctx.beginPath();
      ctx.arc(cx - 24 + s * 24, headY - 40, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function createCharacterSpriteSheet(
  char: CharacterDef,
  kitPrimary: string,
  kitSecondary: string,
  wingStyle: WingStyle,
  maxAnisotropy: number,
): SpriteSheetBundle {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_FRAME_SIZE * SPRITE_FRAME_COUNT;
  canvas.height = SPRITE_FRAME_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < SPRITE_FRAME_COUNT; i++) {
    drawCharacterFrame(
      ctx,
      char,
      kitPrimary,
      kitSecondary,
      wingStyle,
      i,
      i * SPRITE_FRAME_SIZE,
      0,
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.repeat.set(1 / SPRITE_FRAME_COUNT, 1);
  texture.offset.set(0, 0);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;

  return {
    texture,
    dispose: () => texture.dispose(),
  };
}
