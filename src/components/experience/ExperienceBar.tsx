"use client";

import { useCallback, useEffect, useRef } from "react";
import type { MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { markReturningHome } from "@/lib/returnHome";

/*
  The slim bar across the top of the Experience page, set like the one on
  About me: the page's name on the left, Close on the right.

  Close plays a short exit first (the page steps back, shrinking a little as
  it fades to black: see data-closing in experience.css), then goes back to
  the home page, so the site reads as one page that opens and closes. Escape
  does the same. With reduced motion it goes straight home.

  The page arrives the other way round, growing a little as it fades in. Both
  turn about the middle of the screen, which aimZoom() below points out.

  The home page is told it is being come back to (returnHome.ts), so it settles
  back in finished, the way it does when About me closes, instead of playing
  its entrance again. The browser's Back button gets the same treatment.

  Close is a real link to the home page, so it still works without the script,
  and a click that opens a new tab or window is left alone.
*/

// How long the exit's fade takes. Keep it the same as xp-fade-out in
// experience.css.
const LEAVE_MS = 420;

// The page grows and shrinks about the middle of the screen. The page can be
// taller than the screen and scrolled, so say how far down it that middle is.
function aimZoom(root: HTMLElement) {
  const main = root.querySelector<HTMLElement>(".xp-main");
  if (!main) return;
  const y = window.innerHeight / 2 - main.getBoundingClientRect().top;
  root.style.setProperty("--xp-zoom-y", `${Math.round(y)}px`);
}

// `label` is the page’s name; the Projects holding page uses this bar too.
export default function ExperienceBar({ label = "Experience" }: { label?: string }) {
  const router = useRouter();
  const timers = useRef<number[]>([]);

  const close = useCallback(() => {
    const root = document.getElementById("xp-root");
    if (root?.dataset.closing) return;
    markReturningHome();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!root || still) {
      router.push("/");
      return;
    }
    aimZoom(root);
    root.dataset.closing = "true";
    timers.current.push(
      window.setTimeout(() => router.push("/"), LEAVE_MS),
      // if the home page never arrives, show this page again
      window.setTimeout(() => delete root.dataset.closing, 6000),
    );
  }, [router]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    };
    // Coming back with the browser's Back button can bring this page out of
    // storage still faded out, so show it again.
    const show = () => {
      delete document.getElementById("xp-root")?.dataset.closing;
    };
    const pending = timers.current;
    // arriving part-way down the page (the Back button): grow about the
    // middle of what is on the screen
    const root = document.getElementById("xp-root");
    if (root) aimZoom(root);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pageshow", show);
    // leaving any other way (the Back button): the home page still skips its entrance
    window.addEventListener("pagehide", markReturningHome);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pageshow", show);
      window.removeEventListener("pagehide", markReturningHome);
      pending.forEach((id) => window.clearTimeout(id));
      pending.length = 0;
    };
  }, [close]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    close();
  };

  return (
    <header className="xp-bar">
      <span className="xp-bar-name" aria-hidden="true">
        {label}
      </span>
      <Link href="/" className="xp-close" aria-label={`Close ${label} and go back to the home page`} onClick={onClick}>
        <span>Close</span>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4 4 8 8m0-8-8 8" />
        </svg>
      </Link>
    </header>
  );
}
