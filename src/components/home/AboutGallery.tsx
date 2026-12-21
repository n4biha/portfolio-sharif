"use client";

/*
  About Me: a full black screen with a ball of pictures that spins in place.
  It is a <dialog>, opened from the "About me" link on the home page.

  The pictures and their captions live in aboutPhotos.ts, which also says how
  to add one. The motion lives in aboutGalleryMotion.ts.
*/

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type RefObject, type SyntheticEvent } from "react";
import { mountAboutGallery, type AboutGalleryHandle } from "./aboutGalleryMotion";
import { ABOUT_INTRO, PHOTOS } from "./aboutPhotos";

// width / height for each shape
const ASPECT = { wide: 1.4, tall: 0.74, square: 1 } as const;

export default function AboutGallery({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  const viewport = useRef<HTMLDivElement>(null);
  const engine = useRef<AboutGalleryHandle | null>(null);
  // the picked picture, or null when none is
  const [active, setActive] = useState<number | null>(null);
  const picked = active === null ? null : PHOTOS[active];

  useEffect(() => {
    if (!ref.current || !viewport.current) return;
    const gallery = mountAboutGallery(ref.current, viewport.current, setActive);
    engine.current = gallery;
    return () => {
      gallery.destroy();
      engine.current = null;
    };
  }, [ref]);

  // Closing plays an exit first: the pictures fall back into the middle and the
  // black fades away, then the dialog really closes.
  const close = () => {
    const dialog = ref.current;
    if (!dialog || !dialog.open || dialog.dataset.closing) return;
    const wait = engine.current?.leave() ?? 0;
    if (!wait) {
      dialog.close();
      return;
    }
    dialog.dataset.closing = "true";
    window.setTimeout(() => {
      delete dialog.dataset.closing;
      dialog.close();
    }, wait);
  };

  // Escape asks to close too; give it the same exit.
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close();
  };

  return (
    <dialog ref={ref} className="nb-about" aria-labelledby="nb-about-title" onCancel={onCancel}>
      {/* First, so opening the dialog puts the keyboard on Close, not a picture. */}
      <header className="nb-about-header">
        <h2 id="nb-about-title">About me</h2>
        <button type="button" className="nb-about-close" aria-label="Close About me" onClick={close}>
          <span>Close</span>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </header>

      <div
        ref={viewport}
        className="nb-gallery"
        role="group"
        aria-label="Pictures. Drag, scroll or use the arrow keys to spin them."
      >
        {PHOTOS.map((photo, index) => (
          <button
            key={photo.src}
            type="button"
            data-gallery-tile
            data-aspect={ASPECT[photo.shape ?? "square"]}
            data-fit={photo.fit}
            data-current={index === active || undefined}
            className="nb-gallery-tile"
            style={{ "--tile-color": photo.color ?? "#16161a" } as CSSProperties}
            aria-label={photo.title ?? photo.alt}
            aria-pressed={index === active}
          >
            <span className="nb-gallery-pic">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(max-width: 640px) 50vw, 320px"
                draggable={false}
                style={photo.focus ? { objectPosition: photo.focus } : undefined}
              />
            </span>
          </button>
        ))}
      </div>

      <footer className="nb-about-footer">
        <div className="nb-about-caption" aria-live="polite" aria-atomic="true">
          {/* keyed, so each new set of words is a new element and rises in */}
          <div key={active ?? "intro"} className="nb-about-words">
            <h3>{picked ? (picked.title ?? picked.alt) : ABOUT_INTRO.title}</h3>
            {picked ? (
              picked.text && <p>{picked.text}</p>
            ) : (
              <p>
                <strong>{ABOUT_INTRO.lead}</strong> {ABOUT_INTRO.text}
              </p>
            )}
          </div>
        </div>
        <div className="nb-about-controls">
          <span className="nb-about-hint">Drag to spin</span>
          <div className="nb-about-arrows" role="group" aria-label="Go through the pictures">
            <button type="button" aria-label="Previous picture" onClick={() => engine.current?.step(-1)}>
              ←
            </button>
            <button type="button" aria-label="Next picture" onClick={() => engine.current?.step(1)}>
              →
            </button>
          </div>
        </div>
      </footer>
    </dialog>
  );
}
