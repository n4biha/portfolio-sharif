"use client";

/*
  The slow colourful cursor for the home page.

  A thin hollow ring follows the pointer with a clear lag. As it moves it
  leaves a few faint hollow outlines behind, which grow a little and fade
  through violet, cyan, mint, amber and pink. Over one of the three links the
  ring drifts partway toward the link's middle and grows.

  This is a port of the demo Nabiha approved (the "slow colour cursor" demo
  attached to the Portfolio Redesign Handoff page in her notes), and the
  numbers below are the demo's. It is decoration only: the normal pointer stays,
  the canvas never takes clicks, and nothing is drawn for touch, for people who
  ask for reduced motion, or while the About Me scrapbook is open. The drawing
  loop stops by itself once the ring has caught up and the outlines have faded.
*/

import { useEffect, useRef } from "react";

type Rgb = readonly [number, number, number];
type Point = { x: number; y: number };
type Ring = Point & { r: number };
type Echo = Ring & { time: number; color: number };

const COLORS: readonly Rgb[] = [
  [145, 101, 255], // violet
  [63, 186, 255], // cyan
  [50, 219, 176], // mint
  [250, 173, 80], // amber
  [255, 110, 182], // pink
];

// How slowly the ring catches up with the pointer, and how slowly it resizes.
const FOLLOW_MS = 225;
const SIZE_MS = 180;
// The ring's radius at rest and over a link, and its line width.
const REST_RADIUS = 11;
const LINK_RADIUS = 22;
const RING_STROKE = 1.45;
// A new outline is left only after the ring has moved this far and this much
// time has passed. Each one lasts ECHO_LIFE_MS, and at most MAX_ECHOES show.
const ECHO_EVERY_PX = 14;
const ECHO_EVERY_MS = 100;
const ECHO_LIFE_MS = 930;
const MAX_ECHOES = 7;
// How long the ring takes to fade when the pointer leaves.
const FADE_MS = 500;
// How far over a link the ring is pulled toward the link's middle.
const PULL_X = 0.28;
const PULL_Y = 0.48;

// A colour somewhere along the five, blending from one to the next.
function colorAt(n: number, alpha: number) {
  const p = ((n % COLORS.length) + COLORS.length) % COLORS.length;
  const k = Math.floor(p);
  const from = COLORS[k];
  const to = COLORS[(k + 1) % COLORS.length];
  const rgb = from.map((v, i) => Math.round(v + (to[i] - v) * (p - k)));
  return `rgba(${rgb.join(",")},${alpha})`;
}

export default function SlowColorCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    let cursor: Point | null = null; // where the real pointer is
    let ring: Ring | null = null; // where the ring has got to
    let echoes: Echo[] = [];
    let lastEchoAt = 0;
    let lastEchoPoint: Point | null = null;
    let serial = 0; // counts outlines, and so walks through the colours
    let fadingSince = 0; // 0 = not fading
    let settled = true; // the ring has reached where it is heading
    let previous = 0;
    let frame = 0;

    const circle = (x: number, y: number, r: number, color: string, line: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = line;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, r), 0, Math.PI * 2);
      ctx.stroke();
    };

    const paint = (now: number) => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const echo of echoes) {
        const life = Math.max(0, 1 - (now - echo.time) / ECHO_LIFE_MS);
        if (life) circle(echo.x, echo.y, echo.r + (1 - life) * 4, colorAt(echo.color, 0.38 * life ** 1.35), 1);
      }
      if (ring) {
        const opacity = fadingSince ? Math.max(0, 1 - (now - fadingSince) / FADE_MS) : 1;
        circle(ring.x, ring.y, ring.r, colorAt(serial * 0.3, opacity * 0.9), RING_STROKE);
      }
    };

    const step = (now: number) => {
      const elapsed = previous ? Math.min(40, now - previous) : 16;
      previous = now;

      if (cursor) {
        if (!ring) ring = { ...cursor, r: REST_RADIUS };
        let { x, y } = cursor;
        let radius = REST_RADIUS;

        // over a link: drift toward its middle and grow
        for (const link of document.querySelectorAll<HTMLElement>(".nb-link")) {
          const box = link.getBoundingClientRect();
          if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) {
            x = x * (1 - PULL_X) + ((box.left + box.right) / 2) * PULL_X;
            y = y * (1 - PULL_Y) + ((box.top + box.bottom) / 2) * PULL_Y;
            radius = LINK_RADIUS;
            break;
          }
        }

        const ease = 1 - Math.exp(-elapsed / FOLLOW_MS);
        ring.x += (x - ring.x) * ease;
        ring.y += (y - ring.y) * ease;
        ring.r += (radius - ring.r) * (1 - Math.exp(-elapsed / SIZE_MS));
        settled = Math.hypot(x - ring.x, y - ring.y) < 0.4 && Math.abs(radius - ring.r) < 0.3;

        const moved = lastEchoPoint ? Math.hypot(ring.x - lastEchoPoint.x, ring.y - lastEchoPoint.y) : Infinity;
        if (moved >= ECHO_EVERY_PX && now - lastEchoAt >= ECHO_EVERY_MS) {
          echoes.push({ ...ring, time: now, color: serial++ * 0.72 });
          lastEchoPoint = { x: ring.x, y: ring.y };
          lastEchoAt = now;
        }
      }

      echoes = echoes.filter((echo) => now - echo.time < ECHO_LIFE_MS).slice(-MAX_ECHOES);
      if (fadingSince && now - fadingSince > FADE_MS) ring = null;
      paint(now);

      // Keep going only while something is still moving or fading.
      if (echoes.length || (ring && fadingSince) || (cursor && !settled)) {
        frame = requestAnimationFrame(step);
      } else {
        previous = 0;
        frame = 0;
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };

    // Let the ring fade away where it is.
    const letGo = () => {
      if (!ring || fadingSince) {
        cursor = null;
        return;
      }
      cursor = null;
      fadingSince = performance.now();
      schedule();
    };

    const scrapbookOpen = () => document.querySelector("dialog[open]") !== null;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || reduced.matches) return;
      if (scrapbookOpen()) {
        letGo();
        return;
      }
      fadingSince = 0;
      cursor = { x: event.clientX, y: event.clientY };
      settled = false;
      schedule();
    };

    // A click may have opened the scrapbook: look once the click has landed.
    const onClick = () => {
      requestAnimationFrame(() => {
        if (scrapbookOpen()) letGo();
      });
    };

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * scale);
      canvas.height = Math.round(window.innerHeight * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      paint(performance.now());
    };

    const leavePage = document.documentElement;
    resize();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("click", onClick);
    window.addEventListener("resize", resize);
    window.addEventListener("blur", letGo);
    leavePage.addEventListener("pointerleave", letGo);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
      window.removeEventListener("resize", resize);
      window.removeEventListener("blur", letGo);
      leavePage.removeEventListener("pointerleave", letGo);
    };
  }, []);

  return <canvas ref={canvasRef} className="nb-cursor" aria-hidden="true" />;
}
