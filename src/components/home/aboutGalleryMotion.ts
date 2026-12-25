/*
  The motion behind the About Me wall (see AboutGallery.tsx).

  The pictures sit on an invisible ball in the middle of a black screen. The
  ball stays where it is and spins: slowly by itself, and wherever you send it
  when you drag, flick, scroll or press an arrow key. With a mouse it also tips
  gently toward the pointer, without being dragged. Every picture keeps facing
  you. The ones at the front are large and bright; the ones round the back are
  small and dim, and show through the gaps.

  Click a picture and the ball turns to bring it to the front, where it lifts
  and the rest dim. Click it again, or the black, to let go.

  For people who ask for reduced motion none of this runs. The pictures are laid
  out as a plain grid instead (the CSS does that, from data-still).
*/

type Vec = [number, number, number]; // x right, y down, z toward you
type Quat = [number, number, number, number]; // a rotation, as x y z w
type Spin = { x: number; y: number }; // turning speed about each screen axis, radians per ms
type Point = { x: number; y: number }; // a place on screen, in px

type Tile = {
  el: HTMLButtonElement;
  index: number;
  aspect: number; // width / height
  size: number; // 1 = the base size
  at: Vec; // its fixed place on the ball
  lift: number; // 0..1, how far it has risen as the picked picture
};

export type AboutGalleryHandle = {
  step: (direction: number) => void;
  // Start the exit: the pictures fall back into the middle. Returns how long
  // it takes in ms (0 when there is nothing to play), after which to close.
  leave: () => number;
  destroy: () => void;
};

// Base sizes are handed out in this order, so neighbours never match.
const SIZES = [1.12, 0.9, 1.02, 0.84, 1.08, 0.94, 1.0, 0.86, 1.1, 0.88, 0.98, 1.06, 0.92];
// Each picture is placed this angle on from the last, winding round the ball.
// It is the angle sunflower seeds use, and it spreads any number evenly.
const GOLDEN_ANGLE = 2.39996;
// How much nearer pictures grow: 1.49x at the very front, 0.75x at the back.
const PERSPECTIVE = 0.33;
// How dark a picture at the very back gets (0 = not at all, 1 = black).
const BACK_SHADE = 0.74;

// The slow turn the ball settles into when left alone, and the fastest it goes.
const IDLE_SPEED = 0.00011;
const MAX_SPEED = 0.011;
// How long a flick takes to die down to the idle turn.
const SPIN_FADE_MS = 720;
// How quickly the ball turns to a picked picture, and unrolls as it opens.
const TURN_MS = 210;
const OPEN_TURN_MS = 420;
const OPEN_TWIST = 1.25;
// A scroll of one px, or one arrow press, adds this much turning speed.
const WHEEL_PUSH = 0.000005;
const ARROW_PUSH = 0.0009;
// The entrance: each picture flies out from the middle, one after another.
const INTRO_MS = 1000;
// It starts a beat after the screen begins to darken.
const INTRO_WAIT_MS = 140;
// The exit: they all fall back into the middle and fade.
const LEAVE_MS = 620;
const INTRO_STAGGER_MS = 45;
// How much the picked picture grows.
const LIFT_SCALE = 0.14;
// The lean: with a mouse, the whole ball tips toward the pointer without being
// dragged. This is the tip, in radians, with the pointer at the edge of the
// screen (0.32 is about 18 degrees), and how softly it follows.
const LEAN_MAX = 0.32;
const LEAN_MS = 280;
// With a picture picked the ball leans less, so the picture stays put.
const LEAN_PICKED = 0.4;

// How far the pictures reach from the ball's middle, up or down, in radii.
const REACH = 1.3;
// On a short phone the ball shrinks to stay clear of the words, but never
// below this share of the screen's width.
const MIN_RADIUS = 0.25;

const clamp = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value));
const easeOut = (t: number) => 1 - (1 - t) ** 4;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

// --- a little rotation maths -------------------------------------------------

// Do `b`, then `a`.
const combine = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

const tidy = (q: Quat): Quat => {
  const length = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / length, q[1] / length, q[2] / length, q[3] / length];
};

// A turn of `angle` radians about the axis (x, y, z).
const turn = (x: number, y: number, z: number, angle: number): Quat => {
  const length = Math.hypot(x, y, z);
  if (!length) return [0, 0, 0, 1];
  const s = Math.sin(angle / 2) / length;
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
};

// Where the point `v` ends up after the rotation `q`.
const rotate = (q: Quat, v: Vec): Vec => {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
};

// How far apart two rotations are, in radians.
const gap = (a: Quat, b: Quat) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));

