import gsap from "gsap";

/*
  A slow, eased scroll down to a section of the page ("More experience").

  The browser's own jump is instant here (the site turns CSS smooth scrolling
  off), so this moves the page itself: it starts gently, speeds up and settles.
  Any scroll, touch or key press from the visitor stops it at once, so it never
  fights them. With reduced motion the page goes straight there.

  `focusOn` then takes the keyboard, so Tab carries on from the new place.
*/
export function glideTo(section: HTMLElement, focusOn?: HTMLElement) {
  const limit = document.documentElement.scrollHeight - window.innerHeight;
  const top = Math.max(0, Math.min(limit, section.getBoundingClientRect().top + window.scrollY));
  focusOn?.focus({ preventScroll: true });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo(0, top);
    return;
  }

  const position = { y: window.scrollY };
  const stopOn = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  const stop = () => {
    tween.kill();
    stopOn.forEach((name) => window.removeEventListener(name, stop));
  };
  const tween = gsap.to(position, {
    y: top,
    duration: Math.max(0.7, Math.min(1.2, Math.abs(top - position.y) / 800)),
    ease: "power2.inOut",
    onUpdate: () => window.scrollTo(0, position.y),
    onComplete: stop,
  });
  stopOn.forEach((name) => window.addEventListener(name, stop, { passive: true }));
}
