/*
  Coming back to the home page from another page of the site.

  The home page plays an entrance the first time it opens: the letters fly in,
  the photo pops, the links rise. Closing Experience should feel like closing
  About me instead: the finished home page simply comes back. The two are
  separate pages, so the leaving page leaves a short-lived note here and the
  home page reads it as it opens (HomeIntro.tsx).

  The note lives in this browser tab only and goes stale after a few seconds,
  so a later visit or a reload gets the entrance as usual.
*/

const KEY = "nb-back-home";
// Long enough for a slow connection to fetch the home page.
const FRESH_MS = 20000;

// Called by a page as it heads back to the home page.
export function markReturningHome() {
  try {
    window.sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // storage is switched off: the home page plays its entrance
  }
}

let answer: boolean | undefined;

// Called by the home page as it opens: true when the visitor has just come
// back from another page of the site. The note is read once and thrown away;
// the answer is kept so asking twice on one page load gives the same reply.
export function cameBackHome() {
  if (answer !== undefined) return answer;
  answer = false;
  try {
    const at = Number(window.sessionStorage.getItem(KEY));
    window.sessionStorage.removeItem(KEY);
    answer = at > 0 && Date.now() - at < FRESH_MS;
  } catch {
    // storage is switched off
  }
  return answer;
}
