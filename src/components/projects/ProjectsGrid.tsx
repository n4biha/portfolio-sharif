"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { CSSProperties } from "react";
import gsap from "gsap";
import { PROJECTS, PROJECT_GROUPS } from "@/lib/projectCases";
import ProjectArt, { COVER_SIZES, isMatte } from "./ProjectArt";

/*
  The Projects page's second view: every cover at once, in its two groups.
  Three Product covers in the first row, four Technical covers in the second;
  two to a row on a phone.

  It lies over the reel inside the same screen (ProjectsReel.tsx shows one or
  the other, and holds the small switch in the row under the covers), so it is
  always there and only fades in and out. While it is hidden nothing in it can
  be reached.

  A cover here is the same thick ivory card as in the reel. Under the mouse it
  leans a little, a highlight follows the mouse across it, the others step
  back, and the mouse becomes the reel's own "Open" tag: the very same element
  (.pj-open-cue), so the two views always wear the same one. Pressing a cover
  opens its case study from exactly where the cover sits.

  With reduced motion nothing leans or slides.
*/

// how far a cover leans toward the mouse, in degrees: less than in the reel,
// since these are smaller and there are seven of them
const LEAN_SIDE = 6;
const LEAN_TALL = 4.5;

export type ProjectsGridHandle = {
  // where a project's cover sits on the screen right now
  rectOf: (index: number) => DOMRect | null;
  // hand the keyboard to a project's cover
  focus: (index: number) => void;
};

type Props = {
  shown: boolean;
  // the project whose case study is open over its cover, if one is
  awayId: string | null;
  onOpen: (index: number, from: DOMRect | null) => void;
};

const GROUPS = PROJECT_GROUPS.map((group) => ({
  ...group,
  items: PROJECTS.map((project, index) => ({ project, index })).filter(({ project }) => project.group === group.id),
}));

