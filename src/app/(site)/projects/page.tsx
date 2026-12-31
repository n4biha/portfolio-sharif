import type { Metadata, Viewport } from "next";
import { DM_Mono, Geist } from "next/font/google";
import ProjectsReel from "@/components/projects/ProjectsReel";
import "@/app/(site)/experience/experience.css";
import "@/components/projects/projects.css";
import "@/components/projects/projects-grid.css";

// The same typefaces as About me on the home page: DM Mono for the small
// tracked capitals, and Apple's own typeface for the words, with Geist where
// that is missing (projects.css puts them in place of the Experience pair).
const dmMono = DM_Mono({ variable: "--font-dm-mono", subsets: ["latin"], weight: ["400", "500"] });
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Projects — Nabiha Sharif",
  description:
    "Nabiha Sharif's projects: product case studies (AccessLens, FineTune, a Code Ninjas kiosk) and technical projects (MindClear Dashboard, MarketMap, BerkeleyGuessr, NeuroTrace, CoTeach AI).",
};

// keeps the phone's browser chrome black, like the page
export const viewport: Viewport = {
  themeColor: "#000000",
};

// The Projects page: one black screen with a reel of project covers, and a
// case study that opens out of whichever cover is pressed. It shares the
// Experience page's shell (#xp-root: the slim bar with Close, the way the page
// arrives and leaves) and adds its own parts on top, set in About me's type.
// The words live in src/lib/projectCases.ts, the look in
// src/components/projects/projects.css, the motion in ProjectsReel.tsx (the
// reel) and ProjectCase.tsx (an open project).
// The old record-room page's parts are still in src/components (ProjectsScene,
// ProjectsMobile), unused.
export default function ProjectsPage() {
  return (
    <div id="xp-root" className={`pj-root ${dmMono.variable} ${geist.variable}`}>
      <ProjectsReel />
    </div>
  );
}
