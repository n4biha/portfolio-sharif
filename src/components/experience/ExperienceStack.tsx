"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent } from "react";
import Image from "next/image";
import gsap from "gsap";
import { FEATURED_EXPERIENCES } from "@/lib/experiences";
import type { FeaturedExperience } from "@/lib/experiences";
import RichText from "./RichText";
import { glideTo } from "./glideTo";
import { scrollPull } from "./scrollPull";

/*
  The three-card stack at the top of the Experience page, with the line of
  role names above it.

  One number drives everything: `playhead.step`, from 0 (the first card) to 2
  (the last). `paint` reads it and places every card, so a click, an arrow key
  and the scroll wheel all just move that number:

   - the card being left shrinks back a little, tips away and fades;
   - the next card slides up from below the stage and settles on top;
   - the grid behind drifts with it.

  The wheel only moves the cards while there is a card left in that direction.
  On the first card scrolling up, and on the last scrolling down, a new scroll
  is left alone and the page scrolls as usual, so the stack never traps the
  page. The scroll that brought that card in is different: a trackpad flick
  keeps sending wheel events long after the last card has arrived, and those
  are held back until the wheel goes quiet, so flicking through the cards
  never carries on into the page.

  A finger does the same on a phone: the card follows a swipe up, down or
  sideways, one card per swipe. A swipe up only takes the cards once the front
  card's bottom edge is on screen, and a swipe down once its top edge is, so on
  a small phone the page scrolls first and the whole card can be read.

  On a laptop the page's own scroll walks the cards too. The stack holds still
  at the top of the page while an empty track after it is scrolled (the
  holding still is experience.css, as for the "More experience" deck), and
  every card, the first included, has an equal share of that scrolling to
  itself (a little over half a screen) before the next one comes in, taking
  its time; then the page moves on. The cards and the page are kept in step both ways: bring a card
  forward by hand (the wheel over the cards, a role name, an arrow key, a
  swipe) and the page is put where that card belongs, which shows nothing,
  since the stack is holding still. So the next scroll always carries on from
  the card that is showing.

  With reduced motion nothing slides: the cards swap at once, one per gesture.
*/

const ROLES = FEATURED_EXPERIENCES;
const LAST = ROLES.length - 1;
// How long the wheel must be quiet before the next event counts as a new scroll,
// and the longest the end of the stack holds one scroll back from the page.
const WHEEL_QUIET_MS = 180;
const WHEEL_HOLD_MS = 1500;
// The pace of the stack. A wheel moves the cards by its distance over
// WHEEL_TRAVEL (never more than WHEEL_MAX_STEP of a card per event), the cards
// ease after it over FOLLOW seconds, and once it goes quiet they come to rest
// on a whole card over SETTLE seconds. A card a wheel has pulled further than
// WHEEL_COMMIT of the way goes on to the next one rather than back.
const WHEEL_TRAVEL = 400;
const WHEEL_MAX_STEP = 0.55;
const WHEEL_COMMIT = 0.35;
const FOLLOW_SECONDS = 0.75;
const SETTLE_SECONDS = 1.05;
const CHOOSE_SECONDS = 0.9;
// How long a card takes to come in when the page's scroll brings it: slower
// than a click, so scrolling down the page feels unhurried.
const SCROLL_SECONDS = 1.35;
// After a wheel or a finger has moved the cards by hand, how long the page's
// scroll waits before it may move them again.
const HAND_FIRST_MS = 400;
const COLORS = ROLES.map((role) => role.color);

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

// A CSS custom property as a typed inline style.
const cssVar = (name: string, value: string) => ({ [name]: value }) as CSSProperties;

