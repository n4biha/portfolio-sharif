"use client";

import { useEffect, useRef } from "react";

/*
  The black behind everything is a night sky: small stars that twinkle and
  drift, the odd shooting star, and three constellations — a brain, a bar chart
  and the Campanile — whose lines draw themselves when the cursor comes near.
  Each one plays once by itself after the entrance so people know they're there;
  on touch screens (no cursor) they keep taking turns.

  One <canvas>, fixed behind the page, never interactive itself.
*/

type Pt = [number, number];
type Shape = { label: string; points: Pt[]; paths: number[][] };

// Points are in a -1…1 box; `paths` are polylines of point indices, drawn in order.
const SHAPES: Shape[] = [
  {
    label: "cognitive science",
    points: [
      [-0.95, 0.05], [-0.78, -0.5], [-0.3, -0.85], [0.25, -0.85], [0.72, -0.55], [0.98, 0],
      [0.78, 0.45], [0.3, 0.6], [0.2, 1], [-0.02, 0.62], [-0.58, 0.55], [-0.2, -0.25], [0.35, -0.05],
    ],
    paths: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0], [2, 11, 12, 5]],
  },
  {
    label: "data science",
    points: [
      [-0.9, 0.8], [-0.9, 0.25], [-0.42, 0.25], [-0.42, 0.8], [-0.24, 0.8], [-0.24, -0.2],
      [0.24, -0.2], [0.24, 0.8], [0.42, 0.8], [0.42, -0.8], [0.9, -0.8], [0.9, 0.8],
    ],
    paths: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
  },
  {
    label: "berkeley",
    points: [
      [-0.22, 1], [-0.22, -0.3], [-0.32, -0.3], [-0.32, -0.6], [0, -1.05],
      [0.32, -0.6], [0.32, -0.3], [0.22, -0.3], [0.22, 1], [0, -0.45],
    ],
    paths: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 0], [3, 5]],
  },
];

const CREAM = "243, 233, 216";
const INTRO_AT = 4.6; // seconds after load — once the name and portrait have drawn
const DRAW_SECONDS = 1.5;
const FADE_SECONDS = 1.8;

// Where the three constellations sit. Wide screens: one left of the portrait,
// two right. Narrow screens: two above, one below.
function place(w: number, h: number) {
  const wide = w >= 1000;
  const size = Math.min(w, h) * (wide ? 0.075 : 0.07);
  const at: Pt[] = wide
    ? [[0.15 * w, 0.5 * h], [0.85 * w, 0.3 * h], [0.83 * w, 0.78 * h]]
    : [[0.2 * w, 0.12 * h], [0.8 * w, 0.13 * h], [0.5 * w, 0.875 * h]];
  return { size, at };
}

