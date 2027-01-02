"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import gsap from "gsap";
import ExperienceBar from "@/components/experience/ExperienceBar";
import { HACKATHON, PROJECTS, PROJECT_GROUPS } from "@/lib/projectCases";
import ProjectArt, { COVER_SIZES, isMatte } from "./ProjectArt";
import ProjectCase from "./ProjectCase";
import type { ProjectCaseHandle } from "./ProjectCase";
import ProjectsGrid from "./ProjectsGrid";
import type { ProjectsGridHandle } from "./ProjectsGrid";

/*
  The Projects page: a reel of covers on black, and the case study that opens
  out of a cover.

  THE REEL. One number drives it: `playhead.pos`, from 0 (the first project) to
  the last. `paint` reads it and places every cover, so the wheel, a swipe, the
  arrows, the keyboard and a click all just move that number:

   - the cover in the middle faces the screen and has it to itself; its
     neighbours stand out at the edges of the screen, small, turned away and
     deep in shadow, only a hint of what comes next, and the rest wait off screen;
   - every project's name is set very large behind the covers, its foot tucked
     behind the top of the middle one. A name slides in with its cover at half
     the cover's pace and fades as it leaves, and the sentence under the cover
     fades while the reel is between two covers.

  The page is one screen tall, so scrolling up and down has nowhere else to go:
  it moves the covers sideways, one cover per push of the wheel. On the way the
  whole row sinks back and comes forward again, like a camera easing out and in.

  The middle cover is a thick card: it leans toward the mouse, a highlight
  follows the mouse across its face, and its picture lifts off it a little.
  Over it the mouse itself becomes a small round "Open", so that it is plain
  the cover can be pressed.

  OPENING. Pressing the middle cover opens its case study (ProjectCase.tsx).
  The cover grows from exactly where it sits in the reel until it fits the
  screen. The address gets the project's name (/projects#accesslens), so the
  browser's Back button, "Projects" in the case study and Escape all come back
  to the same cover, and the address can be shared.

  THE GRID. The small capsule in the middle of the top bar swaps the reel for
  every cover at once, in its two groups (ProjectsGrid.tsx). The grid
  lies over the reel on the same screen; the reel stays where it was beneath
  it. A case study opens from a cover in the grid just as it does from the
  reel, and closes back to the view it was opened from.

  With reduced motion nothing slides or grows: covers and case studies swap at
  once.
*/

const LAST = PROJECTS.length - 1;
// width over height of every cover, in the reel and open
const RATIO = 1.709;
// How much of the height between the bar and the row of controls the name, the
// middle cover and its sentence take together. The rest is air above and below
// them. On a very short window the cover keeps a height it can be read at.
const STAGE_FILL = 0.86;
const COVER_MIN_TALL = 220;
// THE NAME BEHIND THE COVERS, as shares of the middle cover's width. It is set
// NAME_SIZE tall, or as large as fits NAME_WIDE across (and the screen) when it
// is a long one. Room for NAME_SHOWS of its height is kept above the cover
// (it stands a little higher than that: see .pj-name in projects.css); the
// rest is tucked behind it. A name travels NAME_PACE as far as its cover and is
// gone NAME_GONE of the way to the next.
const NAME_SIZE = 0.215;
const NAME_WIDE = 1.2;
const NAME_SHOWS = 0.76;
const NAME_PACE = 0.5;
const NAME_GONE = 0.46;
// the sentence under the cover: its size as a share of the cover's width, its
// line height, and the width it needs to be one line (it may be wider than a
// small cover; under LINE_WIDE it is given two lines)
const LINE_SIZE = 0.022;
const LINE_HEIGHT = 1.28;
const LINE_WIDE = 640;

// THE PACE OF THE REEL. The covers do not jump to where they are sent: they
// are pulled there by a spring with no bounce, so they pick up speed and lose
// it gently however the reel is moved. SPRING is how stiff it is (higher is
// quicker); at 6.5 a cover takes about a second to come to rest.
const SPRING = 6.5;
// THE WHEEL. One push of the wheel or the trackpad sends the reel to the next
// cover, in one glide, exactly as an arrow key does: the covers never trail
// after the fingers and then finish the move on their own, which reads as a
// stutter. A push counts once it has travelled WHEEL_START pixels, so a hand
// resting on the trackpad moves nothing. One push (with the
// glide a trackpad adds after it) carries the reel one cover at most. A fresh
// push can take the next cover once the last is GESTURE_HOLD ms old.
const WHEEL_START = 6;
// Fingers on a trackpad never move evenly, so one uneven push must not count as
// two. After a push has moved the reel, the next one is taken only when the
// wheel has been still for WHEEL_QUIET ms, or has turned round, or, once
// GESTURE_HOLD ms have passed, is plainly being pushed again: over its last
// WHEEL_RUN movements it is WHEEL_RISE times as fast as over the WHEEL_RUN
// before them (a glide only ever slows), or it is a mouse wheel's even clicks.
const WHEEL_RUN = 4;
const WHEEL_RISE = 1.7;
const WHEEL_QUIET = 140;
const GESTURE_HOLD = 380;
// a held arrow key moves one cover per this many ms
const KEY_REPEAT = 300;

