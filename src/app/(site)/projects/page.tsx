import type { Metadata, Viewport } from "next";
import ProjectsSoon from "@/components/projects/ProjectsSoon";

export const metadata: Metadata = {
  title: "Projects — Nabiha Sharif",
  description: "Nabiha Sharif's projects page is being rebuilt and will be back soon.",
};

// keeps the phone's browser chrome black, like the page
export const viewport: Viewport = {
  themeColor: "#0b0b0e",
};

// The Projects page is being rebuilt. Until the new one is ready this route
// shows a holding screen ("under construction") in the Experience page's look.
// The old record-room page's parts are still in src/components (ProjectsScene,
// ProjectsMobile), unused for now.
export default function ProjectsPage() {
  return <ProjectsSoon />;
}
