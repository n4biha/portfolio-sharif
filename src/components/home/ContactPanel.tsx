"use client";

/*
  The Contact screen: opens over the home page from the "Contact" link, on the
  same pure black as About me. A bold line, then one row for each way to reach
  Nabiha, set like the home page's own links: small capitals between thin
  rules, a word that rolls to its colour on hover, and an arrow.

  The rows come from contactLinks.ts. Opening and closing share About me's
  styles and timing (home.css, closeSmoothly.ts).
*/

import type { CSSProperties, RefObject, SyntheticEvent } from "react";
import { closeSmoothly } from "./closeSmoothly";
import { CONTACT_INTRO, CONTACT_LINKS } from "./contactLinks";

// How long the words take to drop away before the black thins out.
const LEAVE_MS = 280;

export default function ContactPanel({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  const close = () => {
    const dialog = ref.current;
    if (!dialog) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    closeSmoothly(dialog, still ? 0 : LEAVE_MS);
  };

  // Escape asks to close too; give it the same exit.
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close();
  };

  return (
    <dialog ref={ref} className="nb-about nb-contact" aria-labelledby="nb-contact-title" onCancel={onCancel}>
      {/* first, so Close is what the keyboard lands on when this opens */}
      <header className="nb-about-header">
        <h2 id="nb-contact-title">Contact</h2>
        <button type="button" className="nb-about-close" aria-label="Close Contact" onClick={close}>
          <span>Close</span>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </header>

      <div className="nb-contact-body">
        <div className="nb-contact-words">
          <h3>{CONTACT_INTRO.title}</h3>
          <p>{CONTACT_INTRO.text}</p>
        </div>

        <ul className="nb-contact-list">
          {CONTACT_LINKS.map((link, index) => {
            const web = link.href.startsWith("http");
            return (
              <li key={link.label} style={{ "--i": index } as CSSProperties}>
                <a
                  className="nb-link nb-contact-link"
                  style={{ "--tile": link.color } as CSSProperties}
                  href={link.href}
                  target={web ? "_blank" : undefined}
                  rel={web ? "noreferrer" : undefined}
                >
                  <span className="nb-roll">
                    <span>{link.label}</span>
                    <span aria-hidden="true">{link.label}</span>
                  </span>
                  <span className="nb-contact-handle">
                    {link.handle}
                    {web && <span className="sr-only"> (opens in a new tab)</span>}
                  </span>
                  <svg className="nb-arrow" viewBox="0 0 10 10" aria-hidden="true">
                    <path d="M2 8 8 2M3.4 2H8v4.6" />
                  </svg>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </dialog>
  );
}
