/*
  The pictures on the About Me wall.

  TO ADD A PICTURE
    1. Put the file in  public/images/about/   (JPG, PNG or WebP).
    2. Add an entry to PHOTOS below. Only `src` and `alt` are needed:

         { src: "/images/about/hike.jpg", alt: "Me on a trail above the bay" },

  The wall places and sizes every picture by itself, so the order here only
  decides which ones sit nearest the middle (the first few) and which sit
  further out.

  The optional fields:
    title, text  the words shown at the bottom when the picture is clicked
    shape        "wide", "tall" or "square" (default: "square")
    aspect       an exact width / height for the frame, in place of a shape,
                 for a picture that must not be cropped
    fit          "contain" shows the whole image on a coloured tile, for
                 cut-outs and logos. The default fills the tile, cropping.
    color        the tile colour behind a "contain" image
    focus        which part of a cropped photo to keep, as CSS object-position
*/

export type AboutPhoto = {
  src: string;
  alt: string;
  title?: string;
  text?: string;
  shape?: "wide" | "tall" | "square";
  aspect?: number;
  fit?: "contain";
  color?: string;
  focus?: string;
};

// Shown at the bottom until a picture is picked: a big bold title, one
// sentence in white (lead), and the rest in grey (text).
export const ABOUT_INTRO = {
  title: "Hi, I’m Nabiha.",
  lead: "I’m a Data Science & Cognitive Science major at UC Berkeley.",
  text: "I like learning something new and finding a way to teach it to someone else.",
};

// Nabiha's own pictures. The captions are temporary: she will rewrite them.
// The order mixes people, places and things so that similar pictures do not
// sit together on the ball.
export const PHOTOS: readonly AboutPhoto[] = [
  {
    src: "/images/about/campanile-glade.jpg",
    alt: "The Campanile tower over a sunlit lawn, with people sitting and playing on the grass",
    title: "Home base",
    text: "The Campanile at golden hour.",
    shape: "wide",
  },
  {
    // one of the pieces from her own About Me slide, on its light background
    src: "/images/about/roots-sylhet-la.jpg",
    alt: "A watercolour of the Bangladesh flag labelled Sylhet, Bangladesh, a cross, and a beach umbrella on sand labelled Los Angeles, CA",
    title: "Sylhet × Los Angeles",
    text: "Where I’m from: Sylhet, Bangladesh and Los Angeles, CA.",
  },
  {
    src: "/images/about/team-suits.jpg",
    alt: "Nine students in black suits standing together outside a stone building with tall columns",
    title: "The team",
    text: "Suited up on campus.",
    shape: "tall",
    focus: "50% 80%",
  },
  {
    src: "/images/about/meadow-hike.jpg",
    alt: "A line of hikers walking through a meadow toward a tall granite peak, with pine trees on both sides",
    title: "Out on the trail",
    text: "Hiking with friends, one behind the other.",
    shape: "tall",
    // keeps the top of the peak and the nearest hiker in the frame
    focus: "50% 33%",
  },
  {
    src: "/images/about/brain-colour.jpg",
    alt: "A brain seen from above, drawn in fine glowing lines: warm pinks and yellows on the left half, blues and purples on the right, on a dark background",
    title: "Cognitive Science",
    text: "One of my two majors: how people think.",
    aspect: 0.862,
  },
  {
    src: "/images/about/kayak-bay.jpg",
    alt: "Two friends smiling in a yellow kayak on calm water, holding yellow paddles, with green hills behind them",
    title: "On the bay",
    text: "Kayaking with the hills behind us.",
    shape: "wide",
  },
  {
    src: "/images/about/works-out-sign.jpg",
    alt: "A sheet of newspaper pinned to a wooden post, painted in pink letters: What if it all works out?",
    title: "What if it all works out?",
    text: "Found on a walk.",
    focus: "50% 56%",
  },
  {
    // cropped to the framing Nabiha chose; the frame matches it exactly
    src: "/images/about/teaching-kids.jpg",
    alt: "Two children at a table with modelling clay wired to a small circuit board, beside a laptop showing a pair of drums; one of them smiles at the camera",
    title: "Teaching",
    text: "Clay, wires and a laptop: a drum kit you can play.",
    aspect: 0.926,
  },
  {
    src: "/images/about/golden-gate.jpg",
    alt: "The Golden Gate Bridge across blue water under a clear sky, with a small wave breaking on the beach in front",
    title: "The Bay",
    text: "The Golden Gate on a clear day.",
    focus: "50% 70%",
  },
  {
    src: "/images/about/dorm-hallway.jpg",
    alt: "Friends posing in a narrow hallway: one braced between the walls near the ceiling, one doing a handstand, the rest smiling behind them",
    title: "The hallway",
    text: "Everyone fit in the frame, somehow.",
    shape: "tall",
  },
  {
    src: "/images/about/concert.jpg",
    alt: "A concert seen from the crowd: a performer alone on stage between tall columns of flame, with blue and green screens behind",
    title: "Music",
    text: "Pop. R&B. Rap. Best heard live.",
    shape: "tall",
  },
  {
    src: "/images/about/sunset-friends.jpg",
    alt: "Four friends smiling close together on a grassy hilltop at sunset, with the coast and a pale blue sky behind them",
    title: "Above the coast",
    text: "Sunset with friends.",
    shape: "wide",
  },
  {
    src: "/images/about/waterfall-rappel.jpg",
    alt: "A person in a white helmet rappelling down a rock face beside a waterfall, holding the rope",
    title: "Down a waterfall",
    text: "Rappelling, rope in hand.",
    shape: "wide",
  },
  {
    src: "/images/about/track-race.jpg",
    alt: "Two runners mid-stride on a red running track under a grey sky",
    title: "Race day",
    text: "On the track.",
    shape: "tall",
  },
  {
    // one of the pieces from her own About Me slide, on its light background
    src: "/images/about/data-science-laptop.jpg",
    alt: "Two hands typing on a laptop with a coral screen, in a halftone collage style",
    title: "Data Science",
    text: "The other major: what the numbers say.",
    shape: "wide",
  },
  {
    // the whole photo, uncropped, with the red sign blurred, at Nabiha's request
    src: "/images/about/game-day-blur.jpg",
    alt: "Friends leaning over the railing of a blue wooden stand painted with a gold bear inside a C, smiling, one holding up two peace signs; a Cal sign and a blurred red sign stand in front",
    title: "Go Bears",
    text: "Game day with friends.",
    aspect: 1.333,
  },
  {
    src: "/images/about/matcha-cups.jpg",
    alt: "Two iced matcha drinks with fruit at the bottom, one orange and one red, beside a leafy plant",
    title: "Matcha, always",
    text: "Two at a time.",
    // cropped to the framing Nabiha chose; the frame matches it exactly
    aspect: 1.172,
  },
  {
    src: "/images/about/sea-float.jpg",
    alt: "A group of friends lying on a large white float on green-blue sea water, with rocky cliffs and boats behind them",
    title: "Out at sea",
    text: "Everyone on one float.",
    shape: "tall",
  },
];
