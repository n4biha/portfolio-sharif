"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { scrollPull } from "./scrollPull";

/*
  The feel of scrolling down the Experience page. Nothing here draws anything.

  First, the scroll itself. With a mouse or trackpad the wheel only says where
  the page is going, and each frame the page moves a small share of the way
  there (Lenis). So it starts at once, takes its time and settles softly: a
  slow pull, not a jump per notch. The card stack still takes the wheel first
  while it has a card left to show; a wheel it has taken is left alone here.
  Touch screens keep their own scrolling.

  Second, a few numbers are tied to how far the page has scrolled, and
  experience.css turns those numbers into movement. Each one trails the scroll
  by a little under a second.

  - the card stack steps back, dims and sinks at a slower pace while the next
    screen slides up over it like a sheet with rounded corners; the corners
    square off as the sheet reaches the top
  - each Education major stands faint and comes to full colour from the top
    down as it is scrolled up the screen: the title's letters, the small line,
    then each class in reading order. It runs both ways: scroll back up the
    page and it dims again.
  - the little stars between the classes turn as the page moves

  (The deck of "More experience"
  cards holding still while the scroll opens each card is in
  MoreExperience.tsx, and the classes rising from behind an edge is in
  experience.css.) With reduced motion, none of it runs.
*/
export default function ScrollFeel() {
  useEffect(() => {
    const root = document.getElementById("xp-root");
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger);

    // one number, from `from` to `to`, tied to the scroll between two points
    const tie = (
      target: Element | Element[],
      name: string,
      from: number,
      to: number,
      trigger: Element,
      start: string,
      end: string,
    ) =>
      gsap.fromTo(
        target,
        { [name]: from },
        {
          [name]: to,
          ease: "none",
          scrollTrigger: { trigger, start, end, scrub: 0.9 },
        },
      );

    const mm = gsap.matchMedia();

    // the slow pull, for a mouse or trackpad
    mm.add(
      "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
      () => {
        const lenis = new Lenis({
          lerp: 0.038, // the share of the way the page moves each frame: lower is slower and heavier
          wheelMultiplier: 0.64, // each notch of the wheel asks for a little less page
          smoothWheel: true,
          syncTouch: false,
          autoRaf: false,
          // the card stack has already taken this wheel: leave the page where it is
          virtualScroll: ({ event }) => !event.defaultPrevented,
        });
        lenis.on("scroll", ScrollTrigger.update);
        scrollPull.lenis = lenis;
        const tick = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        return () => {
          gsap.ticker.remove(tick);
          scrollPull.lenis = null;
          lenis.destroy();
        };
      },
    );

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const edu = root.querySelector(".xp-edu");
      const majors = Array.from(edu?.querySelectorAll<HTMLElement>(".xp-edu-program") ?? []);

      // Each major's title lights letter by letter: faint as it comes onto
      // the screen, all lit by the time it is a little below the middle. The
      // small line and the classes under it are left alone.
      majors.forEach((major) => {
        major.dataset.lit = "";
        const title = major.querySelector(".xp-edu-title") ?? major;
        tie(major, "--xp-lit", 0, 1, title, "clamp(top 90%)", "clamp(top 60%)");
      });
      // the stars keep turning for as long as Education is on the screen
      if (edu)
        tie(
          edu,
          "--xp-spin",
          0,
          1,
          edu,
          "clamp(top bottom)",
          "clamp(bottom top)",
        );

      return () =>
        majors.forEach((major) => {
          delete major.dataset.lit;
          major.style.removeProperty("--xp-lit");
        });
    });

    // the rest needs room: a laptop or wider. On a phone only the stars turn
    // and the titles of the majors light up.
    mm.add(
      "(prefers-reduced-motion: no-preference) and (min-width: 761px)",
      () => {
        const layout = root.querySelector(".xp-layout");
        const lower = root.querySelector(".xp-lower");

        if (layout && lower) {
          tie(layout, "--xp-away", 0, 1, lower, "clamp(top bottom)", "top 18%");
          tie(layout, "--xp-sink", 0, 1, lower, "clamp(top bottom)", "top top");
          tie(lower, "--xp-edge", 1, 0, lower, "top 24%", "top top");
        }
      },
    );

    // measure again once the page has finished arriving and its fonts are in
    const remeasure = gsap.delayedCall(1, () => ScrollTrigger.refresh());
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      remeasure.kill();
      mm.revert();
    };
  }, []);

  return null;
}
