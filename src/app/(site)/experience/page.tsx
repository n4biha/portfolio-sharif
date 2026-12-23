import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Instrument_Sans } from "next/font/google";
import ExperienceBar from "@/components/experience/ExperienceBar";
import ExperienceStack from "@/components/experience/ExperienceStack";
import MoreExperience from "@/components/experience/MoreExperience";
import Education from "@/components/experience/Education";
import ScrollFeel from "@/components/experience/ScrollFeel";
import { EXPERIENCE_CLOSING } from "@/lib/experiences";
import "./experience.css";

// The page's two typefaces, from the approved mockup: Instrument Sans for the
// words, IBM Plex Mono for the small tracked capitals.
const instrumentSans = Instrument_Sans({ variable: "--font-xp-sans", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-xp-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Experience — Nabiha Sharif",
  description:
    "Nabiha Sharif's experience in AI/ML and product: Eko, IBM, Dabble Health and more.",
};

// keeps the phone's browser chrome black, like the page
export const viewport: Viewport = {
  themeColor: "#0b0b0e",
};

// The Experience page, in two screens. First: a three-card stack (Eko, IBM,
// Dabble Health) that fills the screen. Below it: "More experience", a deck of
// four cards that slide open one at a time, then "Education" with the two
// majors side by side, each a big title over its classes, and a closing
// paragraph.
// Like About me it has a slim bar with Close, which goes back to the home page.
// The words live in src/lib/experiences.js, the look in experience.css, the
// motion in src/components/experience.
export default function ExperiencePage() {
  return (
    <div id="xp-root" className={`${instrumentSans.variable} ${plexMono.variable}`}>
      <ExperienceBar />
      {/* ties a little movement to the scroll; it draws nothing itself */}
      <ScrollFeel />

      <main className="xp-main" aria-labelledby="xp-title">
        <div className="xp-hero">
          {/* The page's name is in the slim bar; this one is for screen readers. */}
          <h1 id="xp-title" className="sr-only">
            Experience
          </h1>

          <ExperienceStack />
        </div>

        <div id="xp-more" className="xp-lower">
          <MoreExperience />
          <Education />

          <footer className="xp-footer">
            <p className="xp-closing">{EXPERIENCE_CLOSING}</p>
            <p className="xp-credits">
              Eko{" "}
              <a
                href="https://commons.wikimedia.org/wiki/File:Eko_CORE_500%E2%84%A2_Digital_Stethoscope.png"
                target="_blank"
                rel="noopener noreferrer"
              >
                product photo
              </a>{" "}
              and{" "}
              <a href="https://commons.wikimedia.org/wiki/File:Eko_Logo.png" target="_blank" rel="noopener noreferrer">
                logo
              </a>{" "}
              by Ekohealthmarketing,{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">
                CC BY 4.0
              </a>
              . Resized for display. MindClear Atlas imagery from its{" "}
              <a
                href="https://apps.apple.com/us/app/mindclear-atlas/id6791558525"
                target="_blank"
                rel="noopener noreferrer"
              >
                App Store listing
              </a>
              .
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
