/*
  The motion behind the About Me wall (see AboutGallery.tsx).

  The pictures are scattered in a loose cluster on a black screen, in different
  sizes. Drag, scroll or use the arrow keys to move the wall. Bigger pictures
  count as closer: they sit on top and move a little faster than the small ones
  behind, which gives the wall its depth. The wall has no edge: each picture
  comes back round from the other side.

  Click a picture to bring it to the middle and lift it; the rest dim. Click it
  again, or the black, to let go.

  For people who ask for reduced motion none of this runs. The pictures are laid
  out as a plain grid instead (the CSS does that, from data-still).
*/

type Point = { x: number; y: number };

type Tile = {
  el: HTMLButtonElement;
  index: number;
  aspect: number; // width / height
  size: number; // 1 = the base size
  depth: number; // how fast it moves with the wall; bigger = closer
  base: Point; // its place in the cluster, in px from the middle
  lift: number; // 0..1, how far it has risen as the picked picture
};

export type AboutGalleryHandle = {
  step: (direction: number) => void;
  destroy: () => void;
};

// Sizes are handed out in this order, so neighbours never match.
const SIZES = [1.32, 0.8, 1.06, 0.64, 1.18, 0.86, 1.0, 0.7, 1.24, 0.66, 0.94, 1.1, 0.76];
const SMALLEST = 0.64;
const LARGEST = 1.32;
// Each picture is placed this angle on from the last, spiralling outward. It is
// the angle sunflower seeds use, and it spreads any number of pictures evenly.
const GOLDEN_ANGLE = 2.39996;

// How quickly the wall catches up: while dragging, and while gliding after.
const DRAG_MS = 55;
const GLIDE_MS = 240;
// How far a flick carries on after the finger lifts (velocity x this).
const FLICK_MS = 380;
const FLICK_LIMIT = 900;
// The entrance: each picture flies out from the middle, one after another.
const INTRO_MS = 900;
const INTRO_STAGGER_MS = 45;
// How much the picked picture grows.
const LIFT_SCALE = 0.16;
const ARROW_STEP = 150;

const clamp = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value));
// Fold a distance into the half-period on either side of the middle.
const wrap = (value: number, period: number) => value - period * Math.round(value / period);
const easeOut = (t: number) => 1 - (1 - t) ** 4;