function CardArt({ role }: { role: FeaturedExperience }) {
  const { art } = role;

  if (art.kind === "eko") {
    return (
      <figure className="xp-art xp-art-eko">
        <Image
          className="xp-eko-product"
          src="/images/experience/eko-core-500.png"
          width={500}
          height={647}
          sizes="(max-width: 470px) 75vw, 40vw"
          loading="eager"
          alt="Eko CORE 500 digital stethoscope"
        />
        <Image
          className="xp-eko-logo"
          src="/images/experience/eko-logo.png"
          width={936}
          height={448}
          sizes="96px"
          loading="eager"
          alt="Eko"
        />
        <figcaption className="xp-mono">{art.caption}</figcaption>
      </figure>
    );
  }

  if (art.kind === "ibm") {
    const [minSavings, maxSavings] = art.savingsRange;
    const minCachedCost = 100 - maxSavings;
    const maxCachedCost = 100 - minSavings;

    return (
      <figure className="xp-art xp-art-ibm">
        <div className="xp-ibm-workflow">
          <div className="xp-ibm-feature">
            <Image
              className="xp-ibm-wordmark"
              src="/images/experience/ibm-logo.svg"
              width={1075}
              height={401}
              loading="eager"
              alt="IBM"
            />
            <p className="xp-mono">{art.label}</p>
          </div>
          <div className="xp-ibm-result">
            <strong>
              <span className="sr-only">{minSavings} to {maxSavings} percent</span>
              <span className="xp-ibm-range" aria-hidden="true">
                {minSavings}<span className="xp-ibm-dash">–</span>{maxSavings}<span className="xp-ibm-percent">%</span>
              </span>
            </strong>
            <p>{art.resultLabel}</p>
          </div>
          <dl className="xp-ibm-cost" aria-label="Model cost relative to a full rerun">
            <div>
              <dt>Full rerun</dt>
              <dd>
                <span className="xp-ibm-track" aria-hidden="true"><i /></span>
                <span>100%</span>
              </dd>
            </div>
            <div className="xp-ibm-cost-cached">
              <dt>With caching</dt>
              <dd>
                <span className="xp-ibm-track" aria-hidden="true">
                  <i style={cssVar("--xp-cost-width", `${maxCachedCost}%`)} />
                  <b style={cssVar("--xp-cost-width", `${minCachedCost}%`)} />
                </span>
                <span>{minCachedCost}–{maxCachedCost}%</span>
              </dd>
            </div>
          </dl>
          <ul className="xp-ibm-flow xp-mono" aria-label="IBM project workstreams">
            {art.workstreams.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </div>
      </figure>
    );
  }

  return (
    <figure className="xp-art xp-art-dabble">
      <Image
        className="xp-validation"
        src="/images/experience/dabble-product-validation.png"
        width={920}
        height={674}
        sizes="(max-width: 470px) 90vw, 50vw"
        loading="eager"
        alt={art.alt}
      />
    </figure>
  );
}

export default function ExperienceStack() {
  // Which card is in front. Everything in between two cards is drawn straight
  // onto the elements by `paint`, without a React render per frame.
  const [active, setActive] = useState(0);

  const layoutRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  // the empty stretch of page after the stack that the cards take up while
  // the stack holds still; it has no height where the stack does not hold
  const trackRef = useRef<HTMLDivElement>(null);
  const faceRefs = useRef<(HTMLElement | null)[]>([]);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // Filled in by the effect below: "bring this card to the front".
  const chooseRef = useRef<(index: number) => void>(() => {});

  useEffect(() => {
    const layout = layoutRef.current;
    const stage = stageRef.current;
    const deck = deckRef.current;
    const track = trackRef.current;
    const hero = layout?.parentElement;
    if (!layout || !stage || !deck || !track || !hero) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const playhead = { step: 0 };
    let target = 0;
    let shown = 0;
    let settleTimer: number | undefined;
    // Reduced motion: one card per wheel gesture. The rest of the gesture is
    // swallowed until the wheel has been quiet for a moment.
    let gestureTimer: number | undefined;
    let inGesture = false;
    // Full motion: whether the scroll in progress has moved the cards, when the
    // wheel last spoke, and when it last moved a card.
    let wheelMovedCards = false;
    let lastWheelAt = -Infinity;
    let lastCardMoveAt = -Infinity;

    const paint = () => {
      const step = playhead.step;
      const slideDistance = deck.clientHeight + 12;
      layout.style.setProperty("--xp-grid-offset", `${-step * 19}px`);

      faceRefs.current.forEach((face, index) => {
        if (!face) return;
        const ahead = index - step;
        const behind = clamp(-ahead, 0, 1);
        const incoming = clamp(ahead, 0, 1);
        const y = ahead < 0 ? -23 * behind : incoming * slideDistance;
        face.style.zIndex = String(index + 1);
        face.style.visibility = Math.abs(ahead) >= 1 ? "hidden" : "visible";
        face.style.opacity = String(1 - behind);
        face.style.transform = `translateY(${y}px) scale(${1 - behind * 0.06}) rotateX(${incoming * 4 - behind * 7}deg)`;
        face.style.setProperty("--xp-art-shift", `${behind * 9 - incoming * 9}px`);
      });
    };

    // Paint, and tell React when a different card has come to the front.
    const update = () => {
      paint();
      const nearest = Math.round(playhead.step);
      if (nearest !== shown) {
        shown = nearest;
        setActive(nearest);
      }
    };

    const seek = (step: number, duration: number) => {
      target = clamp(step, 0, LAST);
      if (reduce.matches || duration === 0) {
        gsap.killTweensOf(playhead);
        playhead.step = target;
        update();
        return;
      }
      gsap.to(playhead, { step: target, duration, ease: "power3.out", overwrite: true, onUpdate: update });
    };

    // ---- the page's scroll and the cards, kept in step ----
    // How much scrolling the cards take up while the stack holds still (0
    // where it does not hold), and how far into it the page is.
    const holdLength = () => track.offsetHeight;
    const scrolled = () => -hero.getBoundingClientRect().top;
    // the page has gone on past the stack
    const pastHold = () => scrolled() > holdLength() + 2;
    let handAt = -Infinity;

    // Put the page where a card belongs. While the stack holds still this
    // shows nothing, so it is done at once; from further down it is a glide.
    const pageToCard = (index: number, glide: boolean) => {
      const length = holdLength();
      if (!length) return;
      const y = window.scrollY + hero.getBoundingClientRect().top + (index / LAST) * length;
      if (Math.abs(window.scrollY - y) < 2) return;
      if (scrollPull.lenis) scrollPull.lenis.scrollTo(y, glide ? { duration: 0.9 } : { immediate: true });
      else window.scrollTo({ top: y, behavior: glide ? "smooth" : "instant" });
    };

    const choose = (index: number) => {
      window.clearTimeout(settleTimer);
      // from further down the page, the way back up brings the card with it
      if (holdLength() && pastHold()) {
        pageToCard(index, true);
        return;
      }
      seek(index, CHOOSE_SECONDS);
      pageToCard(index, false);
    };
    chooseRef.current = choose;

    // The page's scroll brings the card for where the page is.
    let frame = 0;
    let placed = false;
    const followPage = () => {
      frame = 0;
      const length = holdLength();
      if (!length) {
        placed = false;
        return;
      }
      // equal shares: rounding to the nearest card would give the first and
      // the last only half as much scrolling as the one between them
      const index = clamp(Math.floor((scrolled() / length) * (LAST + 1)), 0, LAST);
      if (!placed) {
        // arriving part-way down the page: the right card is simply there
        placed = true;
        if (index !== Math.round(target)) seek(index, 0);
        return;
      }
      if (swipe?.axis || performance.now() - handAt < HAND_FIRST_MS) return;
      if (index === Math.round(target)) return;
      window.clearTimeout(settleTimer);
      seek(index, SCROLL_SECONDS);
    };
    const onPageScroll = () => {
      if (!frame) frame = requestAnimationFrame(followPage);
    };

    const onWheel = (event: WheelEvent) => {
      // Leave pinch-zoom and sideways scrolling alone.
      if (!event.cancelable || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      // further down the page the wheel is the page's
      if (holdLength() && pastHold()) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
      const delta = event.deltaY * unit;

      if (reduce.matches) {
        if (inGesture) {
          // Still the same gesture: keep swallowing it so the page stays put.
          event.preventDefault();
          window.clearTimeout(gestureTimer);
          gestureTimer = window.setTimeout(() => (inGesture = false), 160);
          return;
        }
        if ((target <= 0 && delta < 0) || (target >= LAST && delta > 0)) return;
        event.preventDefault();
        inGesture = true;
        gestureTimer = window.setTimeout(() => (inGesture = false), 160);
        seek(Math.round(target) + Math.sign(delta), 0);
        return;
      }

      // A gap in the wheel events is where one scroll ends and the next begins.
      const sameScroll = event.timeStamp - lastWheelAt < WHEEL_QUIET_MS;
      lastWheelAt = event.timeStamp;
      if (!sameScroll) wheelMovedCards = false;

      if ((target <= 0.001 && delta < 0) || (target >= LAST - 0.001 && delta > 0)) {
        // Past either end. The tail of the scroll that brought this card in is
        // held back, for a while at least, so a mouse wheel turned without a
        // pause still gets through to the page.
        if (wheelMovedCards && event.timeStamp - lastCardMoveAt < WHEEL_HOLD_MS) event.preventDefault();
        // Otherwise it is a new scroll: let the page have it.
        return;
      }
      event.preventDefault();
      wheelMovedCards = true;
      lastCardMoveAt = event.timeStamp;
      handAt = performance.now();
      window.clearTimeout(settleTimer);
      seek(target + clamp(delta / WHEEL_TRAVEL, -WHEEL_MAX_STEP, WHEEL_MAX_STEP), FOLLOW_SECONDS);
      // Once the wheel goes quiet, come to rest on a whole card: the next one
      // the way the wheel was going, unless it had barely left the last.
      const rest = delta > 0 ? Math.ceil(target - WHEEL_COMMIT) : Math.floor(target + WHEEL_COMMIT);
      settleTimer = window.setTimeout(() => {
        seek(rest, SETTLE_SECONDS);
        pageToCard(clamp(rest, 0, LAST), false);
      }, 135);
    };

    // ---- swiping ----
    let swipe: {
      id: number;
      x: number;
      y: number;
      from: number; // the card in front when the finger landed
      axis: "x" | "y" | null; // null until the finger has picked a direction
      last: number; // where the finger was, along the axis, and when
      at: number;
      speed: number; // px per ms, positive toward the next card
      moved: number; // px travelled toward the next card
    } | null = null;

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        endSwipe(); // a second finger: a pinch, not a swipe
        return;
      }
      const { identifier, clientX, clientY } = event.touches[0];
      const from = clamp(Math.round(target), 0, LAST);
      swipe = { id: identifier, x: clientX, y: clientY, from, axis: null, last: 0, at: event.timeStamp, speed: 0, moved: 0 };
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!swipe) return;
      const touch = Array.from(event.touches).find((t) => t.identifier === swipe?.id);
      if (!touch) return;
      const dx = swipe.x - touch.clientX;
      const dy = swipe.y - touch.clientY;

      if (!swipe.axis) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 3) return;
        const axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        const forward = (axis === "x" ? dx : dy) > 0;
        const card = deck.getBoundingClientRect();
        const inReach =
          axis === "x"
            ? swipe.x > 24 // the screen's edge belongs to the phone's own Back swipe
            : forward
              ? card.bottom <= window.innerHeight + 24
              : card.top >= 56; // clear of the bar across the top
        // No card that way, more of this one to read, or the page has gone on
        // past the stack: the page scrolls.
        const pagesTurn = holdLength() > 0 && pastHold();
        if (!event.cancelable || !inReach || pagesTurn || (forward ? swipe.from >= LAST : swipe.from <= 0)) {
          swipe = null;
          return;
        }
        swipe.axis = axis;
        window.clearTimeout(settleTimer);
        gsap.killTweensOf(playhead);
      }

      if (event.cancelable) event.preventDefault();
      const moved = swipe.axis === "x" ? dx : dy;
      const elapsed = Math.max(1, event.timeStamp - swipe.at);
      swipe.speed = swipe.speed * 0.4 + ((moved - swipe.last) / elapsed) * 0.6;
      swipe.last = moved;
      swipe.at = event.timeStamp;
      swipe.moved = moved;
      if (reduce.matches) return; // the card swaps when the finger lifts
      const travel = swipe.axis === "x" ? deck.clientWidth * 0.8 : deck.clientHeight * 0.6;
      target = clamp(swipe.from + clamp(moved / travel, -1, 1), 0, LAST);
      playhead.step = target;
      update();
    };

    // The finger lifts: a flick, or a pull past a fifth of the way, takes the
    // next card; anything less puts this one back.
    function endSwipe(event?: TouchEvent) {
      const done = swipe;
      swipe = null;
      if (!done?.axis) return;
      const resting = !event || event.timeStamp - done.at > 90;
      const speed = resting ? 0 : done.speed;
      const travel = done.axis === "x" ? deck!.clientWidth * 0.8 : deck!.clientHeight * 0.6;
      const pull = done.moved / travel;
      let step = 0;
      if (event && event.type !== "touchcancel") {
        if (Math.abs(speed) > 0.3) step = Math.sign(speed) === Math.sign(pull) ? Math.sign(pull) : 0;
        else if (Math.abs(pull) > 0.2) step = Math.sign(pull);
      }
      seek(done.from + step, 0.5);
      handAt = performance.now();
      pageToCard(clamp(done.from + step, 0, LAST), false);
    }

    const onReduceChange = () => choose(Math.round(target));

    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("touchstart", onTouchStart, { passive: true });
    stage.addEventListener("touchmove", onTouchMove, { passive: false });
    stage.addEventListener("touchend", endSwipe);
    stage.addEventListener("touchcancel", endSwipe);
    reduce.addEventListener("change", onReduceChange);
    window.addEventListener("scroll", onPageScroll, { passive: true });
    window.addEventListener("resize", onPageScroll, { passive: true });
    followPage();
    // The slide distance follows the card's height, so repaint when it changes.
    const resize = new ResizeObserver(paint);
    resize.observe(deck);
    paint();

    return () => {
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("touchstart", onTouchStart);
      stage.removeEventListener("touchmove", onTouchMove);
      stage.removeEventListener("touchend", endSwipe);
      stage.removeEventListener("touchcancel", endSwipe);
      reduce.removeEventListener("change", onReduceChange);
      window.removeEventListener("scroll", onPageScroll);
      window.removeEventListener("resize", onPageScroll);
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.clearTimeout(settleTimer);
      window.clearTimeout(gestureTimer);
      gsap.killTweensOf(playhead);
      chooseRef.current = () => {};
    };
  }, []);

  // Arrow keys walk the role names: focus follows, and the card comes with it.
  const onRowKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const direction = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    const next = clamp(index + direction, 0, LAST);
    rowRefs.current[next]?.focus();
    chooseRef.current(next);
  };

  // "More & education": glide down to the second screen instead of jumping.
  const onMoreClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const heading = document.getElementById("xp-more-title");
    const section = document.getElementById("xp-more");
    if (!heading || !section) return;
    event.preventDefault();
    glideTo(section, heading);
  };

  // The two card edges peeking out behind take the colours of the other two cards.
  const backColors = COLORS.filter((_, index) => index !== active);

  return (
    <>
      <section
        ref={layoutRef}
        className="xp-layout"
        aria-labelledby="xp-work-title"
        style={cssVar("--xp-accent", COLORS[active])}
      >
        {/* one line over the cards: the small label, set like "Education" on the
            second screen, and on the right how to move through the cards */}
        <div className="xp-work-head">
          <h2 id="xp-work-title" className="xp-work-title">
            Work <span aria-hidden="true">·</span>{" "}AI/ML &amp; Product
          </h2>
          <p className="xp-hint xp-mono">
            <span aria-hidden="true">↕</span>{" "}
            <span className="xp-hint-desktop">Scroll over the cards</span>
            <span className="xp-hint-touch">Swipe the cards</span>
            <span className="xp-hint-long"> or choose a role</span>
          </p>
        </div>

        <div className="xp-preview">
          <div ref={stageRef} className="xp-stage">
            <div ref={deckRef} className="xp-deck">
              <div className="xp-backs" aria-hidden="true">
                {backColors.map((color, index) => (
                  <i key={index} style={cssVar("--xp-back", color)} />
                ))}
              </div>
              {ROLES.map((role, index) => (
                <article
                  key={role.id}
                  ref={(el) => {
                    faceRefs.current[index] = el;
                  }}
                  id={`xp-card-${role.id}`}
                  className="xp-face"
                  style={cssVar("--xp-face", role.color)}
                  aria-labelledby={`xp-card-${role.id}-title`}
                  aria-hidden={index !== active}
                >
                  <div className="xp-copy">
                    <p className="xp-mono">
                      {role.company} · {role.tag} · <span className="xp-nowrap">{role.period}</span>
                    </p>
                    <div>
                      <h2 id={`xp-card-${role.id}-title`}>{role.heading}</h2>
                      <p className="xp-role">{role.subtitle}</p>
                    </div>
                    <p className="xp-description">
                      <RichText pieces={role.description} />
                    </p>
                  </div>
                  <CardArt role={role} />
                </article>
              ))}
            </div>
          </div>
        </div>

        {/* under the cards: the three roles on the left, the way down on the right */}
        <nav className="xp-timeline" aria-label="Choose an experience">
          <div className="xp-timeline-items">
            {ROLES.map((role, index) => (
              <button
                key={role.id}
                ref={(el) => {
                  rowRefs.current[index] = el;
                }}
                type="button"
                className="xp-mono"
                aria-current={index === active ? "step" : undefined}
                aria-controls={`xp-card-${role.id}`}
                onClick={() => chooseRef.current(index)}
                onKeyDown={(event) => onRowKeyDown(event, index)}
              >
                {role.company}
              </button>
            ))}
          </div>
          <a className="xp-rail-link xp-mono" href="#xp-more-title" aria-label="More experience and education" onClick={onMoreClick}>
            More<span className="xp-rail-long">&nbsp;&amp; education</span>
            <span className="xp-rail-arrow" aria-hidden="true">
              ↓
            </span>
          </a>
        </nav>
      </section>
      {/* the scrolling the cards take up while the stack holds still */}
      <div ref={trackRef} className="xp-hero-track" aria-hidden="true" />
    </>
  );
}
