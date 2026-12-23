"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import gsap from "gsap";
import ExperienceBar from "@/components/experience/ExperienceBar";
import { PROJECTS, PROJECT_GROUPS } from "@/lib/projectCases";
import ProjectArt, { COVER_SIZES, isMatte } from "./ProjectArt";
import ProjectCase from "./ProjectCase";
import type { ProjectCaseHandle } from "./ProjectCase";

/*
  The Projects page: a reel of covers on black, and the case study that opens
  out of a cover.

  THE REEL. One number drives it: `playhead.pos`, from 0 (the first project) to
  the last. `paint` reads it and places every cover, so the wheel, a swipe, the
  arrows, the keyboard and a click all just move that number:

   - the cover in the middle faces the screen; its neighbours stand to either
     side, turned away and further back, in shadow, and the rest wait off screen;
   - the name and its sentence above the covers fade while the reel is between
     two covers and come back once the next one settles.

  The page is one screen tall, so scrolling up and down has nowhere else to go:
  it moves the covers sideways, one cover per push of the wheel. On the way the
  whole row sinks back and comes forward again, like a camera easing out and in.

  The middle cover is a thick card: it leans toward the mouse, a highlight
  follows the mouse across its face, and its picture lifts off it a little.

  OPENING. Pressing the middle cover opens its case study (ProjectCase.tsx).
  The cover grows from exactly where it sits in the reel until it fits the
  screen. The address gets the project's name (/projects#accesslens), so the
  browser's Back button, "Projects" in the case study and Escape all come back
  to the same cover, and the address can be shared.

  With reduced motion nothing slides or grows: covers and case studies swap at
  once.
*/

const LAST = PROJECTS.length - 1;
// width over height of every cover, in the reel and open
const RATIO = 1.709;
// How much of the height between the name and the row of controls the middle
// cover takes. The rest is air above and below it; it only grows large once
// it is opened. On a very short window it keeps a height it can be read at.
const STAGE_FILL = 0.8;
const COVER_MIN_TALL = 280;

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
// sits SIDE_SHIFT to one side and SIDE_DEPTH further back, turned SIDE_TURN
// degrees; each cover beyond it is STACK_SHIFT and STACK_DEPTH further again.
const SIDE_SHIFT = 1.085;
const SIDE_DEPTH = 0.3;
const SIDE_TURN = 36;
const STACK_SHIFT = 0.34;
const STACK_DEPTH = 0.16;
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

  const reelRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const apiRef = useRef<ReelApi>({ choose: () => {}, step: () => {} });
  const caseRef = useRef<ProjectCaseHandle>(null);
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
    // the middle cover's width
    let w = 0;

    // Each cover's shade, and what was last written to each cover. A frame
    // writes only what the compositor can apply by itself (a transform, an
    // opacity), and writes the rest only when it changes, so moving the reel
    // never makes the browser work out styles or repaint a cover.
    const shades = cards.map((card) => card?.querySelector<HTMLElement>(".pj-card-shade") ?? null);
    const layer = cards.map(() => -1);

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
        const x = side * w * (t * SIDE_SHIFT + beyond * STACK_SHIFT);
        const z = -w * (turned * SIDE_DEPTH + beyond * STACK_DEPTH + pull * PULL_BACK);
        card.style.transform = `translate3d(${x.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${(-side * turned * SIDE_TURN).toFixed(3)}deg)`;
        const shade = shades[index];
        if (shade) shade.style.opacity = Math.min(0.8, turned * 0.46 + beyond * 0.22).toFixed(3);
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
      const caption = captionRef.current;
      if (caption) {
        const between = Math.abs(pos - Math.round(pos));
        caption.style.opacity = String(clamp(1 - between * 3.2, 0, 1));
        caption.style.transform = `translate3d(0, ${(between * 14).toFixed(2)}px, 0)`;
      }
    };

    const measure = () => {
      const room = stage.clientWidth;
      const tall = stage.clientHeight;
      const high = Math.max(tall * STAGE_FILL, Math.min(tall, COVER_MIN_TALL));
      w = Math.max(150, Math.min(room * (room < 640 ? 0.84 : 0.74), high * RATIO, 1180));
      reel.style.setProperty("--pj-w", `${w.toFixed(1)}px`);
      paint();
    };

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
      if (event.pointerType !== "mouse" || reduce.matches) return;
      const card = cards[shown];
      // only a cover at rest in the middle leans
      if (!card || running || event.buttons) {
        relax();
        return;
      }
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) {
        relax();
        return;
      }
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
    const onPointerDown = () => relax(true);
    const onPointerLeave = () => relax();

    const onReduceChange = () => choose(Math.round(target), true);

    reel.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("touchstart", onTouchStart, { passive: true });
    stage.addEventListener("touchmove", onTouchMove, { passive: false });
    stage.addEventListener("touchend", endSwipe);
    stage.addEventListener("touchcancel", endSwipe);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerleave", onPointerLeave);
    stage.addEventListener("pointerdown", onPointerDown);
    reduce.addEventListener("change", onReduceChange);
    const resize = new ResizeObserver(measure);
    resize.observe(stage);
    measure();
    reel.dataset.ready = "true";

    return () => {
      reel.removeEventListener("wheel", onWheel);
      stage.removeEventListener("touchstart", onTouchStart);
      stage.removeEventListener("touchmove", onTouchMove);
      stage.removeEventListener("touchend", endSwipe);
      stage.removeEventListener("touchcancel", endSwipe);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      stage.removeEventListener("pointerdown", onPointerDown);
      reduce.removeEventListener("change", onReduceChange);
      resize.disconnect();
      stop();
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
  const openProject = useCallback((index: number) => {
    const project = PROJECTS[index];
    if (!project || openRef.current) return;
    // taken at once, not when React next draws: the second click of a double
    // click must not open it again and leave two steps to come back over
    openRef.current = project.id;
    // rest the reel on this cover first, so the case study grows from a still one
    apiRef.current.choose(index, true);
    setCoverBack(false);
    setOpen({ id: project.id, origin: cardRefs.current[index]?.getBoundingClientRect() ?? null });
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
    if (id) window.requestAnimationFrame(() => cardRefs.current[indexOfId(id)]?.focus({ preventScroll: true }));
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

        <main
          ref={reelRef}
          className="xp-main pj-reel"
          aria-labelledby="pj-title"
          style={cssVar("--xp-accent", project.color)}
        >
          {/* The page's name is in the slim bar; this one is for screen readers. */}
          <h1 id="pj-title" className="sr-only">
            Projects
          </h1>

          {/* The project in the middle: its name, big, and one sentence in white
              that runs on in grey, as About me's captions do. */}
          <div className="pj-head">
            <div ref={captionRef} className="pj-caption" aria-live="polite">
              <h2>
                <button type="button" className="pj-name" onClick={() => openProject(active)} aria-label={`${project.title}: open the case study`}>
                  {project.title}
                </button>
              </h2>
              <p className="pj-line">
                <strong>{project.description}</strong> {project.topic}.
              </p>
            </div>
          </div>

          <div ref={stageRef} className="pj-stage">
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
          </div>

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
          getOrigin={() => cardRefs.current[openedIndex]?.getBoundingClientRect() ?? null}
          onBack={backToReel}
          onNext={showProject}
          onFading={() => setCoverBack(true)}
          onClosed={onClosed}
        />
      )}
    </>
  );
}
