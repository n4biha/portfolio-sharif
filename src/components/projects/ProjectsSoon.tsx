import Link from "next/link";
import { IBM_Plex_Mono, Instrument_Sans } from "next/font/google";
import ExperienceBar from "@/components/experience/ExperienceBar";
import "@/app/(site)/experience/experience.css";
import "./projects-soon.css";

// The same two typefaces as the Experience page.
const instrumentSans = Instrument_Sans({ variable: "--font-xp-sans", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-xp-mono", subsets: ["latin"], weight: ["400", "500"] });

/*
  The Projects holding page: one black screen that says the page is being
  rebuilt, in the Experience page's look, with the same slim bar and Close
  (back to the home page). It stands in for the old record-room page until the
  new Projects page is ready.
*/
export default function ProjectsSoon() {
  return (
    <div id="xp-root" className={`${instrumentSans.variable} ${plexMono.variable}`}>
      <ExperienceBar label="Projects" />

      <main className="xp-main xp-soon">
        <p className="xp-soon-status xp-mono">In progress</p>
        <h1>Under construction.</h1>
        <p className="xp-soon-words">I&rsquo;m rebuilding this page. My projects will be back here soon.</p>
        <p className="xp-soon-links">
          <Link className="xp-mono" href="/experience">
            See my experience <span aria-hidden="true">→</span>
          </Link>
        </p>
      </main>
    </div>
  );
}
