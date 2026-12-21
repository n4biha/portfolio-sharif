/*
  Closing one of the home page's full-screen black dialogs (About me, Contact)
  plays an exit in two parts, then the dialog really closes.

   1. data-closing="true": what is on the screen leaves. The screen stays
      black and the home page stays hidden.
   2. data-closing="settle": the black thins out while the home page comes up
      through it, so the home page is never just sitting there underneath.

  home.css keys off data-closing for both parts.
*/

// How long the black takes to thin out over the returning home page. Keep it
// the same as the nb-about-out time in home.css.
const SETTLE_MS = 460;

// `leaveMs` is how long part 1 takes; 0 closes at once (reduced motion).
export function closeSmoothly(dialog: HTMLDialogElement, leaveMs: number) {
  if (!dialog.open || dialog.dataset.closing) return;
  if (!leaveMs) {
    dialog.close();
    return;
  }
  dialog.dataset.closing = "true";
  window.setTimeout(() => {
    dialog.dataset.closing = "settle";
    window.setTimeout(() => {
      delete dialog.dataset.closing;
      dialog.close();
    }, SETTLE_MS);
  }, leaveMs);
}
