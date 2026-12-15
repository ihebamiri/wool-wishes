import { useEffect, useState } from 'react';
import { Paw } from '../art/Critters';

/**
 * Little cats wander across the page: each "trail" is a line of paw prints
 * that appear one step at a time, then fade away. Purely decorative.
 */
interface Step {
  x: number;
  y: number;
  rot: number;
  delay: number;
}
interface Trail {
  id: number;
  color: string;
  size: number;
  steps: Step[];
}

const STEP_MS = 300;
const FADE_MS = 3400;
const COLORS = ['#b5d6a3', '#a3cd8f', '#f3b8c4', '#b5d6a3', '#e5d38b'];

function makeTrail(id: number): Trail {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const size = w < 640 ? 16 : 22;
  const stride = size * 2;

  // start somewhere on an edge, head roughly towards the opposite side
  const side = Math.floor(Math.random() * 4);
  let x: number, y: number, angle: number;
  if (side === 0) {
    x = -20; y = Math.random() * h; angle = (Math.random() - 0.5) * 0.9;
  } else if (side === 1) {
    x = w + 20; y = Math.random() * h; angle = Math.PI + (Math.random() - 0.5) * 0.9;
  } else if (side === 2) {
    x = Math.random() * w; y = -20; angle = Math.PI / 2 + (Math.random() - 0.5) * 0.9;
  } else {
    x = Math.random() * w; y = h + 20; angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
  }

  const steps: Step[] = [];
  const max = Math.ceil(Math.hypot(w, h) / stride) + 2;
  for (let i = 0; i < max; i++) {
    // a cat never walks perfectly straight
    angle += (Math.random() - 0.5) * 0.22;
    x += Math.cos(angle) * stride;
    y += Math.sin(angle) * stride;
    const foot = i % 2 === 0 ? 1 : -1;
    const ox = Math.cos(angle + Math.PI / 2) * size * 0.45 * foot;
    const oy = Math.sin(angle + Math.PI / 2) * size * 0.45 * foot;
    if (x < -60 || x > w + 60 || y < -60 || y > h + 60) {
      if (i > 3) break;
      continue;
    }
    steps.push({ x: x + ox, y: y + oy, rot: (angle * 180) / Math.PI + 90, delay: i * STEP_MS });
  }
  return { id, color: COLORS[id % COLORS.length], size, steps };
}

export function PawTrails() {
  const [trails, setTrails] = useState<Trail[]>([]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    const timers: number[] = [];

    const spawn = () => {
      if (document.hidden) return;
      const t = makeTrail(id++);
      setTrails((prev) => [...prev.slice(-2), t]);
      const life = (t.steps.at(-1)?.delay ?? 0) + FADE_MS + 200;
      timers.push(window.setTimeout(() => setTrails((prev) => prev.filter((x) => x.id !== t.id)), life));
    };

    timers.push(window.setTimeout(spawn, 400));
    const interval = window.setInterval(spawn, 5200);
    return () => {
      window.clearInterval(interval);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <div className="paw-trails" aria-hidden="true">
      {trails.map((t) =>
        t.steps.map((s, i) => (
          <Paw
            key={`${t.id}-${i}`}
            className="paw-step"
            style={{
              left: s.x,
              top: s.y,
              width: t.size,
              height: t.size,
              color: t.color,
              transform: `translate(-50%, -50%) rotate(${s.rot}deg)`,
              animationDelay: `${s.delay}ms`,
            }}
          />
        )),
      )}
    </div>
  );
}
