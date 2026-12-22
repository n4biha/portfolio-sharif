"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import gsap from "gsap";
import type { Chapter, ProjectCase as Project } from "@/lib/projectCases";
import ProjectArt, { isMatte, ratioOf } from "./ProjectArt";

/*
  An open project: a page of its own, in the project's colour with near-black
  words, that lies over the reel and scrolls.

   1. The cover, fitted whole into the screen, with "Projects" (back) in the
      margin above it and the chapter names along the bottom. The picture sits
      straight on the page: the page is the card's colour.
   2. A few lines on what the project is.
   3. The chapters. On a wide screen they sit side by side and the section
      holds still while a normal scroll moves them sideways, then lets go and
      the page scrolls on. On a phone, and with reduced motion, the same
      chapters are simply stacked.
   4. Outcomes, anything to watch or open, and the next project.

  ARRIVING. When it was opened from the reel it is given the spot the cover
  had there (`origin`). The big cover starts at exactly that spot and size and
  grows into place, and the card's colour spreads out from the same spot until
  it fills the screen. Opened any other way it fades in.

  LEAVING (`close`, called by ProjectsReel). At the top of the page the colour
  draws back in to the cover's spot in the reel and the cover shrinks with it.
  Further down, the page fades away and the reel is there underneath.
*/

export type ProjectCaseHandle = { close: () => void };

