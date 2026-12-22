import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Instrument_Sans } from "next/font/google";
import ExperienceBar from "@/components/experience/ExperienceBar";
import ExperienceStack from "@/components/experience/ExperienceStack";
import MoreExperience from "@/components/experience/MoreExperience";
import { EXPERIENCE_CLOSING } from "@/lib/experiences";
import "./experience.css";

// The page's two typefaces, from the approved mockup: Instrument Sans for the
// words, IBM Plex Mono for the small tracked capitals.
const instrumentSans = Instrument_Sans({ variable: "--font-xp-sans", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-xp-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Experience — Nabiha Sharif",
  description:
    "Nabiha Sharif's experience in AI/ML and product: Eko Health, IBM, Dabble Health and more.",
};

// keeps the phone's browser chrome black, like the page
export const viewport: Viewport = {
  themeColor: "#0b0b0e",
};

// The Experience page, in two screens. First: a three-card stack (Eko Health,
// IBM, Dabble Health) that fills the screen. Below it: a short "More
// experience" list that opens one row at a time, and a closing paragraph.
// Like About me it has a slim bar with Close, which goes back to the home page.
// The words live in src/lib/experiences.js, the look in experience.css, the
// motion in src/components/experience.
export default function ExperiencePage() {
  return (
    <div id="xp-root" className={`${instrumentSans.variable} ${plexMono.variable}`}>
      <ExperienceBar />

      <main className="xp-main" aria-labelledby="xp-title">
        <div className="xp-hero">
          <header className="xp-title">
            <h1 id="xp-title">
              Experience<span>.</span>
            </h1>
            <p className="xp-mono">AI / ML · Product</p>
          </header>

          <ExperienceStack />
        </div>

        <div id="xp-more" className="xp-lower">
          <MoreExperience />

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
              . Resized for display.
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
