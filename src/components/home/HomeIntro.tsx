"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MotionConfig, motion, useReducedMotion, useSpring, type Variants } from "framer-motion";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import portrait from "../../../public/images/nabiha-main.jpg";
import sitter from "../../../public/images/smiski-footer/smiski-title-sitter.png";
import AboutGallery from "./AboutGallery";
import ContactPanel from "./ContactPanel";
import SlowColorCursor from "./SlowColorCursor";
import { cameBackHome } from "@/lib/returnHome";

/*
  The first screen, in the order it arrives:
    1. the six cut-out letters scatter in and spring into place
    2. the portrait pops onto the page once the letters have landed
    3. the caption and the four links rise in, and the Smiski sits down

  Hovering a letter (or tapping it on a phone) pops two small bold shapes out
  around it: see DOODLES below.

  One hidden extra: click the Smiski and the lights go down while he glows
  green, the way the real figures glow in the dark. He stops by himself after
  a few seconds, or when he is clicked again.

  Nothing starts until the letters and the photo have loaded, so the entrance
  never plays over empty boxes. With reduced motion the finished page simply
  appears.

  Coming back from Experience there is no entrance either: the finished page
  settles back in, the way it does when About me closes.
*/

// One entry per letter. `rotate` is its resting tilt, from the approved
// mockup. `from` is where it flies in from, and `w`/`h` are the PNG's own
// pixel size so the browser reserves the right box. The letters keep their own
// colours: the mockup recoloured them, and Nabiha asked for the originals.
const LETTERS = [
  { char: "N", src: "/images/letter-1-n.png", w: 356, h: 342, rotate: -4, from: { x: -240, y: -50, r: -65 } },
  { char: "a", src: "/images/letter-2-a.png", w: 284, h: 324, rotate: 3, from: { x: 0, y: -220, r: 45 } },
  { char: "b", src: "/images/letter-3-b.png", w: 298, h: 326, rotate: -4, from: { x: 230, y: -40, r: 75 } },
  { char: "i", src: "/images/letter-4-i.png", w: 196, h: 370, rotate: 4, from: { x: -190, y: 190, r: -55 } },
  { char: "h", src: "/images/letter-5-h.png", w: 292, h: 334, rotate: -4, from: { x: 70, y: 240, r: 65 } },
  { char: "a", src: "/images/letter-6-a.png", w: 326, h: 298, rotate: 4, from: { x: 250, y: 130, r: -45 } },
];

// The doodles: two small bold shapes that pop out around a letter while the mouse
// is over it (or for a moment after a finger taps it). One set per letter, in
// the same order as LETTERS. Positions are in hundredths of the letter's own
// box, so 0,0 is its top left corner and 100,100 its bottom right (the "i" is
// only 56 wide). Each cut-out has clear space around its paper, so the shapes
// are placed off the corners of the paper itself, not of the box, with a
// small gap so they float beside the letter without touching it. `size`
// is a radius for the round shapes, a side for the square, an arm for the plus,
// half the width for the zigzag and the spacing for the dots.
//
// The "b" and the "h" get fine lines instead, which draw themselves: a
// constellation round the "b", and a design tool's selection box on the "h".
type DoodleKind = "half" | "circle" | "ring" | "triangle" | "square" | "plus" | "zigzag" | "dots";
type ShapeDoodle = { kind: DoodleKind; x: number; y: number; size: number; turn?: number; color: string };
// the points are joined in order; "ring" picks the one with a dashed ring round it
type StarsDoodle = {
  kind: "stars";
  points: [number, number][];
  ring: number;
  color: string;
  nodes: string;
  ringColor: string;
};
// a thin frame from x,y to x2,y2 with a small square handle on each corner
type FrameDoodle = { kind: "frame"; x: number; y: number; x2: number; y2: number; color: string };
// The "N" and the last "a" twinkle instead: sharp four-point sparkles that
// blink on and off around the letter, one after another. x,y is the middle of
// a sparkle and "size" the length of its points.
type TwinkleDoodle = { kind: "twinkle"; x: number; y: number; size: number; color: string };
type Doodle = ShapeDoodle | StarsDoodle | FrameDoodle | TwinkleDoodle;

