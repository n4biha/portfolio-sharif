"use client";

import { useEffect, useRef } from "react";

/*
  Chalk dust on the black paper: faint specks that twinkle and drift very
  slowly behind everything. One fixed <canvas>, never interactive. With reduced
  motion it draws once and stays still.
*/
const CREAM = "243, 233, 216";

export default function NightSky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let specks: { x: number; y: number; r: number; depth: number; phase: number; speed: number }[] = [];

    const draw = (t: number, dt: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const s of specks) {
        s.x -= s.depth * 3 * dt;
        if (s.x < -2) s.x = w + 2;
        const a = still ? 0.45 : 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.fillStyle = `rgba(${CREAM}, ${a * s.depth})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(40, Math.min(140, Math.round((w * h) / 14000)));
      specks = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.35 + Math.random() * 0.9,
        depth: 0.25 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 1.2,
      }));
      if (still) draw(0, 0);
    };

    resize();
    window.addEventListener("resize", resize);
    if (still) return () => window.removeEventListener("resize", resize);

    let raf = 0;
    let last = performance.now();
    const start = last;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      draw((now - start) / 1000, dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="night-sky pointer-events-none fixed inset-0 h-full w-full" />;
}
