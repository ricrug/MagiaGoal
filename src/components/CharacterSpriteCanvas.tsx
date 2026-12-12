import { useEffect, useRef } from 'react';
import { SPRITE_FRAME_SIZE, drawCharacterFrame } from '../engine/spriteGenerator';
import type { CharacterDef, WingStyle } from '../types/game';

interface CharacterSpriteCanvasProps {
  character: CharacterDef;
  kitPrimary: string;
  kitSecondary: string;
  wingStyle: WingStyle;
  frameIdx?: number;
  size?: number;
  className?: string;
}

export function CharacterSpriteCanvas({
  character,
  kitPrimary,
  kitSecondary,
  wingStyle,
  frameIdx = 0,
  size = 96,
  className = '',
}: CharacterSpriteCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, SPRITE_FRAME_SIZE, SPRITE_FRAME_SIZE);
    drawCharacterFrame(
      ctx,
      character,
      kitPrimary,
      kitSecondary,
      wingStyle,
      frameIdx,
      0,
      0,
    );
  }, [character, kitPrimary, kitSecondary, wingStyle, frameIdx]);

  return (
    <canvas
      ref={canvasRef}
      width={SPRITE_FRAME_SIZE}
      height={SPRITE_FRAME_SIZE}
      style={{ width: size, height: size }}
      className={className}
      aria-label={`Sprite di ${character.name}`}
    />
  );
}
