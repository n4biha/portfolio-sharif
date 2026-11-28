import type { CSSProperties } from "react";
import DrawnPortrait from "@/components/DrawnPortrait";
import NightSky from "@/components/NightSky";

const NAME = "nabiha";

// The first screen: a night sky, the name written out by hand, and the portrait
// sketched in and then coloured. All the motion is in globals.css and
// NightSky.tsx, and all of it switches off for reduced motion.
export default function Home() {
  return (
    <>
      <NightSky />
      <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center gap-[clamp(0.25rem,2vh,1.25rem)] px-6">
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
        </h1>
        <DrawnPortrait className="w-[min(78vw,440px)]" />
      </main>
    </>
  );
}
