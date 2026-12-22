"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import gsap from "gsap";
import ExperienceBar from "@/components/experience/ExperienceBar";
import { PROJECTS, PROJECT_GROUPS } from "@/lib/projectCases";
import ProjectArt from "./ProjectArt";
import ProjectCase from "./ProjectCase";
import type { ProjectCaseHandle } from "./ProjectCase";

/*
  The Projects page: a reel of covers on black, and the case study that opens
  out of a cover.

  THE REEL. One number drives it: `playhead.pos`, from 0 (the first project) to
  the last. `paint` reads it and places every cover, so the wheel, a swipe, the
  arrows, the keyboard and a click all just move that number:

   - the cover in the middle is full size; its neighbours are narrow slices of
     their own colour on either side, and the rest wait off screen;
   - the name, line and topic under the covers fade while the reel is between
     two covers and come back once the next one settles.

  The page is one screen tall, so scrolling up and down has nowhere else to go:
  it moves the covers sideways.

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
// The pace of the reel, as on the Experience cards: a wheel moves the covers by
// its distance over WHEEL_TRAVEL (never more than WHEEL_MAX_STEP of a cover per
// event), they ease after it over FOLLOW seconds, and once it goes quiet they
// come to rest on a whole cover over SETTLE seconds.
const WHEEL_TRAVEL = 260;
const WHEEL_MAX_STEP = 0.5;
const WHEEL_COMMIT = 0.3;
const FOLLOW_SECONDS = 0.5;
const SETTLE_SECONDS = 0.75;
const CHOOSE_SECONDS = 0.85;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const cssVar = (name: string, value: string) => ({ [name]: value }) as CSSProperties;
const indexOfId = (id: string) => PROJECTS.findIndex((project) => project.id === id);

type ReelApi = { choose: (index: number, seconds?: number) => void; step: (by: number) => void };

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

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const playhead = { pos: 0 };
    let target = 0;
    let shown = 0;
    let settleTimer: number | undefined;
    let gestureTimer: number | undefined;
    let inGesture = false;
    // the full cover, a neighbour's slice, and the gap between covers
    let size = { w: 0, h: 0, sideW: 0, sideH: 0, gap: 0 };

    const paint = () => {
      const { w, h, sideW, sideH, gap } = size;
      const pos = playhead.pos;
      cardRefs.current.forEach((card, index) => {
        if (!card) return;
        const away = index - pos;
        const distance = Math.abs(away);
        const t = Math.min(distance, 1);
        const width = mix(w, sideW, t);
        const height = mix(h, sideH, t);
        const x = Math.sign(away) * (t * (w / 2 + gap + sideW / 2) + Math.max(distance - 1, 0) * (sideW + gap));
        card.style.width = `${width}px`;
        card.style.height = `${height}px`;
        card.style.transform = `translate3d(${x - width / 2}px, ${-height / 2}px, 0)`;
        card.style.visibility = distance > 3.4 ? "hidden" : "visible";
      });
      const caption = captionRef.current;
      if (caption) {
        const between = Math.abs(pos - Math.round(pos));
        caption.style.opacity = String(clamp(1 - between * 3.2, 0, 1));
        caption.style.transform = `translate3d(0, ${between * 16}px, 0)`;
      }
    };

    const measure = () => {
      const room = stage.clientWidth;
      const tall = stage.clientHeight;
      const w = Math.max(150, Math.min(room * (room < 640 ? 0.8 : 0.6), tall * RATIO, 1000));
      const h = w / RATIO;
      size = { w, h, sideW: w * 0.27, sideH: h * 0.62, gap: Math.max(10, w * 0.035) };
      stage.style.setProperty("--pj-w", `${w}px`);
      paint();
    };

    // Paint, and tell React when a different cover has reached the middle.
    const update = () => {
      paint();
      const nearest = Math.round(playhead.pos);
      if (nearest !== shown) {
        shown = nearest;
        setActive(nearest);
      }
    };

    const seek = (pos: number, seconds: number) => {
      target = clamp(pos, 0, LAST);
      if (reduce.matches || seconds === 0) {
        gsap.killTweensOf(playhead);
        playhead.pos = target;
        update();
        return;
      }
      gsap.to(playhead, { pos: target, duration: seconds, ease: "power3.out", overwrite: true, onUpdate: update });
    };

    const choose = (index: number, seconds = CHOOSE_SECONDS) => {
      window.clearTimeout(settleTimer);
      seek(index, seconds);
    };
    apiRef.current = { choose, step: (by) => choose(Math.round(target) + by) };

    const onWheel = (event: WheelEvent) => {
      if (!event.cancelable || event.ctrlKey) return; // leave pinch-zoom alone
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
      // up/down and sideways both move the reel; take whichever is stronger
      const delta = (Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX) * unit;
      if (!delta) return;

      if (reduce.matches) {
        // one cover per gesture; the rest of the gesture is swallowed
        window.clearTimeout(gestureTimer);
        gestureTimer = window.setTimeout(() => (inGesture = false), 160);
        if (inGesture) return;
        inGesture = true;
        seek(Math.round(target) + Math.sign(delta), 0);
        return;
      }

      window.clearTimeout(settleTimer);
      seek(target + clamp(delta / WHEEL_TRAVEL, -WHEEL_MAX_STEP, WHEEL_MAX_STEP), FOLLOW_SECONDS);
      // Once the wheel goes quiet, come to rest on a whole cover: the next one
      // the way the wheel was going, unless it had barely left the last.
      const rest = delta > 0 ? Math.ceil(target - WHEEL_COMMIT) : Math.floor(target + WHEEL_COMMIT);
      settleTimer = window.setTimeout(() => seek(rest, SETTLE_SECONDS), 135);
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
        window.clearTimeout(settleTimer);
        gsap.killTweensOf(playhead);
      }
      if (event.cancelable) event.preventDefault();
      const elapsed = Math.max(1, event.timeStamp - swipe.at);
      swipe.speed = swipe.speed * 0.4 + ((dx - swipe.last) / elapsed) * 0.6;
      swipe.last = dx;
      swipe.at = event.timeStamp;
      swipe.moved = dx;
      if (reduce.matches) return; // the cover swaps when the finger lifts
      target = clamp(swipe.from + clamp(dx / (size.w * 0.7), -1, 1), 0, LAST);
      playhead.pos = target;
      update();
    };

    // The finger lifts: a flick, or a pull past a fifth of the way, takes the
    // next cover; anything less puts this one back.
    function endSwipe(event?: TouchEvent) {
      const done = swipe;
      swipe = null;
      if (!done?.taken) return;
      const speed = !event || event.timeStamp - done.at > 90 ? 0 : done.speed;
      const pull = done.moved / (size.w * 0.7);
      let by = 0;
      if (event && event.type !== "touchcancel") {
        if (Math.abs(speed) > 0.3) by = Math.sign(speed) === Math.sign(pull) ? Math.sign(pull) : 0;
        else if (Math.abs(pull) > 0.2) by = Math.sign(pull);
      }
      seek(done.from + by, 0.5);
    }

    const onReduceChange = () => choose(Math.round(target), 0);

    reel.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("touchstart", onTouchStart, { passive: true });
    stage.addEventListener("touchmove", onTouchMove, { passive: false });
    stage.addEventListener("touchend", endSwipe);
    stage.addEventListener("touchcancel", endSwipe);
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
      reduce.removeEventListener("change", onReduceChange);
      resize.disconnect();
      window.clearTimeout(settleTimer);
      window.clearTimeout(gestureTimer);
      gsap.killTweensOf(playhead);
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
    // rest the reel on this cover first, so the case study grows from a still one
    apiRef.current.choose(index, 0);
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
    apiRef.current.choose(index, 0);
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
      apiRef.current.choose(index, 0);
      setCoverBack(false);
      setOpen({ id, origin: null });
    };
    const onPopState = () => sync(false);
    sync(true);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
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

          {/* one quiet line: the two groups on the left, the place in the reel on the right */}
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
            <p className="xp-mono pj-count" aria-hidden="true">
              <b>{String(active + 1).padStart(2, "0")}</b> / {String(PROJECTS.length).padStart(2, "0")}
            </p>
          </nav>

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
                <span className="pj-card-art">
                  <ProjectArt art={item.cover} sizes="(max-width: 640px) 80vw, 60vw" eager decorative />
                </span>
              </button>
            ))}
          </div>

          <div className="pj-under">
            <button type="button" className="pj-arrow" aria-label="Previous project" disabled={active === 0} onClick={() => apiRef.current.step(-1)}>
              <Arrow flip />
            </button>

            <div ref={captionRef} className="pj-caption" aria-live="polite">
              <h2>
                <button type="button" className="pj-name" onClick={() => openProject(active)} aria-label={`${project.title}: open the case study`}>
                  {project.title}
                  <svg viewBox="0 0 14 14" aria-hidden="true">
                    <path d="M3 11 11 3M4.5 3H11v6.5" />
                  </svg>
                </button>
              </h2>
              <p className="pj-line">{project.description}</p>
              <p className="xp-mono pj-topic">{project.topic}</p>
            </div>

            <button type="button" className="pj-arrow" aria-label="Next project" disabled={active === LAST} onClick={() => apiRef.current.step(1)}>
              <Arrow />
            </button>
          </div>

          {/* every project as a small mark, in its two groups */}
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