const POP = {
  pink: "var(--nb-pop-pink)",
  orange: "var(--nb-pop-orange)",
  yellow: "var(--nb-pop-yellow)",
  lime: "var(--nb-pop-lime)",
  cyan: "var(--nb-pop-cyan)",
  violet: "var(--nb-pop-violet)",
};

const DOODLES: Doodle[][] = [
  [
    { kind: "twinkle", x: 2, y: 24, size: 7, color: POP.yellow },
    { kind: "twinkle", x: 93, y: 13, size: 5, color: POP.pink },
    { kind: "twinkle", x: 95, y: 80, size: 6, color: POP.cyan },
    { kind: "twinkle", x: 16, y: 97, size: 4, color: POP.lime },
  ],
  [
    { kind: "triangle", x: 22, y: 8, size: 6.5, turn: -18, color: POP.yellow },
    { kind: "ring", x: 81, y: 89, size: 4.5, color: POP.pink },
  ],
  [
    {
      kind: "stars",
      points: [
        [4, 85],
        [37, -7],
        [96, 12],
        [92, 65],
      ],
      ring: 2,
      color: POP.lime,
      nodes: POP.yellow,
      ringColor: POP.pink,
    },
  ],
  [
    { kind: "half", x: 8, y: 5, size: 5.5, turn: -50, color: POP.cyan },
    { kind: "plus", x: 48, y: 90, size: 4, color: POP.yellow },
  ],
  [{ kind: "frame", x: 12, y: 5, x2: 90, y2: 96, color: POP.violet }],
  [
    { kind: "twinkle", x: -2, y: 22, size: 7, color: POP.pink },
    { kind: "twinkle", x: 102, y: 11, size: 5, color: POP.lime },
    { kind: "twinkle", x: 104, y: 77, size: 6, color: POP.yellow },
    { kind: "twinkle", x: 12, y: 93, size: 4, color: POP.cyan },
  ],
];

// How long a tapped letter keeps its doodles out on a touch screen.
const TAP_DOODLE_MS = 1700;

// How long to wait for the images before starting anyway.
const LOAD_FAILSAFE_MS = 2500;
// Counted from the first letter taking off: the last letter has settled by
// about one second, which is when the photo pops.
const PHOTO_AT_MS = 1000;
const REST_AT_MS = PHOTO_AT_MS + 400;
// How long the Smiski glows before the lights come back up.
const GLOW_MS = 6500;
// How long the page takes to fade out before going to another page.
const LEAVE_MS = 240;
// Coming back from Experience: how long the finished page waits out of sight
// before it settles in, so every piece is in place first.
const BACK_SETTLE_AT_MS = 80;

const INSTANT = { duration: 0 };

type LetterCustom = { rot: number; from: { x: number; y: number; r: number }; still: boolean };
type RiseCustom = { still: boolean; delay: number };

// The "scatter in" from the live site, unchanged: the letters go one after
// another, left to right, each flying in from its own offset and angle and
// springing into its resting tilt.
const nameGroup: Variants = {
  hidden: {},
  show: (still: boolean) => ({
    transition: still ? INSTANT : { staggerChildren: 0.085, delayChildren: 0.04 },
  }),
};

const letterMove: Variants = {
  hidden: (c: LetterCustom) => ({ opacity: 0, x: c.from.x, y: c.from.y, rotate: c.from.r, scale: 0.7 }),
  show: (c: LetterCustom) => ({
    opacity: 1,
    x: 0,
    y: 0,
    rotate: c.rot,
    scale: 1,
    transition: c.still ? INSTANT : { type: "spring", stiffness: 260, damping: 18, mass: 0.9 },
  }),
};

