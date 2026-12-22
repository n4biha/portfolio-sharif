import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Instrument_Sans } from "next/font/google";
import ProjectsReel from "@/components/projects/ProjectsReel";
import "@/app/(site)/experience/experience.css";
import "@/components/projects/projects.css";

// The same two typefaces as the Experience page.
const instrumentSans = Instrument_Sans({ variable: "--font-xp-sans", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-xp-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Projects — Nabiha Sharif",
  description:
    "Nabiha Sharif's projects: product case studies (AccessLens, MindClear Dashboard, FineTune) and technical projects (MarketMap, NeuroTrace, a Code Ninjas kiosk, CoTeach AI).",
};

// keeps the phone's browser chrome black, like the page
export const viewport: Viewport = {
  themeColor: "#000000",
};

// The Projects page: one black screen with a reel of project covers, and a
// case study that opens out of whichever cover is pressed. It shares the
// Experience page's shell (#xp-root: the slim bar with Close, the type, the way
// the page arrives and leaves) and adds its own parts on top.
// The words live in src/lib/projectCases.ts, the look in
// src/components/projects/projects.css, the motion in ProjectsReel.tsx (the
// reel) and ProjectCase.tsx (an open project).
// The old record-room page's parts are still in src/components (ProjectsScene,
// ProjectsMobile), unused.
export default function ProjectsPage() {
  return (
    <div id="xp-root" className={`pj-root ${instrumentSans.variable} ${plexMono.variable}`}>
      <ProjectsReel />
    </div>
  );
}
