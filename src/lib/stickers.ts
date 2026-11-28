/*
  The stickers scattered around the portrait on the first screen.

  `wide` / `tall` are where each one starts, in px from the centre of the board,
  for landscape and portrait screens (the board scales both to the window). The
  first six sit in view on load; the rest are a drag away. `depth` is how fast it
  moves when the board is dragged (1 = with the board, more = closer to you).

  `image` is the crayon drawing in /public/images/stickers. Leave it off and a
  stand-in drawing from StickerArt.tsx is used instead.
  Later each sticker will also open an experience or project.
*/
export type Sticker = {
  id: string;
  label: string;
  wide: [number, number];
  tall: [number, number];
  rotate: number;
  depth: number;
  size?: number; // multiplier on the base sticker size
  image?: string;
};

export const STICKERS: Sticker[] = [
  { id: "pennant", image: "/images/stickers/pennant.svg", label: "uc berkeley", wide: [-430, -240], tall: [-118, -292], rotate: -12, depth: 1.08 },
  { id: "brain", image: "/images/stickers/brain.svg", label: "cognitive science", wide: [440, -250], tall: [112, -300], rotate: 9, depth: 1.14 },
  { id: "bars", image: "/images/stickers/bars.svg", label: "data science", wide: [545, 30], tall: [8, -345], rotate: -5, depth: 0.94, size: 0.9 },
  { id: "stethoscope", image: "/images/stickers/stethoscope.svg", label: "eko health", wide: [-560, 20], tall: [-116, 272], rotate: 8, depth: 1.18 },
  { id: "mic", image: "/images/stickers/mic.svg", label: "ds education podcast", wide: [-345, 275], tall: [118, 280], rotate: -9, depth: 0.9 },
  { id: "record", image: "/images/stickers/record.svg", label: "always music", wide: [375, 285], tall: [0, 286], rotate: 6, depth: 1.1, size: 0.95 },
  { id: "hold", image: "/images/stickers/hold.svg", label: "climbing", wide: [-900, -150], tall: [-330, -160], rotate: 14, depth: 1.22 },
  { id: "chalkbag", image: "/images/stickers/chalkbag.svg", label: "chalk up", wide: [-830, 330], tall: [-345, 190], rotate: -7, depth: 0.88 },
  { id: "star", image: "/images/stickers/star.svg", label: "code ninjas", wide: [890, -320], tall: [335, -130], rotate: 18, depth: 1.16, size: 0.9 },
  { id: "brush", image: "/images/stickers/brush.svg", label: "art", wide: [905, 270], tall: [345, 210], rotate: -15, depth: 0.92 },
  { id: "trophy", image: "/images/stickers/trophy.svg", label: "1st place, global builders", wide: [-60, -590], tall: [-10, -540], rotate: 5, depth: 1.12 },
  { id: "laptop", image: "/images/stickers/laptop.svg", label: "building things", wide: [90, 610], tall: [60, 590], rotate: -6, depth: 1.04 },
];
