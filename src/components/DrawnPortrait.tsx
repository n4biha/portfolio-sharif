import { preload } from "react-dom";

const COLOUR = "/images/nabiha-illustration.webp";
const LINES = "/images/nabiha-illustration-lines.webp"; // made by scripts/make-line-art.mjs
const W = 1312;
const H = 1199;

// A loose zigzag across the whole picture. Stroked very thick inside a mask and
// "drawn" with a dash offset, it uncovers the line art the way a hand shading
// back and forth would.
const SCRIBBLE = (() => {
  let d = `M -120 40`;
  for (let y = 40, i = 0; y < H + 260; y += 150, i++) {
    const wobble = i % 2 ? 26 : -18;
    d += ` L ${W + 120} ${y - 110 + wobble} L -120 ${y + 150}`;
  }
  return d;
})();

/*
  The portrait, drawn live: the line-art sketch is scribbled in first, then the
  colour floods out from the laptop and the sketch lines melt away. Timing and
  motion live in globals.css (.portrait-*); with reduced motion it simply shows
  the finished colour picture.
*/
export default function DrawnPortrait({ className = "" }: { className?: string }) {
  // both layers are needed the moment the animation starts
  preload(LINES, { as: "image", fetchPriority: "high" });
  preload(COLOUR, { as: "image", fetchPriority: "high" });

  return (
    <div className={`portrait ${className}`}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Illustration of Nabiha in a hoodie, smiling behind her laptop"
        className="portrait-float block h-auto w-full select-none"
      >
        <defs>
          <mask id="portrait-sketch" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <path
              className="portrait-scribble"
              d={SCRIBBLE}
              pathLength={1}
              fill="none"
              stroke="#fff"
              strokeWidth={230}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </mask>
          <radialGradient id="portrait-flood-edge">
            <stop offset="0.7" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="portrait-flood" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            {/* centred on the laptop's logo; big enough to cover the far corners */}
            <circle className="portrait-flood" cx={600} cy={1040} r={1700} fill="url(#portrait-flood-edge)" />
          </mask>
        </defs>
        <image className="portrait-lines" href={LINES} width={W} height={H} mask="url(#portrait-sketch)" />
        <image href={COLOUR} width={W} height={H} mask="url(#portrait-flood)" />
      </svg>
    </div>
  );
}
