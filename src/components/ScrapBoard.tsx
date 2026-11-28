"use client";

import { motion, useMotionValue, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { STICKERS } from "@/lib/stickers";
import Sticker from "./Sticker";

const BOIL_MS = 170; // about six redraws a second

type View = {
  w: number;
  h: number;
  tall: boolean;
  scale: number;
  stickerSize: number;
  board: [number, number];
};

// Landscape screens use the `wide` sticker layout, portrait ones the `tall`
// layout; both are scaled to the window so the stickers stay clear of the portrait.
function measure(): View {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const tall = w < 760 || w < h * 0.9;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const scale = tall ? clamp(Math.min(w / 375, h / 812), 0.85, 1.6) : clamp(w / 1440, 0.6, 1.15);
  return {
    w,
    h,
    tall,
    scale,
    // the crayon drawings keep some empty margin inside their square, hence the generous size
    stickerSize: (tall ? 100 : 168) * scale,
    board: tall ? [1100 * scale, 1600 * scale] : [2500 * scale, 1750 * scale],
  };
}

/*
  The scrapbook page: a sheet of black paper bigger than the window. Drag the
  paper to look around; drag a sticker to move it. Whatever is passed as
  children (the name and portrait) sits at the centre of the sheet.

  It also runs the "boil": a timer steps data-boil 0 → 1 → 2 on the frame, and
  CSS swaps every `.boil` element to the matching crayon filter.
*/
export default function ScrapBoard({ children }: { children: ReactNode }) {
  const frame = useRef<HTMLElement>(null);
  const boardX = useMotionValue(0);
  const boardY = useMotionValue(0);
  const still = useReducedMotion() ?? false;
  const [view, setView] = useState<View | null>(null);
  const [explored, setExplored] = useState(false);
  const z = useRef(1);

  useEffect(() => {
    const update = () => setView(measure());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (still) return;
    let i = 0;
    const id = window.setInterval(() => {
      if (document.hidden || !frame.current) return;
      i = (i + 1) % 3;
      frame.current.dataset.boil = String(i);
    }, BOIL_MS);
    return () => window.clearInterval(id);
  }, [still]);

  const [bw, bh] = view?.board ?? [0, 0];
  const maxX = view ? Math.max(0, (bw - view.w) / 2) : 0;
  const maxY = view ? Math.max(0, (bh - view.h) / 2) : 0;

  return (
    <main ref={frame} data-boil="0" className="fixed inset-0 z-10 touch-none overflow-hidden select-none">
      <motion.div
        className="absolute top-1/2 left-1/2 cursor-grab active:cursor-grabbing"
        style={{
          x: boardX,
          y: boardY,
          // before the first measure the sheet is simply the window
          width: view ? bw : "100vw",
          height: view ? bh : "100dvh",
          marginLeft: view ? -bw / 2 : "-50vw",
          marginTop: view ? -bh / 2 : "-50dvh",
        }}
        drag={view ? true : false}
        dragConstraints={{ left: -maxX, right: maxX, top: -maxY, bottom: maxY }}
        dragElastic={0.1}
        dragTransition={{ power: 0.25, timeConstant: 260 }}
        onDragStart={() => setExplored(true)}
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-[clamp(0.25rem,2vh,1.25rem)]">
          {children}
        </div>

        {view &&
          STICKERS.map((sticker, i) => {
            const [x, y] = view.tall ? sticker.tall : sticker.wide;
            return (
              <Sticker
                key={sticker.id}
                sticker={sticker}
                index={i}
                position={[x * view.scale, y * view.scale]}
                size={view.stickerSize * (sticker.size ?? 1)}
                boardX={boardX}
                boardY={boardY}
                still={still}
                nextZ={() => ++z.current}
                onGrab={() => setExplored(true)}
              />
            );
          })}
      </motion.div>

      <p className={`board-hint${explored ? " is-done" : ""}`} aria-hidden="true">
        <svg viewBox="0 0 24 24" className="board-hint-icon">
          <path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" />
        </svg>
        drag around, pick things up
      </p>
    </main>
  );
}