export function mountAboutGallery(
  dialog: HTMLDialogElement,
  viewport: HTMLDivElement,
  onSelect: (index: number | null) => void,
): AboutGalleryHandle {
  const tiles: Tile[] = Array.from(viewport.querySelectorAll<HTMLButtonElement>("[data-gallery-tile]")).map(
    (el, index) => {
      const size = SIZES[index % SIZES.length];
      return {
        el,
        index,
        aspect: Number(el.dataset.aspect) || 1,
        size,
        depth: 0.74 + (0.4 * (size - SMALLEST)) / (LARGEST - SMALLEST),
        base: { x: 0, y: 0 },
        lift: 0,
      };
    },
  );
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let width = 0;
  let height = 0;
  let period: Point = { x: 1, y: 1 };
  let camera: Point = { x: 0, y: 0 }; // where the wall is
  let target: Point = { x: 0, y: 0 }; // where it is heading
  let selected: number | null = null;
  let openedAt = 0;
  let frame = 0;
  let previousFrame = 0;
  let suppressClick = false;
  let drag: {
    id: number;
    start: Point;
    origin: Point;
    last: Point;
    at: number;
    velocity: Point;
    moved: boolean;
  } | null = null;

  const still = () => reduceMotion.matches;

  // Where a tile is on screen, in px from the middle, once the entrance is over.
  const place = (tile: Tile): Point => ({
    x: wrap(tile.base.x - camera.x * tile.depth, period.x),
    y: wrap(tile.base.y - camera.y * tile.depth, period.y),
  });

  function paint(now: number) {
    if (!dialog.open || still() || !width) return;
    for (const tile of tiles) {
      const started = (now - openedAt - tile.index * INTRO_STAGGER_MS) / INTRO_MS;
      const arrived = easeOut(clamp(0, started, 1));
      const at = place(tile);
      const scale = (0.3 + 0.7 * arrived) * (1 + LIFT_SCALE * tile.lift);
      const style = tile.el.style;
      style.transform = `translate3d(${at.x * arrived}px,${at.y * arrived}px,0) translate(-50%,-50%) scale(${scale})`;
      style.opacity = String(clamp(0, started * 3, 1));
      style.zIndex = String(tile.index === selected ? 999 : Math.round(tile.size * 100));
    }
  }

  // Size the pictures and lay the cluster out for the current window.
  function measure() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!width || !height || still()) return;

    const unit = clamp(92, Math.min(width, height * 1.25) * 0.165, 215);
    const wide = width >= height;
    const stretch = wide ? { x: 1.42, y: 0.92 } : { x: 0.92, y: 1.3 };
    const spread = unit * 0.6;
    const reach = { x: 0, y: 0 };
    const biggest = { x: 0, y: 0 };

    for (const tile of tiles) {
      // every picture of one size covers the same area, whatever its shape
      const w = unit * tile.size * Math.sqrt(tile.aspect);
      const h = w / tile.aspect;
      tile.el.style.width = `${w.toFixed(1)}px`;
      tile.el.style.height = `${h.toFixed(1)}px`;

      const radius = spread * Math.sqrt(tile.index + 0.3);
      const angle = tile.index * GOLDEN_ANGLE + 0.9;
      tile.base = { x: Math.cos(angle) * radius * stretch.x, y: Math.sin(angle) * radius * stretch.y };

      reach.x = Math.max(reach.x, Math.abs(tile.base.x) + w / 2);
      reach.y = Math.max(reach.y, Math.abs(tile.base.y) + h / 2);
      biggest.x = Math.max(biggest.x, w);
      biggest.y = Math.max(biggest.y, h);
    }

    // A picture comes back round only after it has fully left the screen.
    period = {
      x: Math.max(width + biggest.x * 1.3 + 60, reach.x * 2 + unit),
      y: Math.max(height + biggest.y * 1.3 + 60, reach.y * 2 + unit),
    };
    paint(performance.now());
  }

  function tick(now: number) {
    frame = 0;
    if (!dialog.open || still()) return;
    const elapsed = previousFrame ? Math.min(48, now - previousFrame) : 16;
    previousFrame = now;

    const follow = 1 - Math.exp(-elapsed / (drag?.moved ? DRAG_MS : GLIDE_MS));
    camera.x += (target.x - camera.x) * follow;
    camera.y += (target.y - camera.y) * follow;

    let lifting = false;
    const rise = 1 - Math.exp(-elapsed / 130);
    for (const tile of tiles) {
      const goal = tile.index === selected ? 1 : 0;
      tile.lift += (goal - tile.lift) * rise;
      if (Math.abs(goal - tile.lift) > 0.004) lifting = true;
      else tile.lift = goal;
    }

    const arriving = now - openedAt < INTRO_MS + tiles.length * INTRO_STAGGER_MS + 40;
    const moving = Math.hypot(target.x - camera.x, target.y - camera.y) > 0.3;
    if (!moving) camera = { ...target };
    paint(now);

    if (moving || lifting || arriving || drag?.moved) frame = requestAnimationFrame(tick);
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

  // Pick a picture and bring it to the middle.
  function select(index: number) {
    const tile = tiles[index];
    if (!tile) return;
    setSelected(index);
    if (still()) {
      tile.el.scrollIntoView({ block: "nearest", behavior: "instant" });
      return;
    }
    const at = place(tile);
    target = { x: camera.x + at.x / tile.depth, y: camera.y + at.y / tile.depth };
    schedule();
  }

  function clear() {
    if (selected === null) return;
    setSelected(null);
    schedule();
  }

  function step(direction: number) {
    const count = tiles.length;
    const from = selected ?? (direction > 0 ? -1 : 0);
    select((((from + direction) % count) + count) % count);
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
    if (event.key === "Home") {
      target = { x: 0, y: 0 };
      clear();
    } else {
      target = { x: target.x + direction.x * ARROW_STEP, y: target.y + direction.y * ARROW_STEP };
    }
    schedule();
  }

  function onWheel(event: WheelEvent) {
    if (still() || event.ctrlKey || event.metaKey || drag?.moved) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
    target = { x: target.x + event.deltaX * unit, y: target.y + event.deltaY * unit };
    schedule();
  }

  function onPointerDown(event: PointerEvent) {
    if (still() || !event.isPrimary || event.button !== 0) return;
    const point = { x: event.clientX, y: event.clientY };
    suppressClick = false;
    drag = {
      id: event.pointerId,
      start: point,
      origin: { ...target },
      last: point,
      at: event.timeStamp,
      velocity: { x: 0, y: 0 },
      moved: false,
    };
  }

  function onPointerMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.start.x;
    const dy = event.clientY - drag.start.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      drag.origin = { ...camera };
      // Keeps the drag going if the pointer leaves the window. Some pointers
      // cannot be captured; the drag still works without it.
      try {
        viewport.setPointerCapture(drag.id);
      } catch {}
      viewport.dataset.dragging = "true";
    }
    const elapsed = Math.max(8, event.timeStamp - drag.at);
    // px per ms, smoothed so one jumpy sample does not decide the flick
    drag.velocity = {
      x: drag.velocity.x * 0.4 + ((event.clientX - drag.last.x) / elapsed) * 0.6,
      y: drag.velocity.y * 0.4 + ((event.clientY - drag.last.y) / elapsed) * 0.6,
    };
    drag.last = { x: event.clientX, y: event.clientY };
    drag.at = event.timeStamp;
    target = { x: drag.origin.x - dx, y: drag.origin.y - dy };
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
    // a flick carries on; a drag that stopped first does not
    if (event.type === "pointerup" && event.timeStamp - gesture.at < 90) {
      target = {
        x: target.x - clamp(-FLICK_LIMIT, gesture.velocity.x * FLICK_MS, FLICK_LIMIT),
        y: target.y - clamp(-FLICK_LIMIT, gesture.velocity.y * FLICK_MS, FLICK_LIMIT),
      };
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
    viewport.dataset.still = String(still());
    camera = { x: 0, y: 0 };
    target = { x: 0, y: 0 };
    for (const tile of tiles) {
      tile.lift = 0;
      if (still()) tile.el.removeAttribute("style");
    }
    setSelected(null);
    if (!dialog.open) return;
    viewport.scrollTop = 0;
    openedAt = performance.now();
    measure();
    schedule();
  }

  const sizeObserver = new ResizeObserver(measure);
  const openObserver = new MutationObserver(reset);
  sizeObserver.observe(viewport);
  openObserver.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  reduceMotion.addEventListener("change", reset);
  dialog.addEventListener("keydown", onKey);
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
    destroy() {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      openObserver.disconnect();
      reduceMotion.removeEventListener("change", reset);
      dialog.removeEventListener("keydown", onKey);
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
