"use client";

/*
  The line of small type under the portrait, and the second hidden extra.

  Click the "@" and it rolls to the far left and back. Each letter it knocks on
  the way out hops and takes its colour of the rainbow; on the way back they
  hop again and settle to their own colour. Once the @ is home, "UC Berkeley"
  flips over into a gold "Go Bears :)" for a few seconds, then flips back.

  The type is monospaced and both endings are the same length, so nothing on
  the line moves when the words change. With reduced motion the words simply
  change to gold and back.
*/

import { memo, useEffect, useRef, useState } from "react";

const LEFT = "Product · Data · AI/ML";
const BEFORE = "Studying ";
const SCHOOL = " UC Berkeley";
const CHEER = " Go Bears :)";

const ROLL_MS = 1500; // one way
const TURN_MS = 120; // the pause at the far left
const FULL_TURNS = 5; // one way
const ROLL_SCALE = 1.5;
const HOP_MS = 440;
const FLIP_MS = 420;
const FLIP_EVERY_MS = 55;
const HOLD_MS = 3400;

// 0 is the far left of the line, 1 is its right end
const rainbow = (at: number) => `hsl(${Math.round(at * 300)} 100% 66%)`;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

function Letters({ text }: { text: string }) {
  return (
    <span aria-hidden="true">
      {Array.from(text, (char, i) => (
        <span key={i} className="nb-char">
          {char}
        </span>
      ))}
    </span>
  );
}

function CaptionStrip() {
  const line = useRef<HTMLSpanElement>(null);
  const school = useRef<HTMLSpanElement>(null);
  const at = useRef<HTMLButtonElement>(null);
  const stop = useRef<(() => void) | null>(null);
  const [cheering, setCheering] = useState(false);

  useEffect(() => () => stop.current?.(), []);

  const roll = () => {
    const ball = at.current;
    if (stop.current || !ball || !line.current || !school.current) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ending = Array.from(school.current.querySelectorAll<HTMLElement>(".nb-char"));
    const timers: number[] = [];
    let frame = 0;
    const later = (run: () => void, ms: number) => timers.push(window.setTimeout(run, ms));

    // Only the letters on the @'s own row, left of it (the line can wrap).
    const home = ball.offsetLeft;
    const passed = Array.from(line.current.querySelectorAll<HTMLElement>(".nb-char"))
      .filter((el) => el.offsetLeft < home && Math.abs(el.offsetTop - ball.offsetTop) < 6)
      .map((el) => ({ el, x: el.offsetLeft, lit: false }));
    const far = home - Math.min(home, ...passed.map((l) => l.x));

    const write = (text: string) =>
      ending.forEach((el, i) => {
        el.textContent = text[i];
        el.style.color = text === CHEER ? "var(--nb-gold)" : "";
      });

    const reset = () => {
      cancelAnimationFrame(frame);
      timers.forEach((id) => window.clearTimeout(id));
      passed.forEach(({ el }) => (el.style.color = ""));
      write(SCHOOL);
      ball.style.transform = "";
      ball.style.color = "";
      delete ball.dataset.rolling;
      stop.current = null;
    };
    stop.current = reset;

    const flip = (text: string, colorful: boolean) =>
      ending.forEach((el, i) => {
        const mid = colorful ? rainbow(i / ending.length) : "var(--nb-gold)";
        later(() => {
          el.animate(
            [
              { transform: "none" },
              { transform: "rotateX(90deg)", color: mid, offset: 0.4 },
              { transform: "translateY(-5px)", color: mid, offset: 0.75 },
              { transform: "none" },
            ],
            { duration: FLIP_MS, easing: "ease-out" },
          );
          later(() => {
            el.textContent = text[i];
            el.style.color = text === CHEER ? "var(--nb-gold)" : "";
          }, FLIP_MS * 0.4);
        }, i * FLIP_EVERY_MS);
      });

    const flipTime = ending.length * FLIP_EVERY_MS + FLIP_MS;

    const cheer = () => {
      setCheering(true);
      ball.style.transform = "";
      ball.style.color = "var(--nb-gold)";
      delete ball.dataset.rolling;
      if (still) write(CHEER);
      else flip(CHEER, true);

      later(() => {
        setCheering(false);
        ball.style.color = "";
        if (!still) flip(SCHOOL, false);
        later(reset, still ? 0 : flipTime);
      }, HOLD_MS + (still ? 0 : flipTime));
    };

    if (still || far <= 0) {
      cheer();
      return;
    }

    const hop = (el: HTMLElement, tilt: number) =>
      el.animate(
        [
          { transform: "none" },
          { transform: `translateY(-0.95em) rotate(${tilt}deg)`, offset: 0.35 },
          { transform: "none" },
        ],
        { duration: HOP_MS, easing: "ease-out" },
      );

    ball.dataset.rolling = "";
    let start = 0;

    const step = (now: number) => {
      start ||= now;
      const time = now - start;
      const back = time > ROLL_MS + TURN_MS;
      const t = Math.min(1, Math.max(0, back ? (time - ROLL_MS - TURN_MS) / ROLL_MS : time / ROLL_MS));
      const gone = back ? 1 - ease(t) : ease(t);
      const x = home - far * gone;

      passed.forEach((letter) => {
        // lit once the @ has reached it, and put out once the @ has come back
        const reached = back ? letter.x > x : letter.x >= x;
        if (reached === letter.lit) return;
        letter.lit = reached;
        letter.el.style.color = reached ? rainbow((letter.x - home + far) / far) : "";
        hop(letter.el, back ? 14 : -14);
      });

      if (back && t === 1) {
        cheer();
        return;
      }
      // the @ grows as it sets off and shrinks as it gets home
      const scale = 1 + (ROLL_SCALE - 1) * Math.min(1, gone * 8);
      ball.style.transform = `translateX(${x - home}px) rotate(${-360 * FULL_TURNS * gone}deg) scale(${scale})`;
      ball.style.color = rainbow(1 - gone);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  return (
    <span ref={line} className="nb-strip">
      <span>
        <span className="sr-only">{LEFT}</span>
        <Letters text={LEFT} />
      </span>
      <span>
        <span className="sr-only">Studying at UC Berkeley</span>
        <Letters text={BEFORE} />
        <button ref={at} type="button" className="nb-at" aria-label="Roll the at sign" onClick={roll}>
          @
        </button>
        <span ref={school}>
          <Letters text={SCHOOL} />
        </span>
        <span className="sr-only" role="status">
          {cheering ? "Go Bears!" : ""}
        </span>
      </span>
    </span>
  );
}

export default memo(CaptionStrip);