const ProjectsGrid = forwardRef<ProjectsGridHandle, Props>(function ProjectsGrid({ shown, awayId, onOpen }, ref) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const cardOf = (index: number) => buttonRefs.current[index]?.querySelector<HTMLElement>(".pjg-card") ?? null;

  useImperativeHandle(ref, () => ({
    rectOf: (index) => cardOf(index)?.getBoundingClientRect() ?? null,
    focus: (index) => buttonRefs.current[index]?.focus({ preventScroll: true }),
  }));

  useEffect(() => {
    const root = rootRef.current;
    const reel = root?.closest<HTMLElement>(".pj-reel");
    if (!root || !reel) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    // ---- room for the row of small things under the covers ----
    // The grid runs the whole height of the screen and scrolls under that row,
    // so it keeps clear of it by however tall the row is just now.
    const under = reel.querySelector<HTMLElement>(".pj-under");
    const clear = () => {
      if (!under) return;
      const foot = reel.getBoundingClientRect().bottom - under.getBoundingClientRect().top;
      root.style.setProperty("--pjg-foot", `${Math.max(0, foot).toFixed(1)}px`);
    };
    const resize = new ResizeObserver(clear);
    if (under) resize.observe(under);
    resize.observe(reel);
    clear();

    // ---- the wheel ----
    // The reel takes every push of the wheel on this screen to move its covers.
    // Over the grid the wheel scrolls the grid, so it stops here.
    const onWheel = (event: WheelEvent) => event.stopPropagation();

    // ---- the mouse over a cover ----
    // The reel's own "Open", borrowed while the grid is the view.
    const cue = reel.querySelector<HTMLElement>(".pj-open-cue");
    const cueX = cue ? gsap.quickTo(cue, "x", { duration: 0.2, ease: "power3.out" }) : null;
    const cueY = cue ? gsap.quickTo(cue, "y", { duration: 0.2, ease: "power3.out" }) : null;
    let cueOut = false;
    // the cover leaning toward the mouse, if one is
    let leaning: HTMLElement | null = null;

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
      if (!cueOut) return;
      cueOut = false;
      delete reel.dataset.openPress;
      delete reel.dataset.openCue;
    };
    const relax = (quick = false) => {
      const button = leaning;
      if (!button) return;
      leaning = null;
      delete button.dataset.lean;
      const tilt = button.querySelector<HTMLElement>(".pjg-tilt");
      if (tilt) gsap.to(tilt, { rotationX: 0, rotationY: 0, duration: quick ? 0.11 : 0.5, ease: quick ? "power2.out" : "power3.out", overwrite: true });
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const button = event.target instanceof Element ? event.target.closest<HTMLElement>(".pjg-open") : null;
      if (!button) {
        hideCue();
        relax();
        return;
      }
      showCue(event);
      // held down, the "Open" stays under the mouse but the cover stays flat
      if (event.buttons || reduce.matches) {
        relax();
        return;
      }
      const card = button.querySelector<HTMLElement>(".pjg-card");
      if (!card) return;
      const box = card.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
      const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
      if (leaning !== button) {
        relax();
        leaning = button;
        button.dataset.lean = "true";
      }
      // the highlight is a disc that is moved under the mouse, not repainted
      const light = button.querySelector<HTMLElement>(".pjg-light");
      if (light) light.style.transform = `translate3d(${(x * box.width).toFixed(1)}px, ${(y * box.height).toFixed(1)}px, 0) scale(4)`;
      const tilt = button.querySelector<HTMLElement>(".pjg-tilt");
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
    const onPointerDown = () => {
      if (cueOut) reel.dataset.openPress = "true";
      relax(true);
    };
    const onPointerUp = () => {
      if (cueOut) delete reel.dataset.openPress;
    };
    const onLeave = () => {
      hideCue();
      relax();
    };

    root.addEventListener("wheel", onWheel, { passive: true });
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointerup", onPointerUp);
    root.addEventListener("pointercancel", onPointerUp);
    // the press has landed: the case study opens, and the "Open" has done its job
    root.addEventListener("click", onLeave);

    return () => {
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("pointercancel", onPointerUp);
      root.removeEventListener("click", onLeave);
      resize.disconnect();
      hideCue();
      root.querySelectorAll(".pjg-tilt").forEach((tilt) => gsap.killTweensOf(tilt));
    };
  }, []);

  // Each time the grid is shown it starts from its top.
  useEffect(() => {
    if (shown && rootRef.current) rootRef.current.scrollTop = 0;
  }, [shown]);

  return (
    <div ref={rootRef} className="pjg" data-on={shown || undefined} inert={!shown}>
      <div className="pjg-in">
        {GROUPS.map((group) => (
          <section key={group.id} className="pjg-group" aria-labelledby={`pjg-${group.id}`}>
            <header className="pjg-head">
              <h2 id={`pjg-${group.id}`} className="xp-mono">
                {group.label}
              </h2>
              <span className="xp-mono" aria-hidden="true">
                {String(group.items.length).padStart(2, "0")}
              </span>
            </header>
            <ul className="pjg-row" role="list" style={{ "--pjg-cols": group.items.length } as CSSProperties}>
              {group.items.map(({ project, index }) => (
                <li key={project.id} className="pjg-item" style={{ "--pjg-i": index } as CSSProperties}>
                  <button
                    ref={(el) => {
                      buttonRefs.current[index] = el;
                    }}
                    type="button"
                    className="pjg-open"
                    style={{ "--pj-color": project.color } as CSSProperties}
                    onClick={() => onOpen(index, cardOf(index)?.getBoundingClientRect() ?? null)}
                  >
                    <span className="pjg-card" data-away={awayId === project.id || undefined}>
                      <span className="pjg-tilt">
                        <span className="pjg-face">
                          <span className="pjg-light" />
                        </span>
                        <span className="pjg-art" data-matte={isMatte(project.cover) || undefined}>
                          {/* the same sizes as the reel's cover and the open project's, so all
                              three are the one file, already on the screen */}
                          <ProjectArt art={project.cover} sizes={COVER_SIZES} decorative />
                        </span>
                      </span>
                    </span>
                    <span className="pjg-name">{project.title}</span>
                    <span className="pjg-line">{project.description}</span>
                    <span className="xp-mono pjg-topic">{project.topic}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
});

export default ProjectsGrid;
