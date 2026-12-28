import { useEffect, useRef } from 'react';
import type { ScenePreferences } from '../types/portal';
import { getSpeedMultiplier } from '../utils/portalLogic';

interface LiveBackgroundProps {
  preferences: ScenePreferences;
  subtleMode?: boolean;
}

interface DataPacket {
  pathIndex: number;
  progress: number;
  speed: number;
  color: string;
  size: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  color: string;
}

interface CircuitPath {
  points: Array<[number, number]>;
}

const CIRCUIT_PATHS: CircuitPath[] = [
  {
    points: [
      [0, 0.24],
      [0.09, 0.24],
      [0.14, 0.29],
      [0.24, 0.29],
      [0.28, 0.34],
    ],
  },
  {
    points: [
      [0, 0.38],
      [0.07, 0.38],
      [0.11, 0.44],
      [0.19, 0.44],
      [0.24, 0.49],
    ],
  },
  {
    points: [
      [0.03, 0.68],
      [0.12, 0.68],
      [0.18, 0.61],
      [0.26, 0.61],
    ],
  },
  {
    points: [
      [0.1, 0.85],
      [0.18, 0.76],
      [0.28, 0.76],
      [0.33, 0.69],
    ],
  },
  {
    points: [
      [1, 0.22],
      [0.88, 0.22],
      [0.82, 0.29],
      [0.73, 0.29],
    ],
  },
  {
    points: [
      [1, 0.36],
      [0.91, 0.36],
      [0.86, 0.42],
      [0.77, 0.42],
    ],
  },
  {
    points: [
      [0.96, 0.64],
      [0.84, 0.64],
      [0.79, 0.56],
      [0.71, 0.56],
    ],
  },
  {
    points: [
      [0.88, 0.82],
      [0.76, 0.82],
      [0.69, 0.72],
      [0.61, 0.72],
    ],
  },
];

function getPointOnPath(
  path: CircuitPath,
  t: number,
  w: number,
  h: number
): [number, number] {
  const segs = path.points.length - 1;
  const scaled = Math.max(0, Math.min(0.9999, t)) * segs;
  const idx = Math.floor(scaled);
  const localT = scaled - idx;
  const [x1, y1] = path.points[idx];
  const [x2, y2] = path.points[idx + 1];
  return [(x1 + (x2 - x1) * localT) * w, (y1 + (y2 - y1) * localT) * h];
}

