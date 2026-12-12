import { ArrowRightLeft, Feather, Footprints, Sparkles, Wind, Zap } from 'lucide-react';
import { useRef, useState } from 'react';

interface MobileControlsOverlayProps {
  hasBall: boolean;
  isSliding: boolean;
  slideCooldownRatio: number;
  isAimingShot: boolean;
  shootChargeRatio: number;
  canFly: boolean;
  isFlying: boolean;
  flightFuel: number;
  magicCharge: number;
  powerName: string;
  onMove: (x: number, y: number) => void;
  onPass: () => void;
  onShootStart: () => void;
  onShootEnd: () => void;
  onSlide: () => void;
  onDash: () => void;
  onMagic: () => void;
  onFlyStart: () => void;
  onFlyEnd: () => void;
}

export function MobileControlsOverlay({
  hasBall,
  isSliding,
  slideCooldownRatio,
  isAimingShot,
  shootChargeRatio,
  canFly,
  isFlying,
  flightFuel,
  magicCharge,
  powerName,
  onMove,
  onPass,
  onShootStart,
  onShootEnd,
  onSlide,
  onDash,
  onMagic,
  onFlyStart,
  onFlyEnd,
}: MobileControlsOverlayProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const maxRadius = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobPos({ x: dx, y: dy });
    onMove(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobPos({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const magicReady = magicCharge >= 100;
  const slideReady = slideCooldownRatio <= 0.02;
  const ringCircumference = 2 * Math.PI * 26;
  const ringOffset = ringCircumference * (1 - Math.min(100, Math.max(0, magicCharge)) / 100);
  const slideRingOffset = ringCircumference * Math.min(1, Math.max(0, slideCooldownRatio));
  const shootRingOffset = ringCircumference * (1 - Math.min(1, Math.max(0, shootChargeRatio)));
  const flightRingOffset = ringCircumference * (1 - Math.min(100, Math.max(0, flightFuel)) / 100);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-4 sm:px-6 sm:pb-6">
      {/* Left: Virtual Analog Joystick */}
      <div className="pointer-events-auto flex flex-col items-start gap-2">
        <div
          ref={baseRef}
          onPointerDown={(e) => {
            if (pointerIdRef.current !== null) return;
            pointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current === e.pointerId) {
              resetStick();
            }
          }}
          onPointerCancel={(e) => {
            if (pointerIdRef.current === e.pointerId) {
              resetStick();
            }
          }}
          className="touch-none-control relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/25 bg-[#0b0d1c]/75 shadow-lg sm:h-32 sm:w-32"
          aria-label="Joystick direzionale"
        >
          {/* Crosshair guide */}
          <div className="pointer-events-none absolute h-16 w-16 rounded-full border border-white/10" />
          <div
            style={{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
            }}
            className="pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border border-white/50 bg-pink-500/85 shadow-md"
          >
            <div className="h-4 w-4 rounded-full bg-white/80" />
          </div>
        </div>
        <span className="hidden text-[11px] font-medium text-slate-300/80 md:inline">
          WASD / Frecce per muoverti
        </span>
      </div>

      {/* Right: Arcade Action Buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <div className="touch-none-control flex items-end gap-2.5 sm:gap-3">
          {/* Jump & Fairy Flight Button */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              onFlyStart();
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onFlyEnd();
            }}
            onPointerCancel={() => {
              onFlyEnd();
            }}
            className={`relative flex min-h-[56px] min-w-[56px] flex-col items-center justify-center rounded-full border shadow-lg transition-transform active:scale-95 sm:h-16 sm:w-16 ${
              isFlying
                ? 'scale-105 border-sky-200 bg-gradient-to-br from-sky-500 to-fuchsia-500 text-white shadow-sky-400/40'
                : 'border-sky-300/60 bg-[#0b0d1c]/88 text-sky-200'
            }`}
            aria-label={
              canFly
                ? 'Tocca per saltare, tieni premuto per volare'
                : 'Tocca per saltare'
            }
          >
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              viewBox="0 0 60 60"
            >
              <circle
                cx="30"
                cy="30"
                r="26"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="3.5"
              />
              <circle
                cx="30"
                cy="30"
                r="26"
                fill="none"
                stroke={isFlying ? '#fef08a' : '#38bdf8'}
                strokeWidth="3.5"
                strokeDasharray={ringCircumference}
                strokeDashoffset={flightRingOffset}
                strokeLinecap="round"
              />
            </svg>
            <Feather className="h-5 w-5" />
            <span className="text-[10px] font-semibold tracking-tight">
              {canFly && isFlying ? 'Volo' : 'Salta'}
            </span>
          </button>

          <div className="relative grid grid-cols-2 gap-2.5 sm:gap-3">
            {/* Magic Power Button */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onMagic();
              }}
              disabled={!magicReady}
              title={powerName}
              className={`relative flex min-h-[56px] min-w-[56px] flex-col items-center justify-center rounded-full border transition-transform active:scale-95 sm:h-16 sm:w-16 ${
                magicReady
                  ? 'border-amber-300 bg-gradient-to-br from-pink-500 to-amber-500 text-white shadow-lg shadow-pink-500/35'
                  : 'border-white/20 bg-[#0b0d1c]/80 text-slate-400'
              }`}
              aria-label={`Potere magico: ${powerName}`}
            >
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                viewBox="0 0 60 60"
              >
                <circle
                  cx="30"
                  cy="30"
                  r="26"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="3.5"
                />
                <circle
                  cx="30"
                  cy="30"
                  r="26"
                  fill="none"
                  stroke={magicReady ? '#fef08a' : '#f472b6'}
                  strokeWidth="3.5"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                />
              </svg>
              <Sparkles className="h-5 w-5" />
              <span className="text-[10px] font-semibold tracking-tight">Magia</span>
            </button>

            {/* Sprint / Dash Button */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onDash();
              }}
              className="flex min-h-[56px] min-w-[56px] flex-col items-center justify-center rounded-full border border-cyan-300/40 bg-[#0b0d1c]/85 text-cyan-200 shadow-md transition-transform active:scale-95 sm:h-16 sm:w-16"
              aria-label="Scatto veloce"
            >
              <Zap className="h-5 w-5" />
              <span className="text-[10px] font-semibold tracking-tight">Scatto</span>
            </button>

            {/* Pass / Switch Button */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onPass();
              }}
              className="flex min-h-[56px] min-w-[56px] flex-col items-center justify-center rounded-full border border-sky-300/50 bg-sky-600/90 text-white shadow-md transition-transform active:scale-95 sm:h-16 sm:w-16"
              aria-label={hasBall ? 'Passa palla' : 'Cambia giocatrice'}
            >
              <ArrowRightLeft className="h-5 w-5" />
              <span className="text-[10px] font-semibold tracking-tight">
                {hasBall ? 'Passa' : 'Cambia'}
              </span>
            </button>

            {/* Contextual Hold-to-Aim Shoot (with ball) / Slide Tackle Scivolata (off ball) */}
            {hasBall ? (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onShootStart();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  onShootEnd();
                }}
                onPointerCancel={() => {
                  onShootEnd();
                }}
                className={`relative flex min-h-[56px] min-w-[56px] flex-col items-center justify-center rounded-full border text-white shadow-lg transition-transform active:scale-95 sm:h-16 sm:w-16 ${
                  isAimingShot
                    ? 'scale-105 border-amber-300 bg-gradient-to-br from-pink-500 to-amber-500 shadow-amber-400/40'
                    : 'border-pink-300/60 bg-pink-600/95'
                }`}
                aria-label="Tieni premuto per mirare il tiro, rilascia per tirare"
              >
                {isAimingShot && (
                  <svg
                    className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                    viewBox="0 0 60 60"
                  >
                    <circle
                      cx="30"
                      cy="30"
                      r="26"
                      fill="none"
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="4"
                    />
                    <circle
                      cx="30"
                      cy="30"
                      r="26"
                      fill="none"
                      stroke="#fef08a"
                      strokeWidth="4"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={shootRingOffset}
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                <Footprints className="h-5 w-5" />
                <span className="text-[10px] font-semibold tracking-tight">
                  {isAimingShot ? 'Mira' : 'Tira'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onSlide();
                }}
                className={`relative flex min-h-[56px] min-w-[56px] flex-col items-center justify-center rounded-full border shadow-lg transition-transform active:scale-95 sm:h-16 sm:w-16 ${
                  isSliding
                    ? 'scale-95 border-amber-300 bg-emerald-500 text-white'
                    : slideReady
                    ? 'border-emerald-300/80 bg-emerald-600/95 text-white'
                    : 'border-white/20 bg-[#0b0d1c]/85 text-slate-300'
                }`}
                aria-label="Scivolata per rubare palla"
              >
                {!slideReady && (
                  <svg
                    className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                    viewBox="0 0 60 60"
                  >
                    <circle
                      cx="30"
                      cy="30"
                      r="26"
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="30"
                      cy="30"
                      r="26"
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="3.5"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={slideRingOffset}
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                <Wind className="h-5 w-5" />
                <span className="text-[10px] font-semibold tracking-tight">Scivolata</span>
              </button>
            )}
          </div>
        </div>

        <span className="hidden text-[11px] font-medium text-slate-300/85 md:inline">
          {hasBall
            ? `J Passa · Tieni K + Frecce per mirare${canFly ? ' · Spazio/V Salta & Vola' : ' · Spazio/V Salta'} · E Magia`
            : `J Cambia · K o F Scivolata${canFly ? ' · Spazio/V Salta & Vola' : ' · Spazio/V Salta'} · Shift Scatto`}
        </span>
      </div>
    </div>
  );
}
