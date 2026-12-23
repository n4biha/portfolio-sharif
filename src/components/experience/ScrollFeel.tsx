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
  - each Education title types itself out, letter by letter with a caret, as
    it is scrolled up the screen. What has been typed stays typed: scrolling
    back up never takes letters away.
    The letters never move: they are uncovered where they stand.
  - the little stars between the classes turn as the page moves

  No words drift: they are uncovered in place. (The deck of "More experience"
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
          lerp: 0.045, // the share of the way the page moves each frame: lower is slower and heavier
          wheelMultiplier: 0.72, // each notch of the wheel asks for a little less page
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
    });

    // the rest needs room: a laptop or wider. On a phone only the stars turn,
    // so nothing there ever waits on the scroll to be seen.
    mm.add(
      "(prefers-reduced-motion: no-preference) and (min-width: 761px)",
      () => {
        const layout = root.querySelector(".xp-layout");
        const lower = root.querySelector(".xp-lower");
        const edu = root.querySelector(".xp-edu");
        const undo: (() => void)[] = [];

        if (layout && lower) {
          tie(layout, "--xp-away", 0, 1, lower, "clamp(top bottom)", "top 18%");
          tie(layout, "--xp-sink", 0, 1, lower, "clamp(top bottom)", "top top");
          tie(lower, "--xp-edge", 1, 0, lower, "top 24%", "top top");
          // the sheet has no edge until it has started to come up
          tie(
            lower,
            "--xp-lip",
            0,
            1,
            lower,
            "clamp(top bottom)",
            "clamp(top 92%)",
          );
        }

        // The titles type themselves. Each one is measured where every letter ends,
        // as a share of the title's width, and the scroll says how many letters
        // are uncovered so far.
        edu?.querySelectorAll<HTMLElement>(".xp-edu-title").forEach((title) => {
          const words = title.querySelector<HTMLElement>(".xp-edu-title-words");
          const text = words?.firstChild;
          if (!words || !(text instanceof Text)) return;
          const count = text.length;
          let stops: number[] = [];
          const measure = () => {
            stops = [];
            const box = words.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(text);
            // a title that has wrapped onto two lines is left alone
            if (!box.width || range.getClientRects().length !== 1) return;
            stops.push(0);
            for (let i = 1; i <= count; i++) {
              range.setStart(text, 0);
              range.setEnd(text, i);
              stops.push(
                (range.getBoundingClientRect().right - box.left) / box.width,
              );
            }
          };
          const typed = { letters: 0 };
          // the most letters typed so far: scrolling back never takes any away
          let reached = 0;
          const show = () => {
            const n = Math.max(reached, Math.round(typed.letters));
            reached = n;
            if (stops.length !== count + 1 || n >= count) {
              title.removeAttribute("data-typing");
              return;
            }
            title.dataset.typing = n > 0 ? "on" : "idle";
            title.style.setProperty("--xp-typed", String(stops[n]));
            title.style.setProperty(
              "--xp-caret",
              `${stops[n] * words.offsetWidth}px`,
            );
          };
          gsap.fromTo(
            typed,
            { letters: 0 },
            {
              letters: count,
              ease: "none",
              onUpdate: show,
              scrollTrigger: {
                trigger: title,
                start: "clamp(top 88%)",
                end: "clamp(top 50%)",
                scrub: 0.9,
                onRefresh: () => {
                  measure();
                  show();
                },
              },
            },
          );
          measure();
          show();
          undo.push(() => {
            title.removeAttribute("data-typing");
            title.style.removeProperty("--xp-typed");
            title.style.removeProperty("--xp-caret");
          });
        });

        return () => undo.forEach((fn) => fn());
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
