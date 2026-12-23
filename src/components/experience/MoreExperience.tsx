"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import { MORE_EXPERIENCES } from "@/lib/experiences";
import RichText from "./RichText";

/*
  "More experience": four rows, each a real button with the role in big
  letters in the row's own colour and the place underneath. On hover the whole
  row fills with that colour, like a highlighter, and the words turn dark; the colour fades out slowly once the
  pointer moves on, so a sweep down the list leaves a soft trail.
  Pressing a row slides its description open underneath, inside the colour;
  pressing it again closes it, and opening another row closes the one that
  was open.

  A closed description is `inert`, so its text is skipped by the keyboard and
  by screen readers until it is opened.
*/
export default function MoreExperience() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section className="xp-other" aria-labelledby="xp-more-title">
      <h2 id="xp-more-title" tabIndex={-1}>
        More experience
      </h2>
      <div className="xp-other-list">
        {MORE_EXPERIENCES.map((item) => {
          const open = item.id === openId;
          return (
            <div
              key={item.id}
              className="xp-other-item"
              style={{ "--xp-detail": item.accent } as CSSProperties}
            >
              <button
                type="button"
                id={`xp-more-${item.id}-row`}
                className="xp-other-trigger"
                aria-expanded={open}
                aria-controls={`xp-more-${item.id}`}
                onClick={() => setOpenId(open ? null : item.id)}
              >
                <span className="xp-other-label">
                  <strong>{item.role}</strong>
                  <span>{item.company}</span>
                </span>
                <time className="xp-mono" dateTime={item.dateTime}>
                  {item.date}
                </time>
              </button>
              <div
                className="xp-other-panel"
                id={`xp-more-${item.id}`}
                role="region"
                aria-labelledby={`xp-more-${item.id}-row`}
                inert={!open}
              >
                <div className="xp-other-detail">
                  <p>
                    <RichText pieces={item.description} />
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
