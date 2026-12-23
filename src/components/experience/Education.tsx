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
        {/* the letters and their signs; the signs stand just outside the words */}
        <span
          className="xp-edu-title-words"
          aria-hidden="true"
          data-signs={signsOut ? "" : undefined}
          onPointerDown={(event) => {
            if (event.pointerType === "mouse") return;
            window.clearTimeout(signsTimer.current);
            setSignsOut(true);
            signsTimer.current = window.setTimeout(() => setSignsOut(false), TAP_SIGNS_MS);
          }}
        >
          <TitleLetters text={program.title} />
          <TitleSigns id={program.id} />
        </span>
      </h3>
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
