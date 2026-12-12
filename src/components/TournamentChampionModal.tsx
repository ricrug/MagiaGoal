import { Crown, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { soundEngine } from '../engine/soundEffects';
import type { TournamentState } from '../types/game';

interface TournamentChampionModalProps {
  tournament: TournamentState;
  championTeamName: string;
  kitPrimary: string;
  kitSecondary: string;
  onStartNewTournament: () => void;
  onCloseToBracket: () => void;
}

interface CanvasConfetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'rect' | 'spark';
}

const CELEBRATION_COLORS = [
  '#fde047',
  '#f59e0b',
  '#ec4899',
  '#22d3ee',
  '#4ade80',
  '#c084fc',
  '#ffffff',
  '#fb7185',
];

export function TournamentChampionModal({
  tournament,
  championTeamName,
  kitPrimary,
  kitSecondary,
  onStartNewTournament,
  onCloseToBracket,
}: TournamentChampionModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    soundEngine.playChampionFanfare();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const particles: CanvasConfetti[] = [];

    const spawnCannon = (originX: number, originY: number, dirX: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + dirX * (0.28 + Math.random() * 0.52) + (Math.random() - 0.5) * 0.45;
        const speed = 380 + Math.random() * 540;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: 7 + Math.random() * 7,
          h: 4 + Math.random() * 5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 11,
          color: CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)],
          life: 3.4 + Math.random() * 2.2,
          maxLife: 5.6,
          shape: 'rect',
        });
      }
    };

    const spawnFirework = (cx: number, cy: number) => {
      const hueColor = CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)];
      for (let i = 0; i < 42; i++) {
        const ang = (i / 42) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        const spd = 110 + Math.random() * 230;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          w: 4.5,
          h: 4.5,
          rot: 0,
          vrot: 0,
          color: i % 3 === 0 ? '#ffffff' : hueColor,
          life: 1.15 + Math.random() * 0.55,
          maxLife: 1.7,
          shape: 'spark',
        });
      }
    };

    // Initial twin corner cannon explosion + celebratory fireworks
    spawnCannon(width * 0.08, height * 0.92, 0.72, prefersReducedMotion ? 36 : 95);
    spawnCannon(width * 0.92, height * 0.92, -0.72, prefersReducedMotion ? 36 : 95);
    spawnFirework(width * 0.25, height * 0.24);
    spawnFirework(width * 0.75, height * 0.22);

    let rafId = 0;
    let lastTime = performance.now();
    let cannonTimer = 1.45;
    let fireworkTimer = 0.95;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      if (!prefersReducedMotion) {
        cannonTimer -= dt;
        if (cannonTimer <= 0) {
          cannonTimer = 1.9;
          spawnCannon(width * 0.06, height * 0.95, 0.78, 45);
          spawnCannon(width * 0.94, height * 0.95, -0.78, 45);
        }

        fireworkTimer -= dt;
        if (fireworkTimer <= 0) {
          fireworkTimer = 1.35 + Math.random() * 0.85;
          spawnFirework(width * (0.16 + Math.random() * 0.68), height * (0.14 + Math.random() * 0.34));
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0 || p.y > height + 40) {
          particles.splice(i, 1);
          continue;
        }

        if (p.shape === 'rect') {
          p.vy += 420 * dt;
          p.vx *= Math.exp(-0.9 * dt);
          p.x += p.vx * dt + Math.sin(now * 0.005 + i) * 28 * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;

          const alpha = Math.min(1, p.life / 0.75);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h * Math.abs(Math.cos(p.rot * 1.4)));
          ctx.restore();
        } else {
          p.vy += 170 * dt;
          p.vx *= Math.exp(-1.9 * dt);
          p.vy *= Math.exp(-1.2 * dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          const alpha = Math.max(0, p.life / p.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.w * (0.5 + alpha * 0.5), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#060711]/92 p-4">
      {/* Full-Screen Continuous Confetti & Fireworks Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 h-full w-full"
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.82, y: 28 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 210, damping: 18 }}
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-amber-300/45 bg-gradient-to-b from-[#1a1638] via-[#111328] to-[#0b0d1c] p-6 text-center shadow-2xl shadow-amber-500/20 sm:p-8"
      >
        <button
          type="button"
          onClick={onCloseToBracket}
          className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white"
          aria-label="Chiudi celebrazione"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Animated Sunburst Halo + Golden Championship Cup */}
        <div className="relative mx-auto flex h-48 w-48 items-center justify-center">
          {/* Rotating Golden Celestial Rays */}
          <motion.svg
            viewBox="0 0 220 220"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 22, ease: 'linear' }}
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="cupGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fde047" stopOpacity="0.8" />
                <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="110" cy="110" r="104" fill="url(#cupGlow)" />
            {Array.from({ length: 12 }).map((_, idx) => (
              <polygon
                key={idx}
                points="110,110 102,12 118,12"
                fill="#fde047"
                fillOpacity="0.26"
                transform={`rotate(${idx * 30} 110 110)`}
              />
            ))}
          </motion.svg>

          {/* Floating Sparkles around Trophy */}
          {[
            { top: '12%', left: '16%', delay: 0 },
            { top: '18%', right: '14%', delay: 0.4 },
            { bottom: '20%', left: '14%', delay: 0.8 },
            { bottom: '16%', right: '18%', delay: 1.2 },
          ].map((pos, idx) => (
            <motion.div
              key={idx}
              style={pos}
              className="pointer-events-none absolute text-amber-200"
              animate={{ scale: [0.6, 1.25, 0.6], opacity: [0.35, 1, 0.35], y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 2.2, delay: pos.delay, ease: 'easeInOut' }}
            >
              <Sparkles className="h-4 w-4" />
            </motion.div>
          ))}

          {/* Layered Metallic Gold Championship Cup */}
          <motion.div
            initial={{ scale: 0.45, rotate: -10, y: 24 }}
            animate={{ scale: 1, rotate: 0, y: [0, -7, 0] }}
            transition={{
              scale: { type: 'spring', stiffness: 220, damping: 14, delay: 0.12 },
              rotate: { type: 'spring', stiffness: 180, damping: 15, delay: 0.12 },
              y: { repeat: Infinity, duration: 2.8, ease: 'easeInOut', delay: 0.6 },
            }}
            className="relative z-10"
          >
            <svg
              viewBox="0 0 160 175"
              className="h-40 w-40 drop-shadow-[0_14px_28px_rgba(245,158,11,0.48)]"
              role="img"
              aria-label="Coppa del Vincitore"
            >
              <defs>
                <linearGradient id="goldBody" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="32%" stopColor="#facc15" />
                  <stop offset="68%" stopColor="#d97706" />
                  <stop offset="100%" stopColor="#fef08a" />
                </linearGradient>
                <linearGradient id="goldDark" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#b45309" />
                  <stop offset="100%" stopColor="#78350f" />
                </linearGradient>
                <linearGradient id="baseMarble" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#1e1b4b" />
                  <stop offset="50%" stopColor="#312e81" />
                  <stop offset="100%" stopColor="#1e1b4b" />
                </linearGradient>
              </defs>

              {/* Ornate Side Handles */}
              <path
                d="M42 36 C16 36, 14 78, 44 84 C47 85, 50 76, 46 74 C28 70, 29 48, 44 47 Z"
                fill="url(#goldBody)"
                stroke="#fef08a"
                strokeWidth="1.5"
              />
              <path
                d="M118 36 C144 36, 146 78, 116 84 C113 85, 110 76, 114 74 C132 70, 131 48, 116 47 Z"
                fill="url(#goldBody)"
                stroke="#fef08a"
                strokeWidth="1.5"
              />

              {/* Main Cup Chalice */}
              <path
                d="M40 24 L120 24 L112 78 C108 99, 95 110, 80 112 C65 110, 52 99, 48 78 Z"
                fill="url(#goldBody)"
                stroke="#fef9c3"
                strokeWidth="2"
              />

              {/* Rim Highlight */}
              <ellipse cx="80" cy="24" rx="41" ry="7" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" />

              {/* Specular Glint Strip */}
              <path
                d="M54 34 L63 34 L59 84 C58 92, 54 96, 51 94 Z"
                fill="#ffffff"
                fillOpacity="0.45"
              />

              {/* Central Star Emblem */}
              <polygon
                points="80,45 85,58 99,58 88,67 92,80 80,72 68,80 72,67 61,58 75,58"
                fill="#ffffff"
                fillOpacity="0.92"
                stroke="#d97706"
                strokeWidth="1.5"
              />

              {/* Sculpted Stem */}
              <rect x="71" y="109" width="18" height="26" rx="4" fill="url(#goldBody)" />
              <ellipse cx="80" cy="122" rx="14" ry="5" fill="#fef08a" />

              {/* Pedestal Base */}
              <path d="M52 135 L108 135 L118 158 L42 158 Z" fill="url(#baseMarble)" stroke="#facc15" strokeWidth="2" />
              <rect x="36" y="156" width="88" height="10" rx="4" fill="url(#goldDark)" stroke="#fde047" strokeWidth="1.5" />
              {/* Nameplate */}
              <rect x="57" y="141" width="46" height="10" rx="2" fill="#facc15" />
            </svg>
          </motion.div>
        </div>

        {/* Champion Typography */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-2 space-y-2"
        >
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-amber-300 uppercase">
            <Crown className="h-4 w-4" />
            <span>Campioni del Torneo</span>
            <Crown className="h-4 w-4" />
          </div>

          <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {championTeamName}
          </h2>

          <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-300">
            <span
              className="inline-block h-3 w-3 rounded-xs border border-white/40"
              style={{
                background: `linear-gradient(135deg, ${kitPrimary}, ${kitSecondary})`,
              }}
            />
            <span>{tournament.name}</span>
          </div>
        </motion.div>

        {/* Tournament Stats Recap */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38 }}
          className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          <div className="rounded-xl border border-amber-300/20 bg-white/5 p-3">
            <p className="text-[11px] text-slate-400">Gol Fatti</p>
            <p className="font-mono-nums mt-0.5 text-xl font-extrabold text-white">
              {tournament.playerGoals}
            </p>
          </div>
          <div className="rounded-xl border border-amber-300/20 bg-white/5 p-3">
            <p className="text-[11px] text-slate-400">Gol Subiti</p>
            <p className="font-mono-nums mt-0.5 text-xl font-extrabold text-slate-200">
              {tournament.playerConceded}
            </p>
          </div>
          <div className="rounded-xl border border-amber-300/20 bg-white/5 p-3">
            <p className="text-[11px] text-slate-400">Gol Magici</p>
            <p className="font-mono-nums mt-0.5 text-xl font-extrabold text-pink-300">
              {tournament.playerMagicGoals}
            </p>
          </div>
          <div className="rounded-xl border border-amber-300/25 bg-amber-500/15 p-3">
            <p className="text-[11px] text-amber-200">Coppe Vinte</p>
            <p className="font-mono-nums mt-0.5 flex items-center justify-center gap-1 text-xl font-extrabold text-amber-300">
              <Trophy className="h-4 w-4" />
              {tournament.championshipsWon}
            </p>
          </div>
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.48 }}
          className="mt-6 grid grid-cols-2 gap-3"
        >
          <button
            type="button"
            onClick={onStartNewTournament}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Nuovo Torneo</span>
          </button>
          <button
            type="button"
            onClick={onCloseToBracket}
            className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white hover:bg-white/10"
          >
            <span>Vedi Tabellone</span>
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}
