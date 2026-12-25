/*
  Going from a "More experience" card to a page of its own (the research
  poster) and back again.

  That page's Close should put the visitor back where they were: the deck,
  with the same card open. The browser's own Back returns to the same place
  on the page, but only when the visitor really did come from the deck. So the
  card's link leaves two notes here as it is pressed:

  - one for Close: with it Close steps back, without it (the page was opened
    from a bookmark or a shared link) it goes to the Experience page at the
    deck instead;
  - one for the deck: which card was open, so it is open again on the way
    back, whether that is by Close or by the browser's Back button.

  The notes live in this browser tab only.
*/

const KEY = "xp-left-from-deck";
const CARD_KEY = "xp-deck-card";

// Called by a card's link as it is pressed, with that card's id.
export function markLeftFromDeck(cardId: string) {
  try {
    window.sessionStorage.setItem(KEY, "1");
    window.sessionStorage.setItem(CARD_KEY, cardId);
  } catch {
    // storage is switched off: Close goes to the deck by its address
  }
}

// Called by the deck as it opens: the card to open again, if the visitor has
// just come back from a card's own page. The note is thrown away as it is read.
export function cardToReopen() {
  try {
    const id = window.sessionStorage.getItem(CARD_KEY);
    window.sessionStorage.removeItem(CARD_KEY);
    return id;
  } catch {
    return null;
  }
}

// Called by Close on the page the link opened. True once, when the visitor
// came from the deck; the note is thrown away as it is read.
export function cameFromDeck() {
  try {
    const came = window.sessionStorage.getItem(KEY) === "1";
    window.sessionStorage.removeItem(KEY);
    return came;
  } catch {
    return false;
  }
}
