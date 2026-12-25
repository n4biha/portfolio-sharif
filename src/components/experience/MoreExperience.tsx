"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { MORE_EXPERIENCES } from "@/lib/experiences";
import RichText from "./RichText";
import { cardToReopen, markLeftFromDeck } from "./deckReturn";

/*
  "More experience": a deck of four colour cards in one row, overlapping a
  little. One card is always open and wide, with the place, the role, the
  description and the dates on it. The other three are slim and a little
  tilted, and show only the role. Pointing at a slim card, tapping it or
  reaching it with the keyboard slides it open and closes the one that was
  open, so there is never a moment with none open.

  On a laptop the deck holds still mid-screen while the page is scrolled,
  and the scroll opens the cards one after another, first to last; then the
  page moves on. (The holding still is experience.css: the deck is sticky, and
  an empty track after it is the scrolling the cards take up.) Pointing at a
  card still opens it, but not while the page is moving.

  On a phone the deck turns on its side: a stack of bands, each with its role,
  and the open one drops its description down.

  Each card is a real button. A closed card's details are `inert`, so the
  keyboard and screen readers skip them until the card is open.

  A card can carry one link at its foot, beside the dates: out to another site
  in a new tab (the podcast on Spotify), or to a page of this site (the
  research poster). Being in the details, it too is out of reach until its
  card is open.
*/

// the small shape on each card, echoing the shapes between the classes in Education
const SHAPES = ["dot", "diamond", "pill", "star"] as const;
type ShapeKind = (typeof SHAPES)[number];

// how far each slim card leans, in degrees
const TILTS = [-1.2, 0.9, -0.8, 1.1];

function Shape({ kind }: { kind: ShapeKind }) {
  if (kind === "star") {
    return (
      <svg
        className="xp-deck-shape xp-deck-shape--star"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
      </svg>
    );
  }
  return (
    <span
      className={`xp-deck-shape xp-deck-shape--${kind}`}
      aria-hidden="true"
    />
  );
}

export default function MoreExperience() {
  const [openId, setOpenId] = useState<string>(MORE_EXPERIENCES[0].id);
  // where the mouse last was. When a card slides open the others move, and a
  // card can land under a mouse that has not moved; that must not open it.
  const lastPoint = useRef({ x: -1, y: -1 });
  const section = useRef<HTMLElement>(null);
  // when the page last moved: a card that slides under a still mouse because
  // the page scrolled must not open
  const scrolledAt = useRef(0);
  // the card to open again after coming back from its own page (deckReturn.ts)
  const reopen = useRef<string | null>(null);

  // the scroll opens the cards in turn while the deck is held still
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const held = window.matchMedia(
      "(min-width: 761px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)",
    );
    const last = MORE_EXPERIENCES.length - 1;
    let frame = 0;
    let shown = -1;
    // Back from a card's own page (the research poster): that card is open
    // again. The page is put back where it was a moment later, and that
    // scroll must not open a different card, so for a short while the scroll
    // is only noted.
    reopen.current = reopen.current ?? cardToReopen();
    const back = MORE_EXPERIENCES.find((item) => item.id === reopen.current);
    const settleUntil = back ? performance.now() + 1500 : 0;
    if (back) setOpenId(back.id);
    const read = () => {
      frame = 0;
      if (!held.matches) return;
      const pin = el.querySelector<HTMLElement>(".xp-other-pin");
      const track = el.querySelector<HTMLElement>(".xp-other-track");
      if (!pin || !track || !track.offsetHeight) return;
      // how far the page has scrolled since the deck came to rest
      const scrolled =
        (parseFloat(getComputedStyle(pin).top) || 0) -
        el.getBoundingClientRect().top;
      const index = Math.max(
        0,
        Math.min(
          last,
          // equal shares of the track: rounding to the nearest card would
          // leave the first one open for only half as long as the others
          Math.floor(scrolled / (track.offsetHeight / (last + 1))),
        ),
      );
      if (index === shown) return;
      // the first reading only notes where the page is; after that each step opens its card
      if (performance.now() < settleUntil) {
        shown = index;
        return;
      }
      if (shown !== -1 || index > 0) setOpenId(MORE_EXPERIENCES[index].id);
      shown = index;
    };
    const onScroll = () => {
      scrolledAt.current = performance.now();
      if (!frame) frame = requestAnimationFrame(read);
    };
    // remembered after the cards have had their say (see onPointerMove below)
    const onMove = (event: PointerEvent) => {
      lastPoint.current = { x: event.clientX, y: event.clientY };
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    read();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <section ref={section} className="xp-other" aria-labelledby="xp-more-title">
      <div className="xp-other-pin">
        <h2 id="xp-more-title" tabIndex={-1}>
          More experience
        </h2>
        <div className="xp-deck-wrap">
          <div className="xp-deck-row">
            {MORE_EXPERIENCES.map((item, index) => {
              const open = item.id === openId;
              const shape = SHAPES[index % SHAPES.length];
              return (
                <div
                  key={item.id}
                  className="xp-deck-card"
                  data-open={open ? "" : undefined}
                  style={
                    {
                      "--xp-detail": item.accent,
                      "--xp-deck-tilt": `${TILTS[index % TILTS.length]}deg`,
                      "--xp-deck-z": index + 1,
                    } as CSSProperties
                  }
                  // pointing opens a card, but only with a real pointer that has
                  // really moved: a finger opens it by tapping
                  onPointerMove={(event) => {
                    if (event.pointerType !== "mouse") return;
                    const last = lastPoint.current;
                    if (event.clientX === last.x && event.clientY === last.y)
                      return;
                    lastPoint.current = { x: event.clientX, y: event.clientY };
                    if (performance.now() - scrolledAt.current < 250) return;
                    if (!open) setOpenId(item.id);
                  }}
                >
                  <button
                    type="button"
                    id={`xp-more-${item.id}-row`}
                    className="xp-deck-tab"
                    aria-expanded={open}
                    aria-controls={`xp-more-${item.id}`}
                    onClick={() => setOpenId(item.id)}
                    onFocus={() => setOpenId(item.id)}
                  >
                    <span className="xp-deck-tab-name">{item.role}</span>
                    <Shape kind={shape} />
                  </button>
                  <div
                    className="xp-deck-panel"
                    id={`xp-more-${item.id}`}
                    role="region"
                    aria-labelledby={`xp-more-${item.id}-row`}
                    inert={!open}
                  >
                    <div className="xp-deck-face">
                      <p className="xp-deck-place">{item.company}</p>
                      {/* the button already says the role, so this copy is for the eye only */}
                      <p className="xp-deck-role" aria-hidden="true">
                        {item.role}
                      </p>
                      <p className="xp-deck-text">
                        <RichText pieces={item.description} />
                      </p>
                      <div className="xp-deck-foot">
                        <time dateTime={item.dateTime}>{item.date}</time>
                        {item.link &&
                          (item.link.external ? (
                            <a
                              className="xp-deck-link"
                              href={item.link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {item.link.label}
                              <span aria-hidden="true">{"\u00a0↗"}</span>
                              <span className="sr-only"> (opens in a new tab)</span>
                            </a>
                          ) : (
                            // the page it opens closes back to this spot: see deckReturn.ts
                            <Link
                              className="xp-deck-link"
                              href={item.link.href}
                              onClick={() => markLeftFromDeck(item.id)}
                            >
                              {item.link.label}
                              <span aria-hidden="true">{"\u00a0→"}</span>
                            </Link>
                          ))}
                        <Shape kind={shape} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {/* the scrolling the cards take up while the deck is held still */}
      <div className="xp-other-track" aria-hidden="true" />
    </section>
  );
}