function drawFingerprintArcs(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  time: number,
  scanY: number,
  opacity: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  const ringCount = 11;
  for (let i = 1; i <= ringCount; i++) {
    const r = (radius / ringCount) * i;
    const rx = r * 0.76;
    const ry = r * 1.12;
    const distToScan = Math.abs(scanY - cy);
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.2 - i * 0.55);
    const scanBoost = distToScan < radius * 0.9 ? 0.25 : 0;
    ctx.strokeStyle = `rgba(0, 229, 255, ${(0.08 + pulse * 0.14 + scanBoost * 0.22) * opacity})`;
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.15;

    // Split each ridge into natural biometric arc segments
    const startAngle = -Math.PI * 0.85 + Math.sin(i * 1.3 + time * 0.35) * 0.18;
    const gap = 0.28 + (i % 2) * 0.14;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, startAngle, startAngle + Math.PI * 0.92);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(
      0,
      0,
      rx,
      ry,
      0,
      startAngle + Math.PI * 0.92 + gap,
      startAngle + Math.PI * 2 - gap * 0.6
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function LiveBackground({ preferences, subtleMode = false }: LiveBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; tx: number; ty: number }>({
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
  });
  const prefsRef = useRef(preferences);

  prefsRef.current = preferences;

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const nx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pointerRef.current.tx = nx;
      pointerRef.current.ty = ny;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = Array.from({ length: 42 }, (_, idx) => {
      const seed = (idx + 1) * 97.31;
      const rand = (offset: number) => {
        const s = Math.sin(seed + offset) * 10000;
        return s - Math.floor(s);
      };
      return {
        x: rand(1),
        y: rand(2),
        vx: (rand(3) - 0.5) * 0.018,
        vy: -0.006 - rand(4) * 0.018,
        radius: 1.1 + rand(5) * 2.0,
        alpha: 0.25 + rand(6) * 0.48,
        phase: rand(7) * Math.PI * 2,
        color: idx % 4 === 0 ? '57, 255, 107' : '0, 229, 255',
      };
    });

    const packets: DataPacket[] = CIRCUIT_PATHS.flatMap((_, pathIndex) => [
      {
        pathIndex,
        progress: (pathIndex * 0.17) % 1,
        speed: 0.16 + (pathIndex % 3) * 0.055,
        color: pathIndex < 4 ? '#39ff6b' : '#00e5ff',
        size: 3.1,
      },
      {
        pathIndex,
        progress: (pathIndex * 0.17 + 0.5) % 1,
        speed: 0.14 + (pathIndex % 2) * 0.06,
        color: '#38bdf8',
        size: 2.3,
      },
    ]);

    const matrixNodes = Array.from({ length: 24 }, (_, idx) => {
      const seed = (idx + 3) * 43.17;
      const rand = (offset: number) => {
        const s = Math.sin(seed + offset) * 10000;
        return s - Math.floor(s);
      };
      return {
        x: rand(1),
        y: rand(2) * 0.72,
        vx: (rand(3) - 0.5) * 0.024,
        vy: (rand(4) - 0.5) * 0.018,
        r: 1.9 + rand(5) * 2.2,
      };
    });

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const renderFrame = (ts: number) => {
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      const { sceneId, speed, paused } = prefsRef.current;
      const effectivePaused = paused || prefersReduced;
      const mult = effectivePaused ? 0 : getSpeedMultiplier(speed);
      elapsed += dt * mult;

      // Smooth pointer parallax easing
      const p = pointerRef.current;
      p.x += (p.tx - p.x) * Math.min(1, dt * 4.5);
      p.y += (p.ty - p.y) * Math.min(1, dt * 4.5);

      ctx.clearRect(0, 0, width, height);
      const px = p.x * 14;
      const py = p.y * 10;

      if (sceneId === 'cyber-biometric') {
        // Serene matte slate blue-gray gradient matching the glassmorphism reference
        const bgGrad = ctx.createRadialGradient(
          width * 0.5 + px * 0.8,
          height * 0.36 + py * 0.8,
          Math.min(width, height) * 0.05,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.82
        );
        bgGrad.addColorStop(0, '#859aa8');
        bgGrad.addColorStop(0.36, '#6e8392');
        bgGrad.addColorStop(0.74, '#4c5f6c');
        bgGrad.addColorStop(1, '#374854');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // Soft ambient frosted light orbs gently drifting for subtle live motion
        const orbs = [
          { bx: 0.22, by: 0.3, r: 0.26, ampX: 0.04, ampY: 0.03, spd: 0.28, alpha: 0.14 },
          { bx: 0.78, by: 0.65, r: 0.3, ampX: 0.05, ampY: 0.04, spd: -0.22, alpha: 0.11 },
          { bx: 0.52, by: 0.18, r: 0.22, ampX: 0.03, ampY: 0.025, spd: 0.35, alpha: 0.12 },
        ];
        for (const orb of orbs) {
          const ox = width * (orb.bx + Math.sin(elapsed * orb.spd) * orb.ampX) + px * 0.6;
          const oy = height * (orb.by + Math.cos(elapsed * orb.spd * 0.9) * orb.ampY) + py * 0.6;
          const rad = Math.min(width, height) * orb.r;
          const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, rad);
          og.addColorStop(0, `rgba(255, 255, 255, ${orb.alpha})`);
          og.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(ox, oy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        // Advance packet progress gracefully to keep unused helper reference clean
        for (const packet of packets) {
          packet.progress = (packet.progress + dt * packet.speed * mult) % 1;
        }
      } else if (sceneId === 'neural-matrix') {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
        bgGrad.addColorStop(0, '#020814');
        bgGrad.addColorStop(0.58, '#04172b');
        bgGrad.addColorStop(1, '#03201b');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        const core = ctx.createRadialGradient(
          width * 0.5 + px,
          height * 0.45 + py,
          20,
          width * 0.5,
          height * 0.45,
          Math.max(width, height) * 0.55
        );
        core.addColorStop(0, 'rgba(0, 229, 255, 0.22)');
        core.addColorStop(0.45, 'rgba(57, 255, 107, 0.08)');
        core.addColorStop(1, 'rgba(2, 8, 20, 0)');
        ctx.fillStyle = core;
        ctx.fillRect(0, 0, width, height);

        // Perspective cyber grid floor (batched vertical lines)
        const horizonY = height * 0.62 + py * 0.3;
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const vLines = 14;
        for (let i = -vLines; i <= vLines; i++) {
          ctx.moveTo(width * 0.5 + i * 32 + px * 0.5, horizonY);
          ctx.lineTo(width * 0.5 + i * 190, height + 20);
        }
        ctx.stroke();

        const hCount = 11;
        const scrollOffset = (elapsed * 0.65) % 1;
        for (let i = 0; i < hCount; i++) {
          const t = (i + scrollOffset) / hCount;
          const y = horizonY + Math.pow(t, 2.2) * (height - horizonY + 10);
          ctx.strokeStyle = `rgba(57, 255, 107, ${0.08 + t * 0.22})`;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        ctx.restore();

        // Connected floating neural nodes (squared distance avoids Math.hypot overhead)
        for (const node of matrixNodes) {
          node.x += node.vx * dt * mult;
          node.y += node.vy * dt * mult;
          if (node.x < 0 || node.x > 1) node.vx *= -1;
          if (node.y < 0.04 || node.y > 0.72) node.vy *= -1;
        }
        const maxDistSq = 185 * 185;
        ctx.lineWidth = 1;
        for (let i = 0; i < matrixNodes.length; i++) {
          const a = matrixNodes[i];
          const ax = a.x * width + px * 0.5;
          const ay = a.y * height + py * 0.5;
          for (let j = i + 1; j < matrixNodes.length; j++) {
            const b = matrixNodes[j];
            const bx = b.x * width + px * 0.5;
            const by = b.y * height + py * 0.5;
            const dx = ax - bx;
            const dy = ay - by;
            const dSq = dx * dx + dy * dy;
            if (dSq < maxDistSq) {
              const alpha = (1 - dSq / maxDistSq) * 0.28;
              ctx.strokeStyle =
                i % 3 === 0
                  ? `rgba(57, 255, 107, ${alpha})`
                  : `rgba(0, 229, 255, ${alpha})`;
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();
            }
          }
          ctx.fillStyle = i % 3 === 0 ? 'rgba(57, 255, 107, 0.8)' : 'rgba(0, 229, 255, 0.85)';
          ctx.beginPath();
          ctx.arc(ax, ay, a.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (sceneId === 'quantum-aurora') {
        const bgGrad = ctx.createLinearGradient(0, 0, width, height);
        bgGrad.addColorStop(0, '#020817');
        bgGrad.addColorStop(0.5, '#071b3b');
        bgGrad.addColorStop(1, '#031224');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        const waves = [
          { base: 0.34, amp: 52, freq: 0.0022, speed: 0.45, color: '0, 229, 255', alpha: 0.2 },
          { base: 0.48, amp: 66, freq: 0.0017, speed: -0.34, color: '57, 255, 107', alpha: 0.14 },
          { base: 0.62, amp: 48, freq: 0.0026, speed: 0.28, color: '56, 189, 248', alpha: 0.18 },
        ];
        for (const w of waves) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, height);
          for (let x = 0; x <= width; x += 24) {
            const y =
              height * w.base +
              py * 0.6 +
              Math.sin(x * w.freq + elapsed * w.speed) * w.amp +
              Math.cos(x * w.freq * 0.55 - elapsed * w.speed * 0.7) * (w.amp * 0.42);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(width, height);
          ctx.closePath();
          const wg = ctx.createLinearGradient(0, height * w.base - w.amp, 0, height);
          wg.addColorStop(0, `rgba(${w.color}, ${w.alpha})`);
          wg.addColorStop(0.5, `rgba(${w.color}, ${w.alpha * 0.28})`);
          wg.addColorStop(1, 'rgba(2, 8, 23, 0)');
          ctx.fillStyle = wg;
          ctx.fill();

          ctx.strokeStyle = `rgba(${w.color}, ${w.alpha * 1.9})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let x = 0; x <= width; x += 24) {
            const y =
              height * w.base +
              py * 0.6 +
              Math.sin(x * w.freq + elapsed * w.speed) * w.amp +
              Math.cos(x * w.freq * 0.55 - elapsed * w.speed * 0.7) * (w.amp * 0.42);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // biometric-vault scene
        const bgGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          30,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72
        );
        bgGrad.addColorStop(0, '#092246');
        bgGrad.addColorStop(0.55, '#04122a');
        bgGrad.addColorStop(1, '#020712');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        const cx = width * 0.5 + px * 0.5;
        const cy = height * 0.48 + py * 0.5;
        const maxR = Math.min(width, height) * 0.44;

        ctx.save();
        ctx.translate(cx, cy);
        for (let rIdx = 1; rIdx <= 5; rIdx++) {
          const r = (maxR / 5) * rIdx;
          const rot = elapsed * (rIdx % 2 === 0 ? 0.14 : -0.11);
          ctx.save();
          ctx.rotate(rot);
          ctx.strokeStyle =
            rIdx === 3
              ? 'rgba(57, 255, 107, 0.25)'
              : `rgba(0, 229, 255, ${0.1 + (5 - rIdx) * 0.04})`;
          ctx.lineWidth = rIdx % 2 === 0 ? 1.5 : 1;
          ctx.setLineDash([rIdx * 12, 16]);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const sweepAngle = elapsed * 0.7;
        const wedge = ctx.createConicGradient(sweepAngle, 0, 0);
        wedge.addColorStop(0, 'rgba(0, 229, 255, 0.22)');
        wedge.addColorStop(0.14, 'rgba(0, 229, 255, 0)');
        wedge.addColorStop(1, 'rgba(0, 229, 255, 0)');
        ctx.fillStyle = wedge;
        ctx.beginPath();
        ctx.arc(0, 0, maxR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawFingerprintArcs(
          ctx,
          cx,
          cy,
          maxR * 0.52,
          elapsed,
          cy + Math.sin(elapsed * 1.4) * maxR * 0.45,
          subtleMode ? 0.35 : 0.85
        );
      }

      // Drifting ambient light particles (subtle white dust on slate-glass scene)
      ctx.save();
      for (const pt of particles) {
        pt.x = (pt.x + pt.vx * dt * mult + 1) % 1;
        pt.y = (pt.y + pt.vy * dt * mult + 1) % 1;
        const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.1 + pt.phase);
        const alpha =
          sceneId === 'cyber-biometric'
            ? pt.alpha * twinkle * 0.28
            : pt.alpha * twinkle * (subtleMode ? 0.4 : 1);
        const x = pt.x * width + px * (0.2 + pt.radius * 0.14);
        const y = pt.y * height + py * (0.2 + pt.radius * 0.14);
        ctx.fillStyle =
          sceneId === 'cyber-biometric'
            ? `rgba(255, 255, 255, ${alpha})`
            : `rgba(${pt.color}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [subtleMode]);

  return (
    <div
      className={`fixed inset-0 -z-10 overflow-hidden ${
        preferences.sceneId === 'cyber-biometric'
          ? 'bg-[#4f6370]'
          : 'bg-[#020a1c]'
      }`}
      aria-hidden="true"
      data-testid="live-background"
      data-scene={preferences.sceneId}
      data-paused={preferences.paused ? 'true' : 'false'}
    >
      {/* Subtle global depth vignette */}
      <div
        className={`pointer-events-none fixed inset-0 transition-opacity duration-500 ${
          subtleMode
            ? 'bg-[#030b1d]/82'
            : preferences.sceneId === 'cyber-biometric'
              ? 'bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(28,42,52,0.34)_100%)]'
              : 'bg-transparent'
        }`}
      />

      {/* 60fps procedural live animation canvas */}
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 h-full w-full" />
    </div>
  );
}