// The photo pop: small and tilted, a quick overshoot, then flat and square.
const photoPop: Variants = {
  hidden: { opacity: 0, scale: 0.82, rotate: -4 },
  show: (still: boolean) =>
    still
      ? { opacity: 1, scale: 1, rotate: 0, transition: INSTANT }
      : {
          opacity: 1,
          scale: [0.82, 1.045, 1],
          rotate: [-4, 1.2, 0],
          transition: {
            duration: 0.52,
            times: [0, 0.4, 1],
            ease: ["easeOut", "easeInOut"],
            opacity: { duration: 0.14 },
          },
        },
};

// The photo's lean: with a mouse over it, it tips a few degrees toward the
// pointer, as if it stood a little off the page. Kept small on purpose.
const LEAN_SIDE = 4; // degrees, pointer at the left or right edge
const LEAN_TALL = 5; // degrees, pointer at the top or bottom edge
const LEAN_DEPTH = 1400; // px; a longer view flattens the effect
const LEAN_SPRING = { stiffness: 140, damping: 18, mass: 0.6 };

// Caption and links: a short rise as they fade in.
const rise: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: (c: RiseCustom) => ({
    opacity: 1,
    y: 0,
    transition: c.still ? INSTANT : { duration: 0.5, delay: c.delay, ease: [0.22, 1, 0.36, 1] },
  }),
};

// The Smiski lands last, like a sticker pressed onto the line.
const sitDown: Variants = {
  hidden: { opacity: 0, scale: 0 },
  show: (still: boolean) => ({
    opacity: 1,
    scale: 1,
    transition: still ? INSTANT : { type: "spring", stiffness: 600, damping: 13, mass: 0.55, delay: 0.45 },
  }),
};

// Resolves once an image has loaded and is ready to paint (or has failed).
function settled(img: HTMLImageElement) {
  const loaded = img.complete
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
  return loaded.then(() => (img.naturalWidth > 0 ? img.decode().catch(() => undefined) : undefined));
}

// A link's word, twice: on hover the first copy rolls up out of sight and the
// second, in the link's own colour, rolls in from below (see .nb-roll in
// home.css). Screen readers get the word once.
function Roll({ children }: { children: string }) {
  return (
    <span className="nb-roll">
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  );
}

// One doodle shape, drawn around 0,0. Everything is a flat fill or a
// square-ended stroke in the doodle's own colour.
function DoodleShape({ kind, size: s }: { kind: DoodleKind; size: number }) {
  const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 3 };
  switch (kind) {
    case "half":
      return <path d={`M${-s} 0A${s} ${s} 0 0 1 ${s} 0Z`} fill="currentColor" />;
    case "circle":
      return <circle r={s} fill="currentColor" />;
    case "ring":
      return <circle r={s} {...stroke} />;
    case "triangle":
      return <path d={`M0 ${-s}L${s * 0.87} ${s * 0.5}L${-s * 0.87} ${s * 0.5}Z`} fill="currentColor" />;
    case "square":
      return <rect x={-s / 2} y={-s / 2} width={s} height={s} fill="currentColor" />;
    case "plus":
      return <path d={`M0 ${-s}V${s}M${-s} 0H${s}`} {...stroke} />;
    case "zigzag": {
      const t = s / 2;
      return <path d={`M${-s} ${t / 2}l${t} ${-t}l${t} ${t}l${t} ${-t}l${t} ${t}`} {...stroke} />;
    }
    case "dots":
      return (
        <>
          {[-1, 0, 1].flatMap((col) =>
            [-1, 0, 1].map((row) => (
              <circle key={`${col}${row}`} cx={col * s} cy={row * s} r={1.5} fill="currentColor" />
            )),
          )}
        </>
      );
  }
}

