"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { EDUCATION } from "@/lib/experiences";

/*
  "Education": each major is a very large title in its own colour, with its
  classes set underneath as one running line of big bold words and a small
  shape between one class and the next.

  As a major is scrolled into view its title rises in and the words and shapes
  appear one after another, first to last. Pointing at a class (or reaching it
  with the keyboard, or tapping it on a phone) fills it with the major's
  colour, and the small line under the title says its course number.

  Two things keep that steady. The mouse and the picked class (a tap, or the
  keyboard) are remembered apart, so clicking from one class to the next never
  wipes the one under the mouse. And the colour waits a moment before it
  leaves, so crossing the gap to the next class goes straight from one to the
  other without the small line flashing back in between.

  The small line also keeps room for the longest thing it can say, so on a
  narrow screen the classes never jump when it goes from two lines to one.

  With the script running, the scroll lights a major from the top down
  instead (ScrollFeel.tsx and experience.css): everything stands faint, and as
  the major is scrolled up the screen its title, then the small line, then
  each class comes to full colour in reading order. Scrolling back dims them
  again. For that the title is set one letter to a box, and the words are also
  there once, unseen, to be read aloud.

  Each title also has two little white signs of its own (SIGNS below) that pop
  out around it while the mouse is over the words, the way the shapes do round
  the letters on the home page. On a phone a tap brings them out for a moment.

  The same mouse over the words opens a small white thought bubble that says
  what the major is (`about` in experiences.js): two dots in the major's
  colour lead from the end of the title to it. It closes when the mouse
  leaves. On a phone a tap opens it, and a second tap, or a tap anywhere
  else, closes it. It stands beside the title where there is room, and
  otherwise just under the title's end (findSpot below).

  Until the script has run every word is simply there, so the section reads
  the same with no script and for people who ask for less motion.
*/

type Program = (typeof EDUCATION.programs)[number];

const SHAPES = ["star", "diamond", "dot", "pill"] as const;
type ShapeKind = (typeof SHAPES)[number];

// How long a class stays lit after the mouse leaves it: long enough to cross
// the shape to the next class.
const LINGER_MS = 140;

// How long a tapped title keeps its signs out on a touch screen.
const TAP_SIGNS_MS = 1700;

// The two white signs for each major, drawn as plain lines on a 24 by 24
// square: a small one by the first letter and a larger one after the last.
// Data Science gets a plus and a rising bar chart; Cognitive Science a spark
// and three linked points.
const SPARK = "M12 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9z";
const SIGNS: Record<string, { small: string; large: string; dots?: [number, number][] }> = {
  "data-science": { small: "M12 4v16M4 12h16", large: "M5 21v-6M12 21V9M19 21V3" },
  "cognitive-science": {
    small: SPARK,
    large: "M6 17l5-9M13 8l5 8M8 19h9",
    dots: [
      [12, 6],
      [5, 19],
      [19, 19],
    ],
  },
};

