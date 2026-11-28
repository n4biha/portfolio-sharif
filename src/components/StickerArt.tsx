import type { ReactNode } from "react";

/*
  Stand-in sticker drawings, in code, until the real crayon art arrives. Flat
  shapes on a 100×100 box; the crayon filter (CrayonFilters.tsx) gives them
  their wobble and grain. A sticker with an `image` in stickers.ts skips these.
*/
const CREAM = "#f3e9d8";
const BLUE = "#3f74dc";
const GOLD = "#f2b632";
const CORAL = "#ef7b6a";
const SAGE = "#8fb98a";
const STEEL = "#c3c9d4";
const INK = "#141414";

const line = { fill: "none", stroke: CREAM, strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const ART: Record<string, ReactNode> = {
  pennant: (
    <>
      <path d="M20 22 L90 47 L20 74 Z" fill={BLUE} />
      <path d="M20 33 L62 47 L20 63" {...line} stroke={GOLD} strokeWidth={5} />
      <path d="M18 10 V92" {...line} strokeWidth={6} />
    </>
  ),
  brain: (
    <>
      <path d="M50 20c-9-10-28-5-29 10-11 4-13 20-3 27-3 13 11 24 25 18 3 4 7 5 7 5z" fill={CORAL} />
      <path d="M50 20c9-10 28-5 29 10 11 4 13 20 3 27 3 13-11 24-25 18-3 4-7 5-7 5z" fill={CORAL} />
      <path d="M50 22 V78 M32 40c6-2 10 2 10 8 M30 60c6 2 12-1 12-8 M68 40c-6-2-10 2-10 8 M70 60c-6 2-12-1-12-8" {...line} strokeWidth={3.5} />
    </>
  ),
  bars: (
    <>
      <rect x="16" y="52" width="18" height="30" rx="3" fill={SAGE} />
      <rect x="41" y="36" width="18" height="46" rx="3" fill={GOLD} />
      <rect x="66" y="16" width="18" height="66" rx="3" fill={CORAL} />
      <path d="M8 88 H92" {...line} strokeWidth={5} />
    </>
  ),
  stethoscope: (
    <>
      <path d="M28 14 V40 a20 20 0 0 0 40 0 V14" {...line} strokeWidth={6} />
      <path d="M48 60 V72 a15 15 0 0 0 30 0 V62" {...line} strokeWidth={6} />
      <circle cx="78" cy="54" r="10" fill={CORAL} stroke={CREAM} strokeWidth="4" />
      <circle cx="28" cy="12" r="5" fill={SAGE} />
      <circle cx="68" cy="12" r="5" fill={SAGE} />
    </>
  ),
  mic: (
    <>
      <rect x="37" y="8" width="26" height="46" rx="13" fill={GOLD} />
      <path d="M42 24 H58 M42 34 H58" {...line} stroke={INK} strokeWidth={3} />
      <path d="M26 42 a24 24 0 0 0 48 0 M50 66 V84 M34 88 H66" {...line} strokeWidth={5} />
    </>
  ),
  hold: (
    <>
      <path d="M20 58c-6-18 8-36 28-38 20-2 36 10 34 30-2 18-16 30-36 28-12-1-22-8-26-20z" fill="#4da6ff" />
      <circle cx="50" cy="50" r="7" fill={INK} />
      <path d="M30 40c4-8 12-12 20-12 M66 68c6-4 8-10 8-14" {...line} strokeWidth={3.5} />
    </>
  ),
  chalkbag: (
    <>
      <path d="M26 36 h48 l5 42 a9 9 0 0 1 -9 9 h-40 a9 9 0 0 1 -9 -9 z" fill={SAGE} />
      <ellipse cx="50" cy="35" rx="25" ry="8" fill={CREAM} />
      <path d="M36 16c-8 6-6 16 4 18 M64 16c8 6 6 16-4 18" {...line} stroke={CORAL} strokeWidth={4} />
      <path d="M40 58 h20 M40 68 h20" {...line} strokeWidth={3.5} />
    </>
  ),
  record: (
    <>
      <circle cx="50" cy="50" r="41" fill="#1c1c1c" stroke={CREAM} strokeWidth="3.5" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#5a5a5a" strokeWidth="2" />
      <circle cx="50" cy="50" r="23" fill="none" stroke="#5a5a5a" strokeWidth="2" />
      <circle cx="50" cy="50" r="13" fill={CORAL} />
      <circle cx="50" cy="50" r="3" fill={CREAM} />
    </>
  ),
  star: (
    <>
      <path d="M50 6 L61 39 L94 50 L61 61 L50 94 L39 61 L6 50 L39 39 Z" fill={STEEL} />
      <circle cx="50" cy="50" r="8" fill={INK} stroke={CREAM} strokeWidth="3" />
    </>
  ),
  trophy: (
    <>
      <path d="M30 14 h40 v20 a20 20 0 0 1 -40 0 z" fill={GOLD} />
      <path d="M30 20 h-10 a10 12 0 0 0 12 16 M70 20 h10 a10 12 0 0 1 -12 16" {...line} stroke={GOLD} strokeWidth={5} />
      <rect x="45" y="54" width="10" height="18" fill={GOLD} />
      <rect x="32" y="72" width="36" height="12" rx="3" fill={GOLD} />
      <path d="M50 22 l3 7 7 1 -5 5 1 7 -6-4 -6 4 1-7 -5-5 7-1z" fill={CREAM} />
    </>
  ),
  brush: (
    <>
      <path d="M18 86 L58 42" {...line} stroke={CORAL} strokeWidth={10} />
      <path d="M58 42 L67 32" {...line} stroke={STEEL} strokeWidth={12} strokeLinecap="butt" />
      <path d="M64 28c6-12 18-16 26-20-2 12-8 22-18 30z" fill={BLUE} />
    </>
  ),
  laptop: (
    <>
      <rect x="20" y="20" width="60" height="42" rx="5" fill={STEEL} />
      <rect x="26" y="26" width="48" height="30" rx="2" fill={INK} />
      <path d="M50 49c-8-6-9-12-5-14 3-1 5 1 5 3 0-2 2-4 5-3 4 2 3 8-5 14z" fill={CORAL} />
      <path d="M10 68 h80 l-7 12 h-66 z" fill={CREAM} />
    </>
  ),
};

export default function StickerArt({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="block h-full w-full overflow-visible">
      {ART[id]}
    </svg>
  );
}
