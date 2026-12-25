import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Instrument_Sans } from "next/font/google";
import ExperienceBar from "@/components/experience/ExperienceBar";
import ResearchPoster from "@/components/experience/ResearchPoster";
import "../experience.css";
import "./poster.css";

// the Experience page's two typefaces
const instrumentSans = Instrument_Sans({ variable: "--font-xp-sans", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-xp-mono", subsets: ["latin"], weight: ["400", "500"] });

const POSTER_PDF = "/research/usc-yrp-research-poster-2024.pdf";

export const metadata: Metadata = {
  title: "Research poster — Nabiha Sharif",
  description:
    "Nabiha Sharif's research poster from the USC Young Researchers Program, 2024: Investigating Neuronal-Specific Requirements of Eukaryotic Ribonucleases in Drosophila.",
  // The poster shows the lab's data and names two other people, so search
  // engines are asked to leave this page out. Remove this line once the lab
  // is happy for it to be found.
  robots: { index: false, follow: true },
};

// keeps the phone's browser chrome black, like the page
export const viewport: Viewport = {
  themeColor: "#0b0b0e",
};

// The research poster, on a page of its own. It is opened from the
// Computational Neuroscience Researcher card in "More experience" (the link
// is in src/lib/experiences.js), and Close goes back to that card.
// The page is the poster, and it all fits one screen with nothing to scroll:
// its name and authors in small type, the poster itself, which opens to
// reading size when pressed (ResearchPoster.tsx), and the PDF to download.
// On a wide screen the words sit to the left of the poster; on a phone they
// sit above and below it. The look is in poster.css, on top of the Experience
// page's shell.
export default function ResearchPosterPage() {
  return (
    <div id="xp-root" className={`${instrumentSans.variable} ${plexMono.variable}`}>
      <ExperienceBar label="Research poster" backTo="/experience#xp-more" backToName="the Experience page" />

      <main className="xp-main xp-poster" aria-labelledby="xp-poster-title">
        <header className="xp-poster-head">
          <p className="xp-poster-kicker">USC Young Researchers Program · 2024</p>
          <h1 id="xp-poster-title">
            Investigating Neuronal-Specific Requirements of Eukaryotic Ribonucleases in <i>Drosophila</i>
          </h1>
          <p className="xp-poster-authors">
            Nabiha Sharif, Lauryn A. Higginson, Derrick J. Morton · Morton Lab, University of Southern California
          </p>
        </header>

        <ResearchPoster />

        <div className="xp-poster-foot">
          <p className="xp-poster-hint">
            <span className="xp-poster-hint-mouse">Click the poster to read it</span>
            <span className="xp-poster-hint-touch">Tap the poster to read it</span>
          </p>
          <p className="xp-poster-links">
            <a href={POSTER_PDF} download="Nabiha-Sharif-USC-YRP-research-poster-2024.pdf">
              Download PDF<span aria-hidden="true">&nbsp;↓</span>
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
