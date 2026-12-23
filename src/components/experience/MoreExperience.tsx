"use client";

import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import { MORE_EXPERIENCES } from "@/lib/experiences";
import RichText from "./RichText";

/*
  "More experience": a deck of four colour cards in one row, overlapping a
  little. One card is always open and wide, with the place, the role, the
  description and the dates on it. The other three are slim and a little
  tilted, and show only the role. Pointing at a slim card, tapping it or
  reaching it with the keyboard slides it open and closes the one that was
  open, so there is never a moment with none open.

  On a phone the deck turns on its side: a stack of bands, each with its role,
  and the open one drops its description down.

  Each card is a real button. A closed card's details are `inert`, so the
  keyboard and screen readers skip them until the card is open.
*/

// the small shape on each card, echoing the shapes between the classes in Education
const SHAPES = ["dot", "diamond", "pill", "star"] as const;
type ShapeKind = (typeof SHAPES)[number];

// how far each slim card leans, in degrees
const TILTS = [-1.2, 0.9, -0.8, 1.1];

function Shape({ kind }: { kind: ShapeKind }) {
  if (kind === "star") {
    return (
      <svg className="xp-deck-shape xp-deck-shape--star" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
      </svg>
    );
  }
  return <span className={`xp-deck-shape xp-deck-shape--${kind}`} aria-hidden="true" />;
}

export default function MoreExperience() {
  const [openId, setOpenId] = useState<string>(MORE_EXPERIENCES[0].id);
  // where the mouse last was. When a card slides open the others move, and a
  // card can land under a mouse that has not moved; that must not open it.
  const lastPoint = useRef({ x: -1, y: -1 });

  return (
    <section className="xp-other" aria-labelledby="xp-more-title">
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
                  if (event.clientX === last.x && event.clientY === last.y) return;
                  lastPoint.current = { x: event.clientX, y: event.clientY };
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
                      <Shape kind={shape} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