// THE DEPTH OF THE REEL, as shares of the middle cover's width. A neighbour
// sits SIDE_DEPTH further back, about two thirds of the middle cover's size,
// turned SIDE_TURN degrees; each cover beyond it is STACK_SHIFT further to the
// side and STACK_DEPTH further back again.
const SIDE_DEPTH = 0.85;
const SIDE_TURN = 26;
const STACK_SHIFT = 0.7;
const STACK_DEPTH = 0.16;
// How dark a neighbour is (0 is lit, 1 is black), and how much darker each
// cover beyond it: that one is black before it is ever on a very wide screen.
const SIDE_SHADE = 0.72;
const STACK_SHADE = 0.5;
// HOW FAR OUT A NEIGHBOUR STANDS is set by the screen, not the cover: it is at
// the screen's edge, with SIDE_PEEK of the stage's width of it showing. It is
// never nearer the middle cover than SIDE_CLEAR of that cover's width, and on
// a phone, where there is no room for both, at least SIDE_PEEK_MIN pixels of
// it stay on the stage. STAGE_DEEP is how far the eye stands from the covers,
// in cover widths: the perspective of .pj-stage in projects.css, and to be
// kept the same.
const SIDE_PEEK = 0.11;
const SIDE_CLEAR = 0.25;
const SIDE_PEEK_MIN = 12;
const STAGE_DEEP = 2.1;
// PULL BACK, PUSH IN. Between two covers the whole row sinks this far back
// (a share of the middle cover's width) and comes forward again as the next
// cover arrives, like a camera easing out and in. Over several covers at once
// it stays back until the last one. PULL_EASE is how quickly it follows.
const PULL_BACK = 0.3;
const PULL_EASE = 14;
// how far the middle cover leans toward the mouse, in degrees
const LEAN_SIDE = 7;
const LEAN_TALL = 5;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const cssVar = (name: string, value: string) => ({ [name]: value }) as CSSProperties;
const indexOfId = (id: string) => PROJECTS.findIndex((project) => project.id === id);

type ReelApi = { choose: (index: number, instant?: boolean) => void; step: (by: number) => void };

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M3.5 10h13m-4.5-4.5 4.5 4.5-4.5 4.5" />
    </svg>
  );
}

