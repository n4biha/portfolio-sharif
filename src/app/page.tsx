import type { CSSProperties } from "react";
import CrayonFilters from "@/components/CrayonFilters";
import DrawnPortrait from "@/components/DrawnPortrait";
import NightSky from "@/components/NightSky";
import ScrapBoard from "@/components/ScrapBoard";

const NAME = "nabiha";

// The first screen: a scrapbook page on black paper. The name is written out by
// hand, the portrait is sketched in and coloured, and crayon stickers land
// around it. Drag the page to look around; drag a sticker to move it.
// The motion lives in globals.css, ScrapBoard.tsx and Sticker.tsx, and all of
// it switches off for reduced motion.
export default function Home() {
  return (
    <>
      <NightSky />
      <CrayonFilters />
      <ScrapBoard>
        <h1 aria-label={NAME} className="w-[min(70vw,420px)]">
          {/* SVG text so each letter's outline can be drawn before it fills in */}
          <svg viewBox="0 0 420 130" aria-hidden="true" className="block h-auto w-full overflow-visible">
            <text x="223" y="98" textAnchor="middle" className="name-text">
              {NAME.split("").map((letter, i) => (
                <tspan key={i} className="name-letter" style={{ "--i": i } as CSSProperties}>
                  {letter}
                </tspan>
              ))}
              {/* the little plus from the mockup, raised at the top right */}
              <tspan className="name-plus" dx="8" dy="-36">
                +
              </tspan>
            </text>
          </svg>
          {/* a crayon underline, scribbled once the name is written */}
          <svg viewBox="0 0 300 22" aria-hidden="true" className="name-underline boil mx-auto -mt-[5%] block h-auto w-[64%] overflow-visible">
            <path d="M6 13 C 48 4, 92 18, 142 10 S 242 5, 294 12" pathLength={1} />
          </svg>
        </h1>
        <DrawnPortrait className="w-[min(78vw,440px)]" />
      </ScrapBoard>
    </>
  );
}