// A constellation: a thin line through the points, a dot on each, and a
// slowly turning dashed ring round one of them.
function StarLines({ stars: s }: { stars: StarsDoodle }) {
  const [ringX, ringY] = s.points[s.ring];
  return (
    <>
      <path
        className="nb-line"
        pathLength={1}
        d={`M${s.points.map((p) => p.join(" ")).join("L")}`}
        style={{ color: s.color }}
      />
      {s.points.map(([x, y], n) => (
        <g key={n} className="nb-doodle" style={{ color: s.nodes, "--n": n + 1 } as CSSProperties}>
          <circle cx={x} cy={y} r={2.8} fill="currentColor" />
        </g>
      ))}
      <g className="nb-doodle" style={{ color: s.ringColor, "--n": s.points.length + 1 } as CSSProperties}>
        <circle className="nb-spin nb-dashed" cx={ringX} cy={ringY} r={7.5} />
      </g>
    </>
  );
}

// A selection box: the frame draws itself round the letter, then a handle
// pops onto each corner, going round from the top left.
function SelectionFrame({ frame: f }: { frame: FrameDoodle }) {
  const corners = [
    [f.x, f.y],
    [f.x2, f.y],
    [f.x2, f.y2],
    [f.x, f.y2],
  ];
  const handle = 6;
  return (
    <g style={{ color: f.color }}>
      <path className="nb-line" pathLength={1} d={`M${f.x} ${f.y}H${f.x2}V${f.y2}H${f.x}Z`} />
      {corners.map(([x, y], n) => (
        <g key={n} className="nb-doodle" style={{ "--n": n + 3 } as CSSProperties}>
          <rect className="nb-handle" x={x - handle / 2} y={y - handle / 2} width={handle} height={handle} />
        </g>
      ))}
    </g>
  );
}

// One sparkle: a four-point star with pinched-in sides. "n" is its place in
// the letter's set, which staggers the blinking (home.css).
function Twinkle({ twinkle: t, n }: { twinkle: TwinkleDoodle; n: number }) {
  const r = t.size;
  const pinch = r * 0.16;
  return (
    <g className="nb-twinkles" transform={`translate(${t.x} ${t.y})`} style={{ color: t.color }}>
      <path
        className="nb-twinkle"
        style={{ "--n": n } as CSSProperties}
        d={`M0 ${-r}Q${pinch} ${-pinch} ${r} 0Q${pinch} ${pinch} 0 ${r}Q${-pinch} ${pinch} ${-r} 0Q${-pinch} ${-pinch} 0 ${-r}Z`}
        fill="currentColor"
      />
    </g>
  );
}

// One entry of DOODLES.
function DoodleMark({ doodle: d, n }: { doodle: Doodle; n: number }) {
  if (d.kind === "stars") return <StarLines stars={d} />;
  if (d.kind === "frame") return <SelectionFrame frame={d} />;
  if (d.kind === "twinkle") return <Twinkle twinkle={d} n={n} />;
  return (
    <g className="nb-doodle" style={{ color: d.color, "--n": n } as CSSProperties}>
      <g transform={`translate(${d.x} ${d.y}) rotate(${d.turn ?? 0})`}>
        <DoodleShape kind={d.kind} size={d.size} />
      </g>
    </g>
  );
}

function Arrow() {
  return (
    <svg className="nb-arrow" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M2 8 8 2M3.4 2H8v4.6" />
    </svg>
  );
}