export default function ProjectsReel() {
  // The cover in the middle. Everything between two covers is drawn straight
  // onto the elements by `paint`, without a React render per frame.
  const [active, setActive] = useState(0);
  // The open case study. `origin` is where its cover sat in the reel when it
  // was pressed, so the case study can grow out of that spot; it is null when
  // the case study simply appears (a shared address, the Forward button,
  // "Next project").
  const [open, setOpen] = useState<{ id: string; origin: DOMRect | null } | null>(null);
  // While a case study fades away the cover under it shows again.
  const [coverBack, setCoverBack] = useState(false);
  // The reel, or every cover at once in a grid (ProjectsGrid.tsx). The choice
  // lasts as long as the page is open, through any case study.
  const [view, setView] = useState<"reel" | "grid">("reel");

  const reelRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLSpanElement>(null);
  const nameRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const apiRef = useRef<ReelApi>({ choose: () => {}, step: () => {} });
  const caseRef = useRef<ProjectCaseHandle>(null);
  const gridRef = useRef<ProjectsGridHandle>(null);
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  // true when opening added a step to the browser's history, so "Projects" can
  // step back over it
  const pushedRef = useRef(false);
  const openRef = useRef<string | null>(null);
  useEffect(() => {
    openRef.current = open?.id ?? null;
  }, [open]);

  // ---------- the reel's motion ----------
  useEffect(() => {
    const reel = reelRef.current;
    const stage = stageRef.current;
    if (!reel || !stage) return;

    const cards = cardRefs.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    // where the reel is, how fast it is moving (covers per second), and where
    // it is being pulled to
    const playhead = { pos: 0, speed: 0 };
    let target = 0;
    // where the reel last stood still, and how far back the row is (0 to 1)
    let start = 0;
    let pull = 0;
    let shown = 0;
    let running = false;
    // the cover leaning toward the mouse, if one is
    let leaning: HTMLElement | null = null;

    // The dot and "Open" that stand in for the mouse over the middle cover. It
    // trails the mouse by a moment; the reel is marked while it is out, which
    // is what hides the real pointer (projects.css).
    const cue = cueRef.current;
    const cueX = cue ? gsap.quickTo(cue, "x", { duration: 0.2, ease: "power3.out" }) : null;
    const cueY = cue ? gsap.quickTo(cue, "y", { duration: 0.2, ease: "power3.out" }) : null;
    let cueOut = false;
    const showCue = (event: PointerEvent) => {
      if (!cueX || !cueY) return;
      const box = reel.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      // it appears under the mouse, and only then follows it
      const jump = !cueOut || reduce.matches;
      cueX(x, jump ? x : undefined);
      cueY(y, jump ? y : undefined);
      if (cueOut) return;
      cueOut = true;
      reel.dataset.openCue = "true";
    };
    const hideCue = () => {
      delete reel.dataset.openPress;
      if (!cueOut) return;
      cueOut = false;
      delete reel.dataset.openCue;
    };
    // the middle cover's width
    let w = 0;
    // how far to one side a neighbour stands, in cover widths
    let sideShift = 1.5;

    // Each cover's shade, and what was last written to each cover. A frame
    // writes only what the compositor can apply by itself (a transform, an
    // opacity), and writes the rest only when it changes, so moving the reel
    // never makes the browser work out styles or repaint a cover.
    const shades = cards.map((card) => card?.querySelector<HTMLElement>(".pj-card-shade") ?? null);
    const layer = cards.map(() => -1);
    // The big names: how wide each is for every pixel of its size, and whether
    // each is on the screen.
    const names = nameRefs.current;
    let nameWide: number[] = [];
    const nameOn = names.map(() => null as boolean | null);

    const paint = () => {
      const pos = playhead.pos;
      cards.forEach((card, index) => {
        if (!card) return;
        const away = index - pos;
        const distance = Math.abs(away);
        const side = Math.sign(away);
        // how far this cover has turned into a neighbour, eased at both ends
        const t = Math.min(distance, 1);
        const turned = t * t * (3 - 2 * t);
        const beyond = Math.max(distance - 1, 0);
        const x = side * w * (t * sideShift + beyond * STACK_SHIFT);
        const z = -w * (turned * SIDE_DEPTH + beyond * STACK_DEPTH + pull * PULL_BACK);
        card.style.transform = `translate3d(${x.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${(-side * turned * SIDE_TURN).toFixed(3)}deg)`;
        const shade = shades[index];
        if (shade) shade.style.opacity = Math.min(1, turned * SIDE_SHADE + beyond * STACK_SHADE).toFixed(3);
        // which cover lies over which: by whole covers of distance, so the order
        // changes once in a move (as two covers pass) and not ten times, since
        // every change makes the browser rebuild its layers
        const over = 50 - Math.round(distance);
        if (over !== layer[index]) {
          layer[index] = over;
          card.style.zIndex = String(over);
        }
        // Covers far to either side are off the screen, and are left drawn:
        // hiding one throws its picture away, to be drawn again in the middle
        // of the move that brings it back.
        if (!card.style.visibility) card.style.visibility = "visible";
      });
      names.forEach((name, index) => {
        if (!name) return;
        const away = index - pos;
        const seen = clamp(1 - Math.abs(away) / NAME_GONE, 0, 1);
        const on = seen > 0;
        if (on !== nameOn[index]) {
          nameOn[index] = on;
          name.style.visibility = on ? "visible" : "hidden";
        }
        if (!on) return;
        name.style.opacity = (seen * seen * (3 - 2 * seen)).toFixed(3);
        name.style.transform = `translate3d(${(away * w * NAME_PACE).toFixed(2)}px, 0, 0)`;
      });
      const caption = captionRef.current;
      if (caption) {
        const between = Math.abs(pos - Math.round(pos));
        caption.style.opacity = String(clamp(1 - between * 3.2, 0, 1));
        caption.style.transform = `translate3d(0, ${(between * 14).toFixed(2)}px, 0)`;
      }
    };

    // How wide each name is for every pixel of its size: read once, at a size
    // of 100 pixels, and again when the typeface arrives.
    const readNames = () => {
      nameWide = names.map((name) => {
        if (!name) return 0;
        name.style.fontSize = "100px";
        return name.offsetWidth / 100;
      });
    };

    // The name, the middle cover and its sentence are one group, stood in the
    // middle of the stage. The cover is as wide as the room allows once the
    // part of the name that shows and the sentence have their height.
    const measure = () => {
      const room = stage.clientWidth;
      const tall = stage.clientHeight;
      const gap = clamp(tall * 0.03, 12, 26);
      const widest = Math.min(room * (room < 640 ? 0.84 : 0.74), 1180);
      let under = 0;
      let lineSize = 15;
      let lines = 1;
      let lineWide = room;
      // the sentence's size follows the cover's width, so settle the two together
      w = widest;
      for (let pass = 0; pass < 3; pass += 1) {
        lineSize = clamp(w * LINE_SIZE, 15, 21);
        lineWide = Math.min(room, Math.max(w, LINE_WIDE));
        lines = lineWide < LINE_WIDE ? 2 : 1;
        under = gap + lines * lineSize * LINE_HEIGHT;
        const high = Math.max(tall * STAGE_FILL - under, Math.min(tall - under, COVER_MIN_TALL));
        w = Math.max(150, Math.min(widest, high / (NAME_SIZE * NAME_SHOWS + 1 / RATIO)));
      }
      const nameSize = w * NAME_SIZE;
      // Where a neighbour stands. Its near edge is the one turned away from the
      // eye: work out how far in from the screen's edge that edge may be, and
      // from that how far out the cover itself is, seen at its depth.
      const turn = (SIDE_TURN * Math.PI) / 180;
      const nearEdge = Math.min(
        Math.max(room / 2 - room * SIDE_PEEK, w / 2 + w * SIDE_CLEAR),
        room / 2 - SIDE_PEEK_MIN,
      );
      const seenAt = (STAGE_DEEP + SIDE_DEPTH + Math.sin(turn) / 2) / STAGE_DEEP;
      sideShift = (nearEdge / w) * seenAt + Math.cos(turn) / 2;
      reel.style.setProperty("--pj-w", `${w.toFixed(1)}px`);
      reel.style.setProperty("--pj-gap", `${gap.toFixed(1)}px`);
      reel.style.setProperty("--pj-line", `${lineSize.toFixed(2)}px`);
      reel.style.setProperty("--pj-lines", String(lines));
      reel.style.setProperty("--pj-line-wide", `${lineWide.toFixed(1)}px`);
      // what stands above the cover is taller than what sits under it, so the
      // cover is set a little below the middle
      reel.style.setProperty("--pj-shift", `${((nameSize * NAME_SHOWS - under) / 2).toFixed(1)}px`);
      if (!nameWide.length) readNames();
      const across = Math.min(room * 0.96, w * NAME_WIDE);
      names.forEach((name, index) => {
        if (name) name.style.fontSize = `${Math.min(nameSize, across / (nameWide[index] || 1)).toFixed(1)}px`;
      });
      paint();
    };
    let gone = false;
    document.fonts?.ready.then(() => {
      if (gone) return;
      readNames();
      measure();
    });

    // Paint, and tell React when a different cover has reached the middle.
    const update = () => {
      paint();
      const nearest = Math.round(playhead.pos);
      if (nearest !== shown) {
        shown = nearest;
        setActive(nearest);
        relax();
      }
    };

    // One frame of the spring: pull the reel toward `target`, with no bounce.
    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      const from = playhead.pos - target;
      const tug = (playhead.speed + SPRING * from) * dt;
      const fade = Math.exp(-SPRING * dt);
      playhead.pos = target + (from + tug) * fade;
      playhead.speed = (playhead.speed - SPRING * tug) * fade;
      // The row is furthest back half a cover from both where it set off and
      // where it is going, and level at either end.
      const along = Math.min(1, 2 * Math.min(Math.abs(playhead.pos - start), Math.abs(playhead.pos - target)));
      const want = Math.sin((Math.PI / 2) * along) ** 2;
      pull += (want - pull) * (1 - Math.exp(-PULL_EASE * dt));
      if (Math.abs(playhead.pos - target) < 0.0006 && Math.abs(playhead.speed) < 0.004 && pull < 0.002) {
        playhead.pos = target;
        playhead.speed = 0;
        pull = 0;
        stop();
      }
      update();
    };
    // While the reel moves, covers slide under a mouse that is not moving.
    // The reel is marked so that nothing reacts to that as if it were pointed at.
    let moving = false;
    const setMoving = (now: boolean) => {
      if (now === moving) return;
      moving = now;
      reel.toggleAttribute("data-moving", now);
      if (now) hideCue();
    };
    const stop = () => {
      setMoving(false);
      if (!running) return;
      running = false;
      gsap.ticker.remove(tick);
    };

    // Send the reel to a place. It glides there, unless `instant`.
    const seek = (pos: number, instant = false) => {
      target = clamp(pos, 0, LAST);
      if (reduce.matches || instant) {
        stop();
        playhead.pos = target;
        playhead.speed = 0;
        start = target;
        pull = 0;
        update();
        return;
      }
      setMoving(true);
      if (!running) {
        start = playhead.pos;
        running = true;
        gsap.ticker.add(tick);
      }
    };

    const choose = (index: number, instant = false) => {
      relax();
      seek(index, instant);
    };
    apiRef.current = { choose, step: (by) => choose(Math.round(target) + by) };

    // ---- the wheel ----
    // one push of the wheel, with whatever glide follows it
    let gesture = { from: 0, began: 0, last: 0, size: 0, way: 0, travel: 0, taken: false, peak: 0, slowed: false };
    // how fast the wheel's latest movements were, newest last
    let recent: number[] = [];
    const mean = (list: number[]) => list.reduce((sum, n) => sum + n, 0) / list.length;

    const onWheel = (event: WheelEvent) => {
      if (!event.cancelable || event.ctrlKey) return; // leave pinch-zoom alone
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
      // up/down and sideways both move the reel; take whichever is stronger
      const delta = (Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX) * unit;
      if (!delta) return;

      const now = event.timeStamp;
      const size = Math.abs(delta);
      const way = Math.sign(delta);
      // A new push: the wheel had gone quiet, or turned round, or (once the
      // last push is old enough) it is plainly being pushed again: stronger
      // than the glide had faded to, or a mouse wheel's even clicks.
      const quiet = now - gesture.last > WHEEL_QUIET;
      // Its speed, in pixels a millisecond, and not the size of each movement:
      // a busy browser hands several movements over as one large one, which
      // is no faster than they were and must not look like a harder push.
      if (quiet || way !== gesture.way) recent = [];
      else recent.push(size / clamp(now - gesture.last, 4, 80));
      if (recent.length > WHEEL_RUN * 2) recent.shift();
      // A push speeds up, then slows. Only once this one has slowed to well under
      // half its top speed can a rise in speed be the start of another.
      const pace = recent.length >= WHEEL_RUN ? mean(recent.slice(-WHEEL_RUN)) : 0;
      gesture.peak = Math.max(gesture.peak, pace);
      if (pace && pace < gesture.peak * 0.4) gesture.slowed = true;
      const rising =
        gesture.slowed && recent.length === WHEEL_RUN * 2 && pace > WHEEL_RISE * mean(recent.slice(0, WHEEL_RUN)) + 0.15;
      const again = rising || (size >= 50 && size === gesture.size);
      if (quiet || way !== gesture.way || (now - gesture.began > GESTURE_HOLD && again)) {
        // what led up to this push is not part of it
        recent = [];
        gesture = { from: clamp(Math.round(target), 0, LAST), began: now, last: now, size, way, travel: 0, taken: false, peak: 0, slowed: false };
      }
      gesture.last = now;
      gesture.size = size;
      gesture.travel += size;
      // this push has already moved the reel; the rest of it is its glide
      if (gesture.taken || gesture.travel < WHEEL_START) return;
      gesture.taken = true;

      relax();

      if (reduce.matches) {
        // one cover per push, at once
        seek(gesture.from + way, true);
        return;
      }

      seek(gesture.from + way);
    };

    // ---- swiping sideways ----
    let swipe: { id: number; x: number; y: number; from: number; taken: boolean; last: number; at: number; speed: number; moved: number } | null =
      null;

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        endSwipe();
        return;
      }
      const { identifier, clientX, clientY } = event.touches[0];
      swipe = { id: identifier, x: clientX, y: clientY, from: clamp(Math.round(target), 0, LAST), taken: false, last: 0, at: event.timeStamp, speed: 0, moved: 0 };
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!swipe) return;
      const touch = Array.from(event.touches).find((t) => t.identifier === swipe?.id);
      if (!touch) return;
      const dx = swipe.x - touch.clientX;
      const dy = swipe.y - touch.clientY;
      if (!swipe.taken) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 4) return;
        // an up/down drag, or one from the screen's edge (the phone's own Back swipe), is not ours
        if (Math.abs(dy) > Math.abs(dx) || swipe.x < 24 || !event.cancelable) {
          swipe = null;
          return;
        }
        swipe.taken = true;
        stop();
        setMoving(true);
      }
      if (event.cancelable) event.preventDefault();
      const elapsed = Math.max(1, event.timeStamp - swipe.at);
      swipe.speed = swipe.speed * 0.4 + ((dx - swipe.last) / elapsed) * 0.6;
      swipe.last = dx;
      swipe.at = event.timeStamp;
      swipe.moved = dx;
      if (reduce.matches) return; // the cover swaps when the finger lifts
      // the cover stays under the finger
      target = clamp(swipe.from + clamp(dx / (w * 0.7), -1, 1), 0, LAST);
      playhead.pos = target;
      playhead.speed = 0;
      // under a finger the row sinks back with the pull itself
      pull = Math.sin(Math.PI * Math.min(0.5, Math.abs(target - swipe.from))) ** 2;
      update();
    };

    // The finger lifts: a flick, or a pull past a fifth of the way, takes the
    // next cover; anything less puts this one back. The cover carries on at
    // the finger's own speed, so the hand-over is not felt.
    function endSwipe(event?: TouchEvent) {
      const done = swipe;
      swipe = null;
      if (!done?.taken) return;
      const speed = !event || event.timeStamp - done.at > 90 ? 0 : done.speed;
      const pull = done.moved / (w * 0.7);
      let by = 0;
      if (event && event.type !== "touchcancel") {
        if (Math.abs(speed) > 0.3) by = Math.sign(speed) === Math.sign(pull) ? Math.sign(pull) : 0;
        else if (Math.abs(pull) > 0.2) by = Math.sign(pull);
      }
      playhead.speed = clamp((speed * 1000) / (w * 0.7), -6, 6);
      seek(done.from + by);
      // it set off from the cover the finger first touched
      start = done.from;
    }

    // ---- the middle cover leans toward the mouse ----
    function relax(quick = false) {
      const card = leaning;
      if (!card) return;
      leaning = null;
      delete card.dataset.lean;
      const tilt = card.querySelector<HTMLElement>(".pj-card-tilt");
      if (tilt) gsap.to(tilt, { rotationX: 0, rotationY: 0, duration: quick ? 0.11 : 0.5, ease: quick ? "power2.out" : "power3.out", overwrite: true });
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const card = cards[shown];
      // only a cover at rest in the middle leans, and has the "Open"
      if (!card || running || openRef.current) {
        hideCue();
        relax();
        return;
      }
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) {
        hideCue();
        relax();
        return;
      }
      showCue(event);
      // held down, the "Open" stays under the mouse but the cover stays flat
      if (event.buttons) {
        relax();
        return;
      }
      if (reduce.matches) return;
      if (leaning !== card) {
        relax();
        leaning = card;
        card.dataset.lean = "true";
      }
      // the highlight is a disc that is moved under the mouse, not repainted
      const light = card.querySelector<HTMLElement>(".pj-card-light");
      if (light) light.style.transform = `translate3d(${(event.clientX - box.left).toFixed(1)}px, ${(event.clientY - box.top).toFixed(1)}px, 0) scale(4)`;
      const tilt = card.querySelector<HTMLElement>(".pj-card-tilt");
      if (tilt) {
        gsap.to(tilt, {
          rotationY: (x - 0.5) * 2 * LEAN_SIDE,
          rotationX: (0.5 - y) * 2 * LEAN_TALL,
          duration: 0.7,
          ease: "power3.out",
          overwrite: true,
        });
      }
    };
    // pressed, the cover sits flat again, so its case study grows from a flat card
    // (quickly: the press and its click are a tenth of a second apart)
    // The "Open" stays through the press and is pressed in with it: taking it
    // away here would show the real pointer for the moment before the click.
    const onPointerDown = () => {
      if (cueOut) reel.dataset.openPress = "true";
      relax(true);
    };
    const onPointerUp = () => {
      delete reel.dataset.openPress;
    };
    // the press has landed: the case study opens, and the "Open" has done its job
    const onClick = () => hideCue();
    const onPointerLeave = () => {
      hideCue();
      relax();
    };

    const onReduceChange = () => choose(Math.round(target), true);

    reel.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("touchstart", onTouchStart, { passive: true });
    stage.addEventListener("touchmove", onTouchMove, { passive: false });
    stage.addEventListener("touchend", endSwipe);
    stage.addEventListener("touchcancel", endSwipe);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerleave", onPointerLeave);
    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointerup", onPointerUp);
    stage.addEventListener("pointercancel", onPointerUp);
    stage.addEventListener("click", onClick);
    reduce.addEventListener("change", onReduceChange);
    const resize = new ResizeObserver(measure);
    resize.observe(stage);
    measure();
    reel.dataset.ready = "true";

    return () => {
      gone = true;
      reel.removeEventListener("wheel", onWheel);
      stage.removeEventListener("touchstart", onTouchStart);
      stage.removeEventListener("touchmove", onTouchMove);
      stage.removeEventListener("touchend", endSwipe);
      stage.removeEventListener("touchcancel", endSwipe);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointerup", onPointerUp);
      stage.removeEventListener("pointercancel", onPointerUp);
      stage.removeEventListener("click", onClick);
      reduce.removeEventListener("change", onReduceChange);
      resize.disconnect();
      stop();
      hideCue();
      if (cue) gsap.killTweensOf(cue);
      cards.forEach((card) => {
        const tilt = card?.querySelector(".pj-card-tilt");
        if (tilt) gsap.killTweensOf(tilt);
      });
      apiRef.current = { choose: () => {}, step: () => {} };
    };
  }, []);

  // The keyboard stays with the cover in the middle: when the arrow keys move
  // the reel while a cover has the focus, the focus goes to the new one.
  useEffect(() => {
    const focused = document.activeElement;
    const card = cardRefs.current[active];
    if (card && focused !== card && focused instanceof HTMLElement && focused.classList.contains("pj-card")) {
      card.focus({ preventScroll: true });
    }
  }, [active]);

  // ---------- opening and closing a case study ----------
  // `from` is where the cover sits when it is pressed in the grid; without it,
  // it is the cover in the reel.
  const openProject = useCallback((index: number, from?: DOMRect | null) => {
    const project = PROJECTS[index];
    if (!project || openRef.current) return;
    // taken at once, not when React next draws: the second click of a double
    // click must not open it again and leave two steps to come back over
    openRef.current = project.id;
    // rest the reel on this cover first, so the case study grows from a still one
    apiRef.current.choose(index, true);
    setCoverBack(false);
    setOpen({ id: project.id, origin: from !== undefined ? from : (cardRefs.current[index]?.getBoundingClientRect() ?? null) });
    window.history.pushState(null, "", `#${project.id}`);
    pushedRef.current = true;
  }, []);

  // "Projects" in the case study, and Escape: back over the step opening added,
  // which closes it (see onPopState). Opened from a shared address there is no
  // such step, so close it here and tidy the address.
  const backToReel = useCallback(() => {
    if (pushedRef.current) {
      window.history.back();
      return;
    }
    window.history.replaceState(null, "", window.location.pathname);
    caseRef.current?.close();
  }, []);

  // "Next project": swap the case study in place; the reel follows underneath,
  // so going back lands on the cover of the project last read.
  const showProject = useCallback((id: string) => {
    const index = indexOfId(id);
    if (index < 0) return;
    apiRef.current.choose(index, true);
    setCoverBack(false);
    setOpen({ id, origin: null });
    window.history.replaceState(null, "", `#${id}`);
  }, []);

  const onClosed = useCallback(() => {
    const id = openRef.current;
    setOpen(null);
    setCoverBack(false);
    // hand the keyboard back to the cover it came from
    if (id) {
      window.requestAnimationFrame(() => {
        if (viewRef.current === "grid") gridRef.current?.focus(indexOfId(id));
        else cardRefs.current[indexOfId(id)]?.focus({ preventScroll: true });
      });
    }
  }, []);

  useEffect(() => {
    // The address decides what is open: the Back and Forward buttons, and a
    // shared address on arrival.
    const sync = (arriving: boolean) => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const index = indexOfId(id);
      if (index < 0) {
        pushedRef.current = false;
        if (openRef.current) caseRef.current?.close();
        return;
      }
      if (openRef.current === id) return;
      if (!arriving) pushedRef.current = false;
      apiRef.current.choose(index, true);
      setCoverBack(false);
      setOpen({ id, origin: null });
    };
    const onPopState = () => sync(false);
    sync(true);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    let lastKey = 0;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (openRef.current) {
        // Escape closes the case study, not the whole page (ExperienceBar
        // listens for it too and skips a key that is already handled)
        if (event.key === "Escape") {
          event.preventDefault();
          backToReel();
        }
        return;
      }
      // in the grid the arrow keys scroll it, and the reel stays where it is
      if (viewRef.current === "grid") return;
      const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
      if (by) {
        event.preventDefault();
        // a held key moves one cover at a time, not a blur of them
        if (event.repeat && event.timeStamp - lastKey < KEY_REPEAT) return;
        lastKey = event.timeStamp;
        apiRef.current.step(by);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        apiRef.current.choose(event.key === "Home" ? 0 : LAST);
      }
    };
    // on the document, so it runs before the bar's own listener on the window
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [backToReel]);

  const project = PROJECTS[active];
  const opened = open ? PROJECTS[indexOfId(open.id)] : null;
  const openedIndex = opened ? indexOfId(opened.id) : -1;

  return (
    <>
      {/* everything behind an open case study is out of reach of the keyboard */}
      <div inert={Boolean(open)}>
        <ExperienceBar label="Projects" />

        {/* one project at a time, or all of them: a small capsule in the middle of the bar */}
        <div className="pj-view" role="group" aria-label="View">
          <button type="button" aria-label="Reel view" title="Reel" aria-pressed={view === "reel"} onClick={() => setView("reel")}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <rect x="4.75" y="3" width="6.5" height="10" rx="1.2" />
              <path d="M1.75 5.25v5.5M14.25 5.25v5.5" />
            </svg>
          </button>
          <button type="button" aria-label="Grid view" title="Grid" aria-pressed={view === "grid"} onClick={() => setView("grid")}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
              <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" />
              <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" />
              <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
            </svg>
          </button>
        </div>

        <main
          ref={reelRef}
          className="xp-main pj-reel"
          aria-labelledby="pj-title"
          data-view={view}
          style={cssVar("--xp-accent", project.color)}
        >
          {/* The page's name is in the slim bar; this one is for screen readers. */}
          <h1 id="pj-title" className="sr-only">
            Projects
          </h1>

          {/* while the grid is the view the reel waits beneath it, out of reach */}
          <div ref={stageRef} className="pj-stage" inert={view === "grid"}>
            {/* Every project's name, very large, behind the covers. They are for
                the eye: the caption under the cover says the name to a screen
                reader, and the cover itself opens the case study. */}
            <div className="pj-names" aria-hidden="true">
              {PROJECTS.map((item, index) => (
                <p
                  key={item.id}
                  ref={(el) => {
                    nameRefs.current[index] = el;
                  }}
                  className="pj-name"
                >
                  {item.title}
                </p>
              ))}
            </div>

            {PROJECTS.map((item, index) => (
              <button
                key={item.id}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                type="button"
                className="pj-card"
                style={cssVar("--pj-color", item.color)}
                data-active={index === active || undefined}
                data-away={(open?.id === item.id && !coverBack) || undefined}
                tabIndex={index === active ? 0 : -1}
                aria-label={index === active ? `Open the ${item.title} case study` : `Show ${item.title}`}
                onClick={() => (index === active ? openProject(index) : apiRef.current.choose(index))}
              >
                <span className="pj-card-tilt">
                  <span className="pj-card-face">
                    <span className="pj-card-light" />
                  </span>
                  <span className="pj-card-art" data-matte={isMatte(item.cover) || undefined}>
                    {/* the same sizes as the cover of the open project (ProjectCase.tsx), so
                        opening one shows the very file already on screen */}
                    <ProjectArt art={item.cover} sizes={COVER_SIZES} eager decorative />
                  </span>
                  <span className="pj-card-shade" />
                </span>
              </button>
            ))}

            {/* The project in the middle, in words: one sentence in white that
                runs on in grey, as About me's captions do. */}
            <div ref={captionRef} className="pj-caption" aria-live="polite">
              <h2 className="sr-only">{project.title}</h2>
              <p className="pj-line">
                <strong>{project.description}</strong> {project.topic}
                {project.hackathon && ` · ${HACKATHON}`}.
              </p>
            </div>
          </div>

          {/* the mouse, over the middle cover; for the eye only */}
          <span ref={cueRef} className="pj-open-cue" aria-hidden="true">
            <span className="pj-open-dot" />
            <span className="xp-mono pj-open-tag">
              Open
              <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.2 7.8 7.8 2.2M3.4 2.2h4.4v4.4" />
              </svg>
            </span>
          </span>

          {/* every cover at once, over the reel, when the capsule in the bar says so */}
          <ProjectsGrid ref={gridRef} shown={view === "grid"} awayId={open && !coverBack ? open.id : null} onOpen={openProject} />

          {/* one quiet row of small things under the covers */}
          <div className="pj-under">
            <div className="pj-meta">
              <nav className="xp-timeline pj-index" aria-label="Project groups">
                <div className="xp-timeline-items">
                  {PROJECT_GROUPS.map((group) => (
                    <button
                      key={group.id}
                      type="button"
                      className="xp-mono"
                      aria-current={project.group === group.id ? "true" : undefined}
                      aria-label={group.label}
                      onClick={() => apiRef.current.choose(PROJECTS.findIndex((p) => p.group === group.id))}
                    >
                      <span className="pj-long">{group.label}</span>
                      <span className="pj-short">{group.short}</span>
                    </button>
                  ))}
                </div>
              </nav>

              {/* every project as one short mark, in its two groups */}
              <div className="pj-ticks">
                {PROJECT_GROUPS.map((group) => (
                  <div key={group.id} role="group" aria-label={group.label}>
                    {PROJECTS.map((item, index) =>
                      item.group === group.id ? (
                        <button
                          key={item.id}
                          type="button"
                          aria-label={item.title}
                          aria-current={index === active ? "true" : undefined}
                          style={cssVar("--pj-color", item.color)}
                          onClick={() => apiRef.current.choose(index)}
                        />
                      ) : null,
                    )}
                  </div>
                ))}
              </div>

              <p className="xp-mono pj-count" aria-hidden="true">
                <b>{String(active + 1).padStart(2, "0")}</b> / {String(PROJECTS.length).padStart(2, "0")}
              </p>

              {/* the cover and the name both say what they do to a screen reader; this is for the eye */}
              <p className="xp-mono pj-hint" aria-hidden="true">
                <span className="pj-hint-click">Click</span>
                <span className="pj-hint-tap">Tap</span> to open
              </p>

              <div className="pj-arrows">
                <button type="button" className="pj-arrow" aria-label="Previous project" disabled={active === 0} onClick={() => apiRef.current.step(-1)}>
                  <Arrow flip />
                </button>
                <button type="button" className="pj-arrow" aria-label="Next project" disabled={active === LAST} onClick={() => apiRef.current.step(1)}>
                  <Arrow />
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {opened && (
        <ProjectCase
          key={opened.id}
          ref={caseRef}
          project={opened}
          index={openedIndex}
          next={PROJECTS[(openedIndex + 1) % PROJECTS.length]}
          origin={open?.origin ?? null}
          getOrigin={() =>
            (viewRef.current === "grid" ? gridRef.current?.rectOf(openedIndex) : cardRefs.current[openedIndex]?.getBoundingClientRect()) ?? null
          }
          onBack={backToReel}
          onNext={showProject}
          onFading={() => setCoverBack(true)}
          onClosed={onClosed}
        />
      )}
    </>
  );
}