// Part of the way from `a` to `b`, the short way round.
const toward = (a: Quat, b: Quat, t: number): Quat => {
  const sign = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  return tidy([
    a[0] + (b[0] * sign - a[0]) * t,
    a[1] + (b[1] * sign - a[1]) * t,
    a[2] + (b[2] * sign - a[2]) * t,
    a[3] + (b[3] * sign - a[3]) * t,
  ]);
};

// The rotation that, added to `q`, brings the point `at` to face you.
const facing = (q: Quat, at: Vec): Quat => {
  const now = rotate(q, at);
  const angle = Math.acos(clamp(-1, now[2], 1));
  // straight behind: any sideways turn will do
  if (Math.hypot(now[0], now[1]) < 1e-5) return now[2] > 0 ? q : tidy(combine(turn(0, 1, 0, Math.PI), q));
  return tidy(combine(turn(now[1], -now[0], 0, angle), q));
};

// A drag of (dx, dy) px, as a turning axis: the front follows the finger.
const dragAxis = (dx: number, dy: number): Spin => ({ x: -dy, y: dx });

// -----------------------------------------------------------------------------

export function mountAboutGallery(
  dialog: HTMLDialogElement,
  viewport: HTMLDivElement,
  onSelect: (index: number | null) => void,
): AboutGalleryHandle {
  const elements = Array.from(viewport.querySelectorAll<HTMLButtonElement>("[data-gallery-tile]"));
  const tiles: Tile[] = elements.map((el, index) => {
    // wind the pictures round the ball from front to back
    const z = 1 - (2 * index + 1) / elements.length;
    const ring = Math.sqrt(1 - z * z);
    const angle = index * GOLDEN_ANGLE;
    return {
      el,
      index,
      aspect: Number(el.dataset.aspect) || 1,
      size: SIZES[index % SIZES.length],
      at: [Math.cos(angle) * ring, Math.sin(angle) * ring, z],
      lift: 0,
    };
  });
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  // the ball as it first appears: the first picture at the front
  const home: Quat = tiles.length ? facing([0, 0, 0, 1], tiles[0].at) : [0, 0, 0, 1];

  let width = 0;
  let radius = 1; // of the ball, in px
  let wordsHeight = 0; // of the opening words and the arrows under them, on a phone
  let pull = 0.005; // radians the ball turns per px dragged
  let facingNow: Quat = home; // how the ball is turned
  let goal: Quat | null = null; // where it is being turned to, if anywhere
  let goalMs = TURN_MS;
  let spin: Spin = { x: 0, y: 0 };
  let idle: Spin = { x: IDLE_SPEED * 0.28, y: IDLE_SPEED * 0.96 };
  let selected: number | null = null;
  let openedAt = 0;
  let leavingAt = 0; // 0 = not leaving
  let centre: Point = { x: 0, y: 0 }; // of the ball, inside the viewport
  let lean: Point = { x: 0, y: 0 }; // how far it is tipped now: -1 to 1 each way
  let leanTo: Point = { x: 0, y: 0 }; // and where the pointer is asking it to be
  let frame = 0;
  let previousFrame = 0;
  let suppressClick = false;
  let drag: { id: number; start: Point; last: Point; at: number; velocity: Point; moved: boolean } | null = null;

  const still = () => reduceMotion.matches;

  function paint(now: number) {
    if (!dialog.open || still() || !width) return;
    // the lean is laid over the ball's own turning, and never changes it
    const tip = Math.hypot(lean.x, lean.y);
    const leanAxis = dragAxis(lean.x, lean.y);
    const picked = selected === null ? 1 : LEAN_PICKED;
    const view = tip > 1e-4 ? combine(turn(leanAxis.x, leanAxis.y, 0, tip * LEAN_MAX * picked), facingNow) : facingNow;
    for (const tile of tiles) {
      const started = (now - openedAt - tile.index * INTRO_STAGGER_MS) / INTRO_MS;
      const leaving = leavingAt ? clamp(0, (now - leavingAt) / LEAVE_MS, 1) : 0;
      const arrived = easeOut(clamp(0, started, 1)) * (1 - easeInOut(leaving));
      const [x, y, z] = rotate(view, tile.at);
      const near = 1 / (1 - PERSPECTIVE * z);
      const reach = radius * near * arrived;
      const scale = near * (0.3 + 0.7 * arrived) * (1 + LIFT_SCALE * tile.lift);
      const style = tile.el.style;
      style.transform = `translate3d(${(x * reach).toFixed(2)}px,${(y * reach).toFixed(2)}px,0) translate(-50%,-50%) scale(${scale.toFixed(4)})`;
      style.opacity = String(clamp(0, started * 3, 1) * (1 - leaving) ** 1.5);
      style.zIndex = String(tile.index === selected ? 3000 : Math.round((z + 1) * 1000));
      // Rounding can leave z a hair past 1 for a picture dead on the front.
      // Without the clamp that is a negative number to a power: not a number,
      // which the browser reads as a fully black picture.
      const back = clamp(0, (1 - z) / 2, 1);
      style.setProperty("--shade", (back ** 1.15 * BACK_SHADE * (1 - tile.lift)).toFixed(3));
    }
  }

  // A phone has the opening words under the ball, not beside it. Where they
  // would meet, the ball moves up and shrinks to fit the space above them.
  function fitAboveWords(height: number) {
    const header = dialog.querySelector<HTMLElement>(".nb-about-header");
    const words = dialog.querySelector<HTMLElement>(".nb-about-caption");
    if (!header || !words || !tiles.length) return;
    // a picked picture's words are short; keep the opening ones' measure
    if (selected === null || !wordsHeight) {
      // About me grows a little as it opens (nb-about-zoom in home.css), and
      // this runs while it is still small: measure as if it were full size
      const box = viewport.getBoundingClientRect();
      const zoom = box.width / viewport.offsetWidth || 1;
      wordsHeight = height - (words.getBoundingClientRect().top - box.top) / zoom;
    }
    const top = header.offsetHeight;
    const bottom = height - wordsHeight - 8;
    const middle = tiles[0].el.offsetTop;
    if (middle + radius * REACH <= bottom) return;
    radius = Math.min(radius, Math.max((bottom - top) / (2 * REACH), width * MIN_RADIUS));
    viewport.style.setProperty("--ball-y", `${Math.max(top + radius * REACH, Math.min(middle, bottom - radius * REACH)).toFixed(1)}px`);
  }

  // Size the ball and the pictures for the current window.
  function measure() {
    width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (!width || !height || still()) return;
    radius = Math.min(width * 0.36, height * 0.27, 300);
    viewport.style.removeProperty("--ball-y"); // back to the place home.css gives it
    if (width <= 620 && height > 480) fitAboveWords(height);
    // so a picture at the front stays roughly under the finger that drags it
    pull = 1 / (radius * 1.4);
    const unit = radius * 0.56;
    // every picture is placed from the ball's middle, so the first one's
    // untransformed position is that middle
    if (tiles.length) centre = { x: tiles[0].el.offsetLeft, y: tiles[0].el.offsetTop };
    for (const tile of tiles) {
      // every picture of one size covers the same area, whatever its shape
      const w = unit * tile.size * Math.sqrt(tile.aspect);
      tile.el.style.width = `${w.toFixed(1)}px`;
      tile.el.style.height = `${(w / tile.aspect).toFixed(1)}px`;
    }
    paint(performance.now());
  }

  function tick(now: number) {
    frame = 0;
    if (!dialog.open || still()) return;
    const elapsed = previousFrame ? Math.min(48, now - previousFrame) : 16;
    previousFrame = now;
    let turning = false;

    if (drag?.moved) {
      turning = true; // the finger turns the ball directly, in onPointerMove
    } else if (goal) {
      facingNow = toward(facingNow, goal, 1 - Math.exp(-elapsed / goalMs));
      if (gap(facingNow, goal) < 0.002) {
        facingNow = goal;
        goal = null;
      }
      turning = true;
    } else {
      // a flick dies down to the slow idle turn, or to nothing while one is picked
      const rest = selected === null ? idle : { x: 0, y: 0 };
      const fade = 1 - Math.exp(-elapsed / SPIN_FADE_MS);
      spin = { x: spin.x + (rest.x - spin.x) * fade, y: spin.y + (rest.y - spin.y) * fade };
      const speed = Math.hypot(spin.x, spin.y);
      if (speed > 1e-6) {
        facingNow = tidy(combine(turn(spin.x, spin.y, 0, speed * elapsed), facingNow));
        turning = true;
      }
    }

    let lifting = false;
    const rise = 1 - Math.exp(-elapsed / 130);
    for (const tile of tiles) {
      const to = tile.index === selected ? 1 : 0;
      tile.lift += (to - tile.lift) * rise;
      if (Math.abs(to - tile.lift) > 0.004) lifting = true;
      else tile.lift = to;
    }

    // the lean follows the pointer softly
    const follow = 1 - Math.exp(-elapsed / LEAN_MS);
    lean = { x: lean.x + (leanTo.x - lean.x) * follow, y: lean.y + (leanTo.y - lean.y) * follow };
    const leaning = Math.hypot(leanTo.x - lean.x, leanTo.y - lean.y) > 0.002;
    if (!leaning) lean = leanTo;

    const arriving = leavingAt > 0 || now - openedAt < INTRO_MS + tiles.length * INTRO_STAGGER_MS + 40;
    paint(now);

    // With a picture picked and everything at rest there is nothing to draw.
    if (turning || lifting || arriving || leaning) frame = requestAnimationFrame(tick);
    else previousFrame = 0;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function setSelected(index: number | null) {
    selected = index;
    if (index === null) delete viewport.dataset.focus;
    else viewport.dataset.focus = "true";
    onSelect(index);
  }

  // Pick a picture and turn the ball to bring it to the front.
  function select(index: number) {
    const tile = tiles[index];
    if (!tile) return;
    setSelected(index);
    if (still()) {
      tile.el.scrollIntoView({ block: "nearest", behavior: "instant" });
      return;
    }
    spin = { x: 0, y: 0 };
    goal = facing(facingNow, tile.at);
    goalMs = TURN_MS;
    schedule();
  }

  function clear() {
    if (selected === null) return;
    setSelected(null);
    schedule();
  }

  function leave() {
    if (still() || !dialog.open) return 0;
    if (!leavingAt) leavingAt = performance.now();
    schedule();
    return LEAVE_MS;
  }

  function step(direction: number) {
    const count = tiles.length;
    const from = selected ?? (direction > 0 ? -1 : 0);
    select((((from + direction) % count) + count) % count);
  }

  // Give the ball a shove about `axis`, capped at the top speed.
  function push(axis: Spin, amount: number) {
    goal = null;
    const next = { x: spin.x + axis.x * amount, y: spin.y + axis.y * amount };
    const speed = Math.hypot(next.x, next.y);
    const cap = speed > MAX_SPEED ? MAX_SPEED / speed : 1;
    spin = { x: next.x * cap, y: next.y * cap };
    // keep idling the way it was last sent
    if (speed > IDLE_SPEED * 2) idle = { x: (next.x / speed) * IDLE_SPEED, y: (next.y / speed) * IDLE_SPEED };
    schedule();
  }

  function onKey(event: KeyboardEvent) {
    const directions: Record<string, Point> = {
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
    };
    const direction = directions[event.key];
    if (!direction && event.key !== "Home") return;
    if (still()) return; // the plain grid scrolls by itself
    event.preventDefault();
    clear();
    if (event.key === "Home") {
      spin = { x: 0, y: 0 };
      goal = home;
      goalMs = TURN_MS;
      schedule();
    } else {
      push(dragAxis(direction.x, direction.y), ARROW_PUSH);
    }
  }

  function onWheel(event: WheelEvent) {
    if (still() || event.ctrlKey || event.metaKey || drag?.moved) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
    clear();
    // scrolling down sends the front upward, as a page would move
    push(dragAxis(-event.deltaX * unit, -event.deltaY * unit), WHEEL_PUSH);
  }

  // A mouse moving anywhere over the screen tips the ball toward it. Not for
  // touch (there is no pointer to follow), and not while dragging, when the
  // finger is already turning the ball itself.
  function onAim(event: PointerEvent) {
    if (still() || event.pointerType !== "mouse" || !width) return;
    if (drag?.moved) {
      leanTo = { x: 0, y: 0 };
      return;
    }
    const box = viewport.getBoundingClientRect();
    leanTo = {
      x: clamp(-1, (event.clientX - box.left - centre.x) / (box.width / 2), 1),
      y: clamp(-1, (event.clientY - box.top - centre.y) / (box.height / 2), 1),
    };
    schedule();
  }

  function onAimEnd() {
    leanTo = { x: 0, y: 0 };
    schedule();
  }

  function onPointerDown(event: PointerEvent) {
    if (still() || !event.isPrimary || event.button !== 0) return;
    const point = { x: event.clientX, y: event.clientY };
    suppressClick = false;
    drag = { id: event.pointerId, start: point, last: point, at: event.timeStamp, velocity: { x: 0, y: 0 }, moved: false };
  }

  function onPointerMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.start.x, event.clientY - drag.start.y) < 6) return;
      drag.moved = true;
      drag.last = { x: event.clientX, y: event.clientY };
      drag.at = event.timeStamp;
      goal = null;
      spin = { x: 0, y: 0 };
      clear();
      viewport.dataset.dragging = "true";
      // Keeps the drag going if the pointer leaves the window. Some pointers
      // cannot be captured; the drag still works without it.
      try {
        viewport.setPointerCapture(drag.id);
      } catch {}
    }
    const dx = event.clientX - drag.last.x;
    const dy = event.clientY - drag.last.y;
    const elapsed = Math.max(8, event.timeStamp - drag.at);
    // px per ms, smoothed so one jumpy sample does not decide the flick
    drag.velocity = {
      x: drag.velocity.x * 0.4 + (dx / elapsed) * 0.6,
      y: drag.velocity.y * 0.4 + (dy / elapsed) * 0.6,
    };
    drag.last = { x: event.clientX, y: event.clientY };
    drag.at = event.timeStamp;
    const axis = dragAxis(dx, dy);
    facingNow = tidy(combine(turn(axis.x, axis.y, 0, Math.hypot(dx, dy) * pull), facingNow));
    schedule();
  }

  function endDrag(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const gesture = drag;
    drag = null;
    delete viewport.dataset.dragging;
    if (!gesture.moved) return;
    suppressClick = true;
    if (viewport.hasPointerCapture(gesture.id)) viewport.releasePointerCapture(gesture.id);
    // a flick keeps the ball spinning; a drag that stopped first does not
    if (event.type === "pointerup" && event.timeStamp - gesture.at < 90) {
      push(dragAxis(gesture.velocity.x, gesture.velocity.y), pull);
    }
    schedule();
  }

  function onClick(event: MouseEvent) {
    if (suppressClick) {
      suppressClick = false;
      if (event.detail !== 0) return; // the click that ends a drag
    }
    const el = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-gallery-tile]");
    if (!el) {
      clear();
      return;
    }
    const index = tiles.findIndex((tile) => tile.el === el);
    if (index === selected) clear();
    else select(index);
  }

  // Tabbing onto a picture picks it, so keyboard users see what they are on.
  function onFocusIn(event: FocusEvent) {
    const el = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-gallery-tile]");
    if (!el || !el.matches(":focus-visible")) return;
    const index = tiles.findIndex((tile) => tile.el === el);
    if (index !== selected) select(index);
  }

  // Runs when the dialog opens or closes, and when the motion setting changes.
  function reset() {
    cancelAnimationFrame(frame);
    frame = previousFrame = 0;
    drag = null;
    delete viewport.dataset.dragging;
    suppressClick = false;
    leavingAt = 0;
    lean = { x: 0, y: 0 };
    leanTo = { x: 0, y: 0 };
    viewport.dataset.still = String(still());
    spin = { x: 0, y: 0 };
    for (const tile of tiles) {
      tile.lift = 0;
      if (still()) tile.el.removeAttribute("style");
    }
    setSelected(null);
    if (!dialog.open) return;
    viewport.scrollTop = 0;
    // it opens a little twisted and unrolls to its starting pose
    facingNow = tidy(combine(turn(0.25, 1, 0, -OPEN_TWIST), home));
    goal = home;
    goalMs = OPEN_TURN_MS;
    openedAt = performance.now() + INTRO_WAIT_MS;
    measure();
    schedule();
  }

  const sizeObserver = new ResizeObserver(measure);
  const openObserver = new MutationObserver(reset);
  sizeObserver.observe(viewport);
  openObserver.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  reduceMotion.addEventListener("change", reset);
  dialog.addEventListener("keydown", onKey);
  dialog.addEventListener("pointermove", onAim);
  dialog.addEventListener("pointerleave", onAimEnd);
  viewport.addEventListener("wheel", onWheel, { passive: false });
  viewport.addEventListener("pointerdown", onPointerDown);
  viewport.addEventListener("pointermove", onPointerMove);
  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);
  viewport.addEventListener("lostpointercapture", endDrag);
  viewport.addEventListener("click", onClick);
  viewport.addEventListener("focusin", onFocusIn);
  reset();

  return {
    step,
    leave,
    destroy() {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      openObserver.disconnect();
      reduceMotion.removeEventListener("change", reset);
      dialog.removeEventListener("keydown", onKey);
      dialog.removeEventListener("pointermove", onAim);
      dialog.removeEventListener("pointerleave", onAimEnd);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("pointerdown", onPointerDown);
      viewport.removeEventListener("pointermove", onPointerMove);
      viewport.removeEventListener("pointerup", endDrag);
      viewport.removeEventListener("pointercancel", endDrag);
      viewport.removeEventListener("lostpointercapture", endDrag);
      viewport.removeEventListener("click", onClick);
      viewport.removeEventListener("focusin", onFocusIn);
    },
  };
}