export default function HomeIntro() {
  const root = useRef<HTMLElement>(null);
  const about = useRef<HTMLDialogElement>(null);
  const contact = useRef<HTMLDialogElement>(null);
  const still = useReducedMotion() ?? false;
  // 0 waiting for the images, 1 letters, 2 photo, 3 caption and links
  const [stage, setStage] = useState(0);
  const [glowing, setGlowing] = useState(false);
  // true while the page fades out on its way to Projects or Experience
  const [leaving, setLeaving] = useState(false);
  // Coming back from Experience (returnHome.ts): "hidden" while the finished
  // page waits out of sight, "shown" once it settles in. "no" on a normal visit.
  const [back, setBack] = useState<"no" | "hidden" | "shown">("no");
  // no entrance: for reduced motion, and when coming back from Experience
  const instant = still || back !== "no";
  const router = useRouter();

  const leanX = useSpring(0, LEAN_SPRING);
  const leanY = useSpring(0, LEAN_SPRING);

  // Mouse only: a finger has no hover, and the page stays flat for anyone who
  // asked for less motion.
  const onLean = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (still || stage < 2 || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
    leanY.set((x - 0.5) * 2 * LEAN_SIDE);
    leanX.set((0.5 - y) * 2 * LEAN_TALL);
  };

  const onLeanEnd = () => {
    leanX.set(0);
    leanY.set(0);
  };

  // A mouse brings a letter's doodles out by hovering (home.css). A finger
  // cannot hover, so a tap brings them out for a moment instead. The mark is
  // put straight on the letter, so the page is not drawn again for it.
  const tapped = useRef<{ letter: HTMLElement; timer: number } | null>(null);

  const putDoodlesAway = () => {
    if (!tapped.current) return;
    window.clearTimeout(tapped.current.timer);
    delete tapped.current.letter.dataset.lit;
    tapped.current = null;
  };

  const onLetterTap = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse") return;
    const letter = event.currentTarget;
    putDoodlesAway();
    letter.dataset.lit = "";
    tapped.current = { letter, timer: window.setTimeout(putDoodlesAway, TAP_DOODLE_MS) };
  };

  useEffect(() => () => window.clearTimeout(tapped.current?.timer), []);

  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const returning = cameBackHome();

    const images = Array.from(root.current?.querySelectorAll<HTMLImageElement>("img[data-intro]") ?? []);
    const loaded = Promise.all(images.map(settled));
    const failsafe = new Promise<void>((resolve) => {
      timers.push(window.setTimeout(resolve, LOAD_FAILSAFE_MS));
    });

    Promise.race([loaded, failsafe]).then(() => {
      if (cancelled) return;
      if (reduce) {
        setStage(3);
        return;
      }
      if (returning) {
        // put everything in place while hidden, then let the page settle in
        setBack("hidden");
        setStage(3);
        timers.push(window.setTimeout(() => setBack("shown"), BACK_SETTLE_AT_MS));
        return;
      }
      setStage(1);
      timers.push(window.setTimeout(() => setStage(2), PHOTO_AT_MS));
      timers.push(window.setTimeout(() => setStage(3), REST_AT_MS));
    });

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // The glow ends by itself.
  useEffect(() => {
    if (!glowing) return;
    const id = window.setTimeout(() => setGlowing(false), GLOW_MS);
    return () => window.clearTimeout(id);
  }, [glowing]);

  // Projects and Experience: fade this page out, then go. A click that opens a
  // new tab or window is left alone, and so is everyone with reduced motion.
  const leaveTo = (href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (still || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setLeaving(true);
    window.setTimeout(() => router.push(href), LEAVE_MS);
  };

  // Coming back with the browser's Back button can bring this page out of
  // storage still faded out, so show it again. Also show it again if the next
  // page never arrives.
  useEffect(() => {
    const show = () => setLeaving(false);
    window.addEventListener("pageshow", show);
    const giveUp = leaving ? window.setTimeout(show, 6000) : 0;
    return () => {
      window.removeEventListener("pageshow", show);
      window.clearTimeout(giveUp);
    };
  }, [leaving]);

  const openAbout = () => {
    const dialog = about.current;
    if (dialog && !dialog.open) dialog.showModal();
  };

  const openContact = () => {
    const dialog = contact.current;
    if (dialog && !dialog.open) dialog.showModal();
  };

  // The page always opens on the start screen. The other pages' "About" link
  // still points at /#about; that used to open About me on arrival, and on
  // every reload after it. Now the "#about" is only tidied out of the address.
  useEffect(() => {
    if (window.location.hash === "#about") {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <main
        ref={root}
        className="nb-home"
        data-glow={glowing ? "on" : undefined}
        data-leaving={leaving ? "on" : undefined}
        data-back={back === "hidden" ? "on" : undefined}
      >
        <div className="nb-stage">
          <motion.h1
            className="nb-name"
            variants={nameGroup}
            custom={instant}
            initial="hidden"
            animate={stage >= 1 ? "show" : "hidden"}
          >
            <span className="sr-only">Nabiha Sharif</span>
            {LETTERS.map((l, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                className={`nb-letter nb-anim${l.char === "i" ? " nb-letter--i" : ""}`}
                variants={letterMove}
                custom={{ rot: l.rotate, from: l.from, still: instant } satisfies LetterCustom}
                whileHover={still ? undefined : { rotate: 0, scale: 1.08 }}
                transition={{ type: "spring", stiffness: 200 }}
                onPointerDown={onLetterTap}
              >
                {/* a plain <img>: the original cut-out, untouched, and easy to wait for */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  data-intro
                  src={l.src}
                  alt=""
                  width={l.w}
                  height={l.h}
                  draggable={false}
                />
                <svg className="nb-doodles" viewBox={`0 0 ${l.char === "i" ? 56 : 100} 100`} focusable="false">
                  {DOODLES[i].map((d, n) => (
                    <DoodleMark key={n} doodle={d} n={n} />
                  ))}
                </svg>
              </motion.span>
            ))}
          </motion.h1>

          <figure className="nb-portrait">
            <motion.div
              className="nb-frame nb-anim"
              variants={photoPop}
              custom={instant}
              initial="hidden"
              animate={stage >= 2 ? "show" : "hidden"}
              style={{ rotateX: leanX, rotateY: leanY, transformPerspective: LEAN_DEPTH }}
              onPointerMove={onLean}
              onPointerLeave={onLeanEnd}
            >
              <Image
                data-intro
                src={portrait}
                alt="Nabiha in a black suit, sitting on a stone ledge outside a campus building and smiling"
                fill
                preload
                loading="eager"
                fetchPriority="high"
                sizes="(max-width: 640px) 100vw, (max-width: 1190px) 84vw, 1000px"
              />
            </motion.div>
            <motion.figcaption
              className="nb-caption nb-anim"
              variants={rise}
              custom={{ still: instant, delay: 0 } satisfies RiseCustom}
              initial="hidden"
              animate={stage >= 3 ? "show" : "hidden"}
            >
              <span>Product · Data Science · AI/ML</span>
              <span>
                <span aria-hidden="true">Studying @ UC Berkeley</span>
                <span className="sr-only">Studying at UC Berkeley</span>
              </span>
            </motion.figcaption>
          </figure>

          <motion.nav
            className="nb-nav nb-anim"
            aria-label="Portfolio"
            variants={rise}
            custom={{ still: instant, delay: 0.08 } satisfies RiseCustom}
            initial="hidden"
            animate={stage >= 3 ? "show" : "hidden"}
          >
            <button type="button" className="nb-link nb-link--about" aria-haspopup="dialog" onClick={openAbout}>
              <Roll>About me</Roll> <Arrow />
            </button>
            <Link className="nb-link nb-link--experience" href="/experience" onClick={leaveTo("/experience")}>
              <Roll>Experience</Roll> <Arrow />
            </Link>
            <Link className="nb-link nb-link--projects" href="/projects" onClick={leaveTo("/projects")}>
              <Roll>Projects</Roll> <Arrow />
            </Link>
            <button type="button" className="nb-link nb-link--contact" aria-haspopup="dialog" onClick={openContact}>
              <Roll>Contact</Roll> <Arrow />
            </button>
            {/* The Smiski is his own button, sitting at the far right end of the
                line. He comes last so the keyboard reaches the four links first. */}
            <motion.button
              type="button"
              className="nb-sitter"
              aria-label="Make the Smiski glow"
              aria-pressed={glowing}
              variants={sitDown}
              custom={instant}
              onClick={() => setGlowing((on) => !on)}
            >
              <Image src={sitter} alt="" sizes="44px" />
            </motion.button>
          </motion.nav>
        </div>
      </main>

      <SlowColorCursor />
      <AboutGallery ref={about} />
      <ContactPanel ref={contact} />
    </MotionConfig>
  );
}
