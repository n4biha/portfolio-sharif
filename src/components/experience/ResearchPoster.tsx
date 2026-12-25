"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import Image from "next/image";

/*
  The research poster, on its own page.

  It first shows whole, fitted to the page's width. Pressing it opens it at
  reading size over the whole screen under the bar: it can then be moved about
  by dragging with a mouse, by scrolling, or with a finger, and pressing it
  again (or Escape) fits it back. The spot that was pressed stays under the
  pointer as it opens, so pressing a panel opens on that panel.

  There is one picture: the browser is told how wide it is drawn (`sizes`) and
  fetches a sharper copy only when the poster is opened.
*/

const POSTER = {
  src: "/research/usc-yrp-research-poster-2024.jpg",
  width: 4200,
  height: 3600,
  alt: "Research poster: Investigating Neuronal-Specific Requirements of Eukaryotic Ribonucleases in Drosophila, by Nabiha Sharif, Lauryn A. Higginson and Derrick J. Morton. Its panels are the introduction, the research question, the fly-genetics methods, results on survival, movement and brain structure, an RNA sequencing analysis with a PCA plot, a volcano plot and gene ontology charts, and the conclusions.",
};

// how far the mouse may move between press and release and still count as a click
const CLICK_SLOP = 5;

export default function ResearchPoster() {
  const [open, setOpen] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  // where on the poster it was pressed (0 to 1 each way) and where on the
  // screen, so the same spot can be put back under the pointer once it is open
  const aim = useRef<{ fx: number; fy: number; x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);

  // Open: the page behind stops scrolling, and the pressed spot is brought
  // under the pointer.
  useLayoutEffect(() => {
    if (!open) return;
    const box = view.current;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    if (box && aim.current) {
      const { fx, fy, x, y } = aim.current;
      const frame = box.getBoundingClientRect();
      box.scrollLeft = fx * box.scrollWidth - (x - frame.left);
      box.scrollTop = fy * box.scrollHeight - (y - frame.top);
    }
    return () => {
      root.style.overflow = before;
    };
  }, [open]);

  // Escape fits the poster back, and the bar's own Escape (close the page)
  // is kept for when it is already fitted. This listens first, on the way
  // down, and marks the key as dealt with.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open]);

  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    // the end of a drag is not a click
    if (drag.current?.moved) {
      drag.current = null;
      return;
    }
    drag.current = null;
    if (open) {
      setOpen(false);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    // pressed with the keyboard (no pointer position): open at the top left
    const byPointer = event.detail > 0;
    aim.current = byPointer
      ? {
          fx: (event.clientX - rect.left) / rect.width,
          fy: (event.clientY - rect.top) / rect.height,
          x: event.clientX,
          y: event.clientY,
        }
      : null;
    setOpen(true);
  };

  // Dragging with a mouse moves the open poster about. A finger scrolls it
  // without help.
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!open || event.pointerType !== "mouse" || event.button !== 0) return;
    const box = event.currentTarget;
    drag.current = { x: event.clientX, y: event.clientY, left: box.scrollLeft, top: box.scrollTop, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!open || !from || event.pointerType !== "mouse" || !(event.buttons & 1)) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (!from.moved && Math.hypot(dx, dy) < CLICK_SLOP) return;
    from.moved = true;
    const box = event.currentTarget;
    box.dataset.dragging = "";
    box.scrollLeft = from.left - dx;
    box.scrollTop = from.top - dy;
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    delete event.currentTarget.dataset.dragging;
  };

  return (
    // the slot keeps the poster's place on the page while it is open over the screen
    <div className="xp-poster-slot">
      <div
        ref={view}
        className="xp-poster-view"
        data-open={open ? "" : undefined}
        // open, it is a box that scrolls both ways: let the keyboard reach it
        role={open ? "region" : undefined}
        aria-label={open ? "The research poster at reading size" : undefined}
        tabIndex={open ? 0 : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerLeave={onPointerEnd}
      >
        <button
          type="button"
          className="xp-poster-sheet"
          aria-pressed={open}
          aria-label={open ? "Fit the poster back to the page" : "Open the poster at reading size"}
          onClick={onClick}
        >
          <Image
            src={POSTER.src}
            width={POSTER.width}
            height={POSTER.height}
            alt={POSTER.alt}
            sizes={open ? "2600px" : "(max-width: 1324px) 100vw, 1200px"}
            preload
            draggable={false}
          />
        </button>
        {open && (
          <p className="xp-poster-tip" aria-hidden="true">
            <span className="xp-poster-tip-mouse">Drag to move · Click to fit back</span>
            <span className="xp-poster-tip-touch">Swipe to move · Tap to fit back</span>
          </p>
        )}
      </div>
    </div>
  );
}