type Props = {
  project: Project;
  index: number;
  next: Project;
  origin: DOMRect | null;
  getOrigin: () => DOMRect | null;
  onBack: () => void;
  onNext: (id: string) => void;
  onFading: () => void;
  onClosed: () => void;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const two = (n: number) => String(n).padStart(2, "0");
// The sheet of colour behind an open project is a little larger than the
// screen (projects.css). To start it as the card it is squeezed onto the
// cover's spot in the reel, and its corners are rounded by as much as makes
// them the card's own corners there. It then only ever moves and grows, which
// the browser does without repainting anything; at full size its corners are
// off the screen.
const squeezeTo = (spot: DOMRect, sheet: DOMRect) => ({
  x: spot.left - sheet.left,
  y: spot.top - sheet.top,
  scaleX: spot.width / sheet.width,
  scaleY: spot.height / sheet.height,
  transformOrigin: "0 0",
});
const cornersFor = (spot: DOMRect, sheet: DOMRect) => {
  const corner = spot.width * 0.022;
  return `${((corner * sheet.width) / spot.width).toFixed(2)}px / ${((corner * sheet.height) / spot.height).toFixed(2)}px`;
};
const FULL_SIZE = { x: 0, y: 0, scaleX: 1, scaleY: 1 };
// Changing the corners repaints the whole sheet, so they are written only when
// they differ: closing over the spot it opened from repaints nothing.
const roundSheet = (sheet: HTMLElement, corners: string) => {
  if (sheet.dataset.corners === corners) return;
  sheet.dataset.corners = corners;
  sheet.style.borderRadius = corners;
};

function ChapterSideView({ chapter }: { chapter: Chapter }) {
  const side = chapter.side;
  if (!side) return null;

  if (side.kind === "figure") {
    return (
      <figure className="pj-side pj-side-figure" style={{ "--pj-art-ratio": String(ratioOf(side.art)) } as CSSProperties}>
        <div className="pj-side-art">
          <ProjectArt art={side.art} sizes="(max-width: 860px) 92vw, 50vw" />
        </div>
        {side.note && <figcaption className="xp-mono">{side.note}</figcaption>}
      </figure>
    );
  }

  if (side.kind === "fact") {
    return (
      <p className="pj-side pj-side-fact" style={{ "--pj-chars": String(side.value.length) } as CSSProperties}>
        <strong>{side.value}</strong>
        <span>{side.label}</span>
      </p>
    );
  }

  return (
    <div className="pj-side pj-side-stack">
      <p className="xp-mono">Built with</p>
      <ul>
        {side.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

const ProjectCase = forwardRef<ProjectCaseHandle, Props>(function ProjectCase(
  { project, index, next, origin, getOrigin, onBack, onNext, onFading, onClosed },
  ref,
) {
  const rootRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const faceRef = useRef<HTMLSpanElement>(null);
  const chaptersRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLElement>(null);
  const panelRefs = useRef<(HTMLElement | null)[]>([]);
  const closingRef = useRef(false);
  // How the sideways section is laid out right now, filled in by the effect
  // below: `stops` is how far along each chapter starts.
  const pinState = useRef({ pinned: false, travel: 0, stops: [] as number[] });
  const [chapter, setChapter] = useState(0);

  const count = project.chapters.length;

  // ---------- arriving ----------
  useLayoutEffect(() => {
    const root = rootRef.current;
    const hero = heroRef.current;
    const bg = bgRef.current;
    if (!root || !hero || !bg) return;
    root.focus({ preventScroll: true });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rest = root.querySelectorAll("[data-rest]");
    if (!origin) {
      gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power2.out", clearProps: "opacity" });
      return () => {
        gsap.killTweensOf(root);
        gsap.set(root, { clearProps: "opacity" });
      };
    }
    const final = hero.getBoundingClientRect();
    // While the cover grows, only the first screen is drawn. Everything below
    // it (pictures to decode, a long page to paint) waits until the cover has
    // landed, so none of that work lands in the middle of the move.
    root.setAttribute("data-arriving", "");
    gsap.fromTo(
      hero,
      { x: origin.left - final.left, y: origin.top - final.top, scale: origin.width / final.width, transformOrigin: "0 0" },
      { x: 0, y: 0, scale: 1, duration: 0.95, ease: "power3.inOut", clearProps: "transform", onComplete: () => root.removeAttribute("data-arriving") },
    );
    // The card's colour spreads from the card to the whole screen. The card's
    // lit face melts into it at the very start, while the two still match, so
    // there is only ever one edge on the screen.
    const sheet = bg.getBoundingClientRect();
    roundSheet(bg, cornersFor(origin, sheet));
    gsap.fromTo(bg, squeezeTo(origin, sheet), { ...FULL_SIZE, duration: 0.95, ease: "power3.inOut", clearProps: "transform" });
    const face = faceRef.current;
    if (face) gsap.fromTo(face, { opacity: 1 }, { opacity: 0, duration: 0.24, ease: "power1.out", clearProps: "opacity" });
    gsap.fromTo(
      rest,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.6, delay: 0.55, stagger: 0.07, ease: "power2.out", clearProps: "opacity,transform" },
    );
    // put everything back where it rests, so a second run measures a still page
    return () => {
      root.removeAttribute("data-arriving");
      gsap.killTweensOf([hero, bg, face, ...rest]);
      gsap.set(hero, { clearProps: "transform" });
      gsap.set(bg, { clearProps: "transform" });
      if (face) gsap.set(face, { clearProps: "opacity" });
      gsap.set([...rest], { clearProps: "opacity,transform" });
    };
    // only as it opens: `origin` is where the cover was at that moment
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- leaving ----------
  useImperativeHandle(ref, () => ({
    close() {
      const root = rootRef.current;
      const hero = heroRef.current;
      const bg = bgRef.current;
      if (closingRef.current) return;
      closingRef.current = true;
      if (!root || !hero || !bg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        onClosed();
        return;
      }
      root.style.overflow = "hidden";
      root.style.pointerEvents = "none";
      const spot = root.scrollTop < 24 ? getOrigin() : null;
      if (!spot) {
        // scrolled down the page: fade away over the reel
        onFading();
        gsap.to(root, { opacity: 0, duration: 0.38, ease: "power1.in", onComplete: onClosed });
        return;
      }
      root.scrollTop = 0;
      const from = hero.getBoundingClientRect();
      gsap.to(root.querySelectorAll("[data-rest]"), { opacity: 0, duration: 0.2, overwrite: true });
      // the colour draws back in to the card's spot, and the card's face
      // returns at the very end, once the two match again
      gsap.set(bg, { clearProps: "transform" });
      const sheet = bg.getBoundingClientRect();
      roundSheet(bg, cornersFor(spot, sheet));
      gsap.to(bg, { ...squeezeTo(spot, sheet), duration: 0.8, ease: "power3.inOut", overwrite: true });
      if (faceRef.current) gsap.to(faceRef.current, { opacity: 1, duration: 0.24, delay: 0.56, ease: "power1.in", overwrite: true });
      gsap.to(hero, {
        x: spot.left - from.left,
        y: spot.top - from.top,
        scale: spot.width / from.width,
        transformOrigin: "0 0",
        duration: 0.8,
        ease: "power3.inOut",
        overwrite: true,
        onComplete: onClosed,
      });
    },
  }));

  // ---------- the chapters, side by side ----------
  useEffect(() => {
    const root = rootRef.current;
    const section = chaptersRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    if (!root || !section || !pin || !track) return;

    const wide = window.matchMedia("(min-width: 861px) and (prefers-reduced-motion: no-preference)");
    let shown = 0;

    const onScroll = () => {
      const { pinned, travel, stops } = pinState.current;
      if (!pinned) return;
      const progress = travel ? clamp((root.scrollTop - section.offsetTop) / travel, 0, 1) : 0;
      const along = progress * travel;
      track.style.transform = `translate3d(${-along}px, 0, 0)`;
      meterRef.current?.style.setProperty("transform", `scaleX(${progress})`);
      // the chapter that fills most of the screen: the last one that has come
      // at least 40% of the way in
      const reach = along + pin.clientWidth * 0.4;
      const nearest = Math.max(0, stops.findLastIndex((stop) => stop <= reach));
      if (nearest !== shown) {
        shown = nearest;
        setChapter(nearest);
      }
    };

    // Side by side only on a wide screen with motion allowed and more than one
    // chapter. The section is made as tall as the sideways distance, so one
    // pixel of scroll moves the chapters one pixel.
    const layout = () => {
      const pinned = wide.matches && count > 1;
      section.toggleAttribute("data-pinned", pinned);
      if (!pinned) {
        pinState.current = { pinned: false, travel: 0, stops: [] };
        section.style.height = "";
        track.style.transform = "";
        return;
      }
      const travel = Math.max(0, track.offsetWidth - pin.clientWidth);
      const first = panelRefs.current[0]?.offsetLeft ?? 0;
      const stops = panelRefs.current.slice(0, count).map((panel) => Math.min(travel, (panel?.offsetLeft ?? first) - first));
      pinState.current = { pinned: true, travel, stops };
      section.style.height = `${pin.offsetHeight + travel}px`;
      onScroll();
    };

    root.addEventListener("scroll", onScroll, { passive: true });
    wide.addEventListener("change", layout);
    const resize = new ResizeObserver(layout);
    resize.observe(pin);
    layout();

    return () => {
      root.removeEventListener("scroll", onScroll);
      wide.removeEventListener("change", layout);
      resize.disconnect();
    };
  }, [count]);

  // A chapter's name, pressed: scroll to where that chapter is in view.
  const goToChapter = useCallback(
    (to: number) => {
      const root = rootRef.current;
      const section = chaptersRef.current;
      if (!root || !section) return;
      const smooth = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      const { pinned, stops } = pinState.current;
      if (pinned) {
        root.scrollTo({ top: section.offsetTop + (stops[to] ?? 0), behavior: smooth });
      } else {
        panelRefs.current[to]?.scrollIntoView({ behavior: smooth, block: "start" });
      }
    },
    [],
  );

  const hasAfter = project.outcomes.length > 0 || project.links.length > 0 || Boolean(project.note);

  return (
    <article
      ref={rootRef}
      className="pj-case"
      tabIndex={-1}
      aria-labelledby="pj-case-title"
      style={{ "--pj-paper": project.color } as CSSProperties}
    >
      <div ref={bgRef} className="pj-case-bg" aria-hidden="true" />

      <header className="pj-case-bar" data-rest>
        <button type="button" className="pj-back" onClick={onBack} aria-label="Back to Projects">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M16.5 10h-13m4.5-4.5L3.5 10l4.5 4.5" />
          </svg>
          <span>Projects</span>
        </button>
        <p className="xp-mono pj-case-place" aria-hidden="true">
          {two(index + 1)} · {project.topic}
        </p>
      </header>

      {/* first screen: the cover, whole */}
      <section className="pj-hero">
        <div className="pj-hero-stage">
          <div ref={heroRef} className="pj-hero-cover">
            <span ref={faceRef} className="pj-hero-face" />
            <span className="pj-card-art" data-matte={isMatte(project.cover) || undefined}>
              <ProjectArt art={project.cover} sizes="100vw" eager />
            </span>
          </div>
        </div>
        <div className="pj-hero-strip" data-rest>
          <div>
            <p className="xp-mono pj-scroll">
              Scroll <span aria-hidden="true">↓</span>
            </p>
            <h1 id="pj-case-title">{project.title}</h1>
          </div>
          <nav className="pj-hero-chapters" aria-label={`${project.title} chapters`}>
            {project.chapters.map((item, i) => (
              <button key={item.label} type="button" className="xp-mono" onClick={() => goToChapter(i)}>
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </section>

      {/* what it is */}
      <section className="pj-intro">
        <p className="pj-summary">{project.summary}</p>
        <dl className="pj-facts">
          <div>
            <dt className="xp-mono">Focus</dt>
            <dd>{project.topic}</dd>
          </div>
          {project.year && (
            <div>
              <dt className="xp-mono">Year</dt>
              <dd>{project.year}</dd>
            </div>
          )}
          <div>
            <dt className="xp-mono">Status</dt>
            <dd>{project.status}</dd>
          </div>
        </dl>
      </section>

      {/* the chapters */}
      <section ref={chaptersRef} className="pj-chapters" aria-label="Chapters">
        <div ref={pinRef} className="pj-pin">
          <div className="pj-pin-head">
            <nav className="pj-tabs" aria-label="Go to a chapter">
              {project.chapters.map((item, i) => (
                <button
                  key={item.label}
                  type="button"
                  className="xp-mono"
                  aria-current={i === chapter ? "step" : undefined}
                  onClick={() => goToChapter(i)}
                >
                  {item.label}
                </button>
              ))}
            </nav>
            <p className="xp-mono pj-pin-count" aria-hidden="true">
              {two(chapter + 1)} / {two(count)}
            </p>
            <span className="pj-meter" aria-hidden="true">
              <i ref={meterRef} />
            </span>
          </div>

          <div ref={trackRef} className="pj-track">
            {project.chapters.map((item, i) => (
              <section
                key={item.label}
                ref={(el) => {
                  panelRefs.current[i] = el;
                }}
                className="pj-panel"
                data-side={item.side?.kind ?? "none"}
                aria-labelledby={`pj-chapter-${i}`}
              >
                <div className="pj-panel-words">
                  <p className="xp-mono pj-panel-label">
                    <b>{two(i + 1)}</b> {item.label}
                  </p>
                  <h2 id={`pj-chapter-${i}`}>{item.heading}</h2>
                  {item.body.map((paragraph) => (
                    <p key={paragraph} className="pj-panel-text">
                      {paragraph}
                    </p>
                  ))}
                  {item.flow && (
                    <ol className="xp-mono pj-flow">
                      {item.flow.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  )}
                </div>
                <ChapterSideView chapter={item} />
              </section>
            ))}
          </div>
        </div>
      </section>

      {/* what came of it */}
      <section className="pj-after">
        {hasAfter && (
          <div className="pj-outcomes">
            <h2 className="xp-mono">Outcomes and materials</h2>
            {project.outcomes.length > 0 && (
              <dl>
                {project.outcomes.map((outcome) => (
                  <div key={outcome.label}>
                    <dt>{outcome.label}</dt>
                    <dd>{outcome.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {project.note && <p className="pj-note">{project.note}</p>}
            {project.links.length > 0 && (
              <p className="pj-links">
                {project.links.map((link) => (
                  <a key={link.href} className="xp-mono" href={link.href} target="_blank" rel="noopener noreferrer">
                    {link.label} <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </p>
            )}
          </div>
        )}

        <div className="pj-onward">
          <button type="button" className="pj-next" onClick={() => onNext(next.id)}>
            <span className="xp-mono">Next project</span>
            <strong>
              {next.title}
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M3.5 10h13m-4.5-4.5 4.5 4.5-4.5 4.5" />
              </svg>
            </strong>
          </button>
          <button type="button" className="xp-mono pj-back-low" onClick={onBack}>
            <span aria-hidden="true">←</span> Back to Projects
          </button>
        </div>
      </section>
    </article>
  );
});

export default ProjectCase;