export default function NightSky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const noCursor = window.matchMedia("(hover: none)").matches;
    const hand = getComputedStyle(document.documentElement).getPropertyValue("--font-caveat") || "cursive";

    let w = 0;
    let h = 0;
    let stars: { x: number; y: number; r: number; depth: number; phase: number; speed: number }[] = [];
    const lit = SHAPES.map(() => ({ drawn: 0, alpha: 0 }));
    const pointer = { x: -9999, y: -9999, seen: false };
    let shooting: { x: number; y: number; age: number } | null = null;
    let nextShooting = 7 + Math.random() * 5;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(60, Math.min(220, Math.round((w * h) / 9000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.35 + Math.random() * 1.05,
        depth: 0.25 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 1.3,
      }));
      if (still) frame(0, 0);
    };

    // one constellation: its stars always, its lines + label as far as `drawn` goes
    const drawShape = (i: number, t: number, cx: number, cy: number, size: number) => {
      const shape = SHAPES[i];
      const { drawn, alpha } = lit[i];
      const pts = shape.points.map(([x, y]) => [cx + x * size, cy + y * size] as Pt);

      if (alpha > 0.01 && drawn > 0) {
        const segs: [Pt, Pt, number][] = [];
        let total = 0;
        for (const path of shape.paths) {
          for (let k = 1; k < path.length; k++) {
            const a = pts[path[k - 1]];
            const b = pts[path[k]];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            segs.push([a, b, len]);
            total += len;
          }
        }
        // ease-in-out so the line starts and lands softly
        const eased = drawn < 0.5 ? 2 * drawn * drawn : 1 - Math.pow(-2 * drawn + 2, 2) / 2;
        let left = eased * total;
        ctx.strokeStyle = `rgba(${CREAM}, ${0.5 * alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const [a, b, len] of segs) {
          if (left <= 0) break;
          const f = Math.min(1, left / len);
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
          left -= len;
        }
        ctx.stroke();

        const labelAlpha = Math.max(0, (drawn - 0.65) / 0.35) * alpha;
        if (labelAlpha > 0.01) {
          ctx.font = `${Math.max(15, Math.min(22, size * 0.36))}px ${hand}`;
          ctx.textAlign = "center";
          ctx.fillStyle = `rgba(${CREAM}, ${0.85 * labelAlpha})`;
          ctx.fillText(shape.label, cx, cy + size * 1.05 + 24);
        }
      }

      pts.forEach(([x, y], k) => {
        const twinkle = 0.75 + 0.25 * Math.sin(t * 1.3 + k * 1.7 + i);
        const glow = Math.min(1, alpha * drawn * 1.5);
        ctx.fillStyle = `rgba(${CREAM}, ${(0.5 + 0.5 * glow) * twinkle})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.3 + 0.6 * glow, 0, Math.PI * 2);
        ctx.fill();
        if (glow > 0.05) {
          ctx.fillStyle = `rgba(${CREAM}, ${0.12 * glow})`;
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    };

    function frame(t: number, dt: number) {
      ctx!.clearRect(0, 0, w, h);

      // background stars: drift slowly, lean a little away from the cursor
      const px = pointer.seen ? (pointer.x - w / 2) * -0.014 : 0;
      const py = pointer.seen ? (pointer.y - h / 2) * -0.014 : 0;
      for (const s of stars) {
        s.x -= s.depth * 3.5 * dt;
        if (s.x < -2) s.x = w + 2;
        const a = still ? 0.6 : 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx!.fillStyle = `rgba(${CREAM}, ${a * s.depth})`;
        ctx!.beginPath();
        ctx!.arc(s.x + px * s.depth, s.y + py * s.depth, s.r, 0, Math.PI * 2);
        ctx!.fill();
      }

      // the occasional shooting star
      if (!still) {
        if (!shooting && t > nextShooting) {
          shooting = { x: w * (0.15 + Math.random() * 0.7), y: h * Math.random() * 0.35, age: 0 };
        }
        if (shooting) {
          shooting.age += dt;
          const k = shooting.age / 0.8;
          if (k >= 1) {
            shooting = null;
            nextShooting = t + 8 + Math.random() * 8;
          } else {
            const hx = shooting.x + k * 220;
            const hy = shooting.y + k * 90;
            const fade = Math.sin(k * Math.PI);
            const trail = ctx!.createLinearGradient(hx - 80, hy - 33, hx, hy);
            trail.addColorStop(0, `rgba(${CREAM}, 0)`);
            trail.addColorStop(1, `rgba(${CREAM}, ${0.8 * fade})`);
            ctx!.strokeStyle = trail;
            ctx!.lineWidth = 1.2;
            ctx!.beginPath();
            ctx!.moveTo(hx - 80, hy - 33);
            ctx!.lineTo(hx, hy);
            ctx!.stroke();
          }
        }
      }

      // constellations
      const { size, at } = place(w, h);
      SHAPES.forEach((_, i) => {
        const [cx, cy] = at[i];
        let on = still;
        if (!still) {
          const near = Math.hypot(pointer.x - cx, pointer.y - cy) < size * 3.2;
          const sinceIntro = t - INTRO_AT;
          // intro: each plays once, one after another. Without a cursor, keep cycling.
          const span = SHAPES.length * 2.6;
          const turn = noCursor && sinceIntro > span ? ((sinceIntro % span) + span) % span : sinceIntro;
          const itsTurn = sinceIntro > 0 && turn > i * 1.3 && turn < i * 1.3 + 3.6;
          on = near || itsTurn;
        }
        const state = lit[i];
        if (still) {
          state.drawn = 1;
          state.alpha = 0.7;
        } else if (on) {
          state.alpha = Math.min(1, state.alpha + dt * 5);
          state.drawn = Math.min(1, state.drawn + dt / DRAW_SECONDS);
        } else {
          state.alpha = Math.max(0, state.alpha - dt / FADE_SECONDS);
          if (state.alpha === 0) state.drawn = 0;
        }
        drawShape(i, t, cx, cy, size);
      });
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.seen = true;
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
      pointer.seen = false;
    };

    resize();
    window.addEventListener("resize", resize);

    if (still) {
      return () => window.removeEventListener("resize", resize);
    }

    window.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);

    let raf = 0;
    let last = performance.now();
    const start = last;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      frame((now - start) / 1000, dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="night-sky pointer-events-none fixed inset-0 h-full w-full" />;
}
