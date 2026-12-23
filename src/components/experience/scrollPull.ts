import type Lenis from "lenis";

/*
  The page's smooth scroller, when it has one (ScrollFeel.tsx makes it for a
  mouse or trackpad). Anything that moves the page itself, like the glide down
  to "More experience", asks it to do the moving, so the two never pull the
  page in different directions.
*/
export const scrollPull: { lenis: Lenis | null } = { lenis: null };