// A title, one letter to a box. `--k` is each letter's place in the title,
// counting from 0, and `--n` is how many letters there are: the scroll lights
// them in that order, before the rest of the major. A word's letters stay together, so a title only ever
// wraps between words.
function TitleLetters({ text }: { text: string }) {
  const words = text.split(" ");
  // how many letters come before each word
  const before = words.map((_, w) => words.slice(0, w).join("").length);
  return (
    <span className="xp-edu-letters" style={{ "--n": words.join("").length } as CSSProperties}>
      {words.map((word, w) => (
        <Fragment key={w}>
          {w > 0 ? " " : null}
          <span className="xp-edu-word">
            {Array.from(word, (char, i) => (
              <span key={i} className="xp-edu-letter" style={{ "--k": before[w] + i } as CSSProperties}>
                {char}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

function TitleSigns({ id }: { id: string }) {
  const signs = SIGNS[id];
  if (!signs) return null;
  return (
    <>
      <svg className="xp-edu-sign xp-edu-sign--small" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={signs.small} />
      </svg>
      <svg className="xp-edu-sign xp-edu-sign--large" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={signs.large} />
        {signs.dots?.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" />)}
      </svg>
    </>
  );
}

// Where a title's thought bubble and its two dots stand, in pixels from the
// top left corner of the title's words.
type Spot = {
  // beside the title, or under its end
  place: "beside" | "below";
  // the bubble's left edge and width; `y` is its middle when it is beside the
  // title and its top edge when it is below
  x: number;
  y: number;
  width: number;
  // the middle of the small dot and of the larger one
  near: [number, number];
  far: [number, number];
  // how far along the bubble's top edge it grows from, when it is below
  from: number;
};

// The bubble is this wide where there is room, and never narrower than
// BUBBLE_MIN beside a title: with less than that it goes below instead.
const BUBBLE_WIDTH = 212;
const BUBBLE_MIN = 176;
// the least space kept between the bubble and the edge of the screen
const SCREEN_EDGE = 12;
// half the width of the small dot and of the larger one (experience.css)
const NEAR_DOT = 3;
const FAR_DOT = 5;

// Works out where the bubble goes, from where the title's last letter stands
// right now. The dots always start just right of that letter. Beside the
// title the bubble stays clear of the white sign after the last letter, of
// the other major's title and of the screen's edge; where that leaves too
// little room it sits just under the title's end, moved left as far as it
// needs to stay on the screen.
function findSpot(words: HTMLElement): Spot | null {
  const letters = words.querySelectorAll<HTMLElement>(".xp-edu-letter");
  const last = letters[letters.length - 1];
  const program = words.closest<HTMLElement>(".xp-edu-program");
  if (!last || !program) return null;

  const box = words.getBoundingClientRect();
  const end = last.getBoundingClientRect();
  const em = parseFloat(getComputedStyle(words).fontSize) || 48;
  const screen = document.documentElement.clientWidth;

  // the right edge of the last letter, and the middle and foot of its line
  const endX = end.right - box.left;
  const lineMiddle = end.top + end.height / 2 - box.top;
  const lineFoot = lineMiddle + em / 2;
  // the middle of the small letters, a little under the middle of the line
  const letterMiddle = lineMiddle + em * 0.08;

  const gap = Math.max(em * 0.14, 6);
  const nearX = endX + gap + NEAR_DOT;

  // beside the title: the dots run level, and the bubble starts past them
  const farX = nearX + NEAR_DOT + Math.max(em * 0.14, 5) + FAR_DOT;
  let left = farX + FAR_DOT + gap;
  // the larger white sign stands above the dots, from 0.12em to 0.72em after
  // the words (experience.css); the bubble starts past it
  const onFirstLine = end.top - box.top < em * 0.5;
  if (onFirstLine) left = Math.max(left, box.width + em * 0.72 + 6);
  let limit = screen - SCREEN_EDGE - box.left;
  // never over another major's title standing to the right
  const others = program.parentElement?.querySelectorAll<HTMLElement>(".xp-edu-title-words") ?? [];
  for (const other of others) {
    if (other === words) continue;
    const there = other.getBoundingClientRect();
    const level = there.top < box.bottom + 80 && there.bottom > box.top - 80;
    if (level && there.left > box.left + endX) limit = Math.min(limit, there.left - 18 - box.left);
  }
  if (limit - left >= BUBBLE_MIN) {
    return {
      place: "beside",
      x: left,
      y: letterMiddle,
      width: Math.min(BUBBLE_WIDTH, limit - left),
      near: [nearX, letterMiddle + 2],
      far: [farX, letterMiddle - 2],
      from: 0,
    };
  }

  // below: the dots step down and to the right, and the bubble hangs under
  // them, no further right than the major's own column
  const width = Math.min(BUBBLE_WIDTH, screen - SCREEN_EDGE * 2);
  const far: [number, number] = [nearX + Math.max(em * 0.16, 8), letterMiddle + 1 + Math.max(em * 0.22, 11)];
  const column = program.getBoundingClientRect();
  const rightmost = Math.min(column.right, screen - SCREEN_EDGE) - box.left - width;
  const leftmost = SCREEN_EDGE - box.left;
  const x = Math.max(leftmost, Math.min(far[0] - 34, rightmost));
  return {
    place: "below",
    x,
    y: Math.max(far[1] + FAR_DOT + 6, lineFoot + 4),
    width,
    near: [nearX, letterMiddle + 1],
    far,
    from: Math.max(18, Math.min(far[0] - x, width - 18)),
  };
}

// The thought bubble and its dots. They are always there, unseen, and
// experience.css brings them out while the title's words carry data-thought.
function Thought({ about, spot }: { about: Program["about"]; spot: Spot | null }) {
  const at = about.highlight ? about.text.indexOf(about.highlight) : -1;
  const px = (value: number) => `${Math.round(value * 10) / 10}px`;
  const dot = ([x, y]: [number, number]) => ({ left: px(x), top: px(y) });
  return (
    <span className="xp-edu-thought" data-place={spot?.place}>
      <i className="xp-edu-thought-dot" style={spot ? dot(spot.near) : undefined} />
      <i className="xp-edu-thought-dot" style={spot ? dot(spot.far) : undefined} />
      <span
        className="xp-edu-thought-bubble"
        style={
          spot
            ? ({ left: px(spot.x), top: px(spot.y), width: px(spot.width), "--xp-thought-from": px(spot.from) } as CSSProperties)
            : undefined
        }
      >
        {at < 0 ? (
          about.text
        ) : (
          <>
            {about.text.slice(0, at)}
            <mark>{about.highlight}</mark>
            {about.text.slice(at + about.highlight.length)}
          </>
        )}
      </span>
    </span>
  );
}

// what the small line says for a class
const courseLine = (course: Program["courses"][number]) => `${course.code} · ${course.name}`;

// `--i` is each piece's place in the order they appear
const place = (i: number) => ({ "--i": i }) as CSSProperties;

function Shape({ kind, order }: { kind: ShapeKind; order: number }) {
  if (kind === "star") {
    return (
      <svg
        className="xp-edu-bit xp-edu-shape xp-edu-shape--star"
        style={place(order)}
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
      </svg>
    );
  }
  return <i className={`xp-edu-bit xp-edu-shape xp-edu-shape--${kind}`} style={place(order)} aria-hidden="true" />;
}

// Each class split into words, with the place of every word and shape in the
// order they appear (the title is 0 and the small line is 1).
function layOut(program: Program, shapeOffset: number) {
  let order = 2;
  return program.courses.map((course, index) => {
    const shape = index > 0 ? { kind: SHAPES[(index - 1 + shapeOffset) % SHAPES.length], order: order++ } : null;
    const words = course.name.split(" ").map((text) => ({ text, order: order++ }));
    return { course, shape, words };
  });
}

function ProgramBlock({ program, shapeOffset }: { program: Program; shapeOffset: number }) {
  const block = useRef<HTMLDivElement>(null);
  // the class under the mouse, by course number
  const [hovered, setHovered] = useState<string | null>(null);
  // the class picked by a tap or reached with the keyboard
  const [picked, setPicked] = useState<string | null>(null);
  // the mouse wins while it is over a class
  const active = hovered ?? picked;
  // whether the last press came from a finger or pen rather than a mouse
  const byTouch = useRef(false);
  // the wait before a class the mouse has left lets go
  const linger = useRef(0);

  useEffect(() => () => window.clearTimeout(linger.current), []);

  // a tap on the title brings its signs out for a moment (a mouse does it by
  // hovering: experience.css)
  const [signsOut, setSignsOut] = useState(false);
  const signsTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(signsTimer.current), []);

  // The title's thought bubble: whether it is open, and where it stands. The
  // place is kept after it closes, so it fades out where it was.
  const words = useRef<HTMLSpanElement>(null);
  const [thought, setThought] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  // whether the last press on the title came from a finger or pen
  const titleByTouch = useRef(false);

  const openThought = () => {
    const found = words.current ? findSpot(words.current) : null;
    if (!found) return;
    setSpot(found);
    setThought(true);
  };

  // while it is open: measure again when the window changes size, and close
  // on a press anywhere but the title
  useEffect(() => {
    if (!thought) return;
    const place = () => {
      const found = words.current ? findSpot(words.current) : null;
      if (found) setSpot(found);
    };
    const away = (event: PointerEvent) => {
      if (event.target instanceof Node && words.current?.contains(event.target)) return;
      setThought(false);
    };
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", away);
    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", away);
    };
  }, [thought]);

  // hide the pieces once the script is running, then let them in when the
  // major is scrolled into view
  useEffect(() => {
    const el = block.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.reveal = "armed";
    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          el.dataset.reveal = "shown";
          watcher.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    watcher.observe(el);
    return () => {
      watcher.disconnect();
      delete el.dataset.reveal;
    };
  }, []);

  const current = program.courses.find((course) => course.code === active);
  const rows = layOut(program, shapeOffset);
  // where the last word stands in the order the scroll lights things: the
  // title's letters share the first six places, and every piece after it has
  // one of its own (experience.css)
  const lastPlace = 5 + (rows.at(-1)?.words.at(-1)?.order ?? 1);

  return (
    <div
      ref={block}
      className="xp-edu-program"
      style={{ "--xp-edu-accent": program.accent, "--xp-places": lastPlace } as CSSProperties}
    >
      <h3 className="xp-edu-bit xp-edu-title" style={place(0)}>
        <span className="sr-only">{program.title}</span>
        {/* the letters, their signs and the thought bubble; the signs and the
            bubble stand just outside the words */}
        <span
          ref={words}
          className="xp-edu-title-words"
          aria-hidden="true"
          data-signs={signsOut ? "" : undefined}
          data-thought={thought ? "" : undefined}
          onPointerDown={(event) => {
            titleByTouch.current = event.pointerType !== "mouse";
            if (event.pointerType === "mouse") return;
            window.clearTimeout(signsTimer.current);
            setSignsOut(true);
            signsTimer.current = window.setTimeout(() => setSignsOut(false), TAP_SIGNS_MS);
          }}
          // a mouse opens the bubble by being over the words
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") openThought();
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") setThought(false);
          }}
          // a tap opens it, and a second tap puts it away
          onClick={() => {
            if (!titleByTouch.current) return;
            if (thought) setThought(false);
            else openThought();
          }}
        >
          <TitleLetters text={program.title} />
          <TitleSigns id={program.id} />
          <Thought about={program.about} spot={spot} />
        </span>
      </h3>
      {/* the bubble's words, for a screen reader, straight after the major's name */}
      <p className="sr-only">{program.about.text}</p>
      {/* the small line: the major's note, or the course number of the class pointed at */}
      <p className="xp-mono xp-edu-bit xp-edu-note" style={place(1)} data-course={current ? "" : undefined} aria-hidden="true">
        {/* everything it can say, unseen and stacked in the same spot, so the
            line is always as tall as the tallest of them */}
        {[program.note, ...program.courses.map(courseLine)].filter(Boolean).map((line) => (
          <span key={line} className="xp-edu-note-size">
            {line}
          </span>
        ))}
        {/* a new span for each change of words, so they fade in (experience.css) */}
        <span key={current?.code ?? "note"} className="xp-edu-note-now">
          {current ? courseLine(current) : program.note || " "}
        </span>
      </p>
      {program.note ? <p className="sr-only">{program.note}</p> : null}
      <ul className="xp-edu-courses" role="list">
        {rows.map(({ course, shape, words }) => (
          <li key={course.code}>
            {shape ? <Shape kind={shape.kind} order={shape.order} /> : null}
            <span
              className="xp-edu-course"
              tabIndex={0}
              data-active={active === course.code ? "" : undefined}
              onPointerEnter={(event) => {
                if (event.pointerType !== "mouse") return;
                window.clearTimeout(linger.current);
                setHovered(course.code);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== "mouse") return;
                window.clearTimeout(linger.current);
                linger.current = window.setTimeout(
                  () => setHovered((now) => (now === course.code ? null : now)),
                  LINGER_MS,
                );
              }}
              onPointerDown={(event) => {
                byTouch.current = event.pointerType !== "mouse";
              }}
              // a tap shows the course number, and a second tap puts it away;
              // with a mouse the class under it is the one shown
              onClick={() => {
                setPicked((now) => (byTouch.current && now !== course.code ? course.code : null));
              }}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) setPicked(course.code);
              }}
              // moving on to another class leaves the choice to that class
              onBlur={(event) => {
                const next = event.relatedTarget;
                if (next instanceof Element && next.closest(".xp-edu-course")) return;
                setPicked(null);
              }}
            >
              {words.map((word, index) => (
                <span key={word.order} className="xp-edu-bit" style={place(word.order)}>
                  {index < words.length - 1 ? `${word.text} ` : word.text}
                </span>
              ))}
              <span className="sr-only"> ({course.code})</span>
            </span>{" "}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Education() {
  return (
    <section className="xp-edu" aria-labelledby="xp-education">
      <h2 id="xp-education" tabIndex={-1}>
        Education <span aria-hidden="true">·</span> {EDUCATION.label}
      </h2>
      <div className="xp-edu-list">
        {EDUCATION.programs.map((program, index) => (
          <ProgramBlock key={program.id} program={program} shapeOffset={index * 2} />
        ))}
      </div>
      <p className="xp-mono xp-edu-extra">+ {EDUCATION.extra}</p>
    </section>
  );
}
