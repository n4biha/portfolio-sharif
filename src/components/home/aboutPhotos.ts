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
// sentence in white (lead), the rest of that paragraph in grey (text), and a
// second grey paragraph (more). The words are Nabiha's own.
export const ABOUT_INTRO = {
  title: "Hi, I’m Nabiha.",
  lead: "I’m studying Data Science & Cognitive Science at UC Berkeley.",
  text: "I’m learning how to build tools, use data to make better decisions, and understand what shapes the choices people make.",
  more: "I’ve worked across product, data, operations, and research, and I’d love to bring those perspectives together in AI/ML and product work. Explore the photos to get to know me a little better.",
};

// Nabiha's own pictures. The captions are temporary: she will rewrite them.
// The order mixes people, places and things so that similar pictures do not
// sit together on the ball.
export const PHOTOS: readonly AboutPhoto[] = [
  {
    src: "/images/about/campanile-glade.jpg",
    alt: "The Campanile tower over a sunlit lawn, with people sitting and playing on the grass",
    title: "Glade",
    text: "Favorite place to escape when it’s sunny.",
    shape: "wide",
  },
  {
    // the whole photo; the frame matches its shape
    src: "/images/about/bangladesh-childhood.jpg",
    alt: "Two young children smiling in front of a stone wall, wearing headbands of red and yellow flowers; the older one’s band is in the green and red of the Bangladesh flag",
    title: "Bangladesh",
    text: "Where I grew up.",
    aspect: 1.856,
  },
  {
    src: "/images/about/team-suits.jpg",
    alt: "Nine students in black suits standing together outside a stone building with tall columns",
    title: "DataFamily",
    text: "Consultant by role, family by heart.",
    shape: "tall",
    focus: "50% 80%",
  },
  {
    // trimmed to the sign: the full photo has a lot of hillside under it
    src: "/images/about/los-angeles.jpg",
    alt: "The white Hollywood sign on a green hillside under a blue sky, with a radio tower on the ridge behind it",
    title: "Los Angeles",
    text: "Second home.",
    shape: "wide",
  },
  {
    src: "/images/about/meadow-hike.jpg",
    alt: "A line of hikers walking through a meadow toward a tall granite peak, with pine trees on both sides",
    title: "Yosemite",
    text: "One of my favorite places ever.",
    shape: "tall",
    // keeps the top of the peak and the nearest hiker in the frame
    focus: "50% 33%",
  },
  {
    src: "/images/about/brain-colour.jpg",
    alt: "A brain seen from above, drawn in fine glowing lines: warm pinks and yellows on the left half, blues and purples on the right, on a dark background",
    title: "Cognitive Science",
    text: "The mind and consciousness fascinate me. It’s so cool to learn the computation behind our own cognitive processes.",
    aspect: 0.862,
  },
  {
    src: "/images/about/kayak-bay.jpg",
    alt: "Two friends smiling in a yellow kayak on calm water, holding yellow paddles, with green hills behind them",
    title: "Kayaking",
    text: "Through the Berkeley Marina.",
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
    text: "@ Code Ninjas for three years, my first part-time job. It grew my passion for building in edtech and exploring accessible, inclusive design.",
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
    // cropped to the bowl: the glasses and bottles above it are left out
    src: "/images/about/ramen-bowl.jpg",
    alt: "A bowl of ramen in a blue and white bowl: noodles in clear broth with sliced beef, green onion, bamboo shoots, seaweed and a soft-boiled egg",
    title: "Ramen",
    text: "Always a good idea.",
    aspect: 0.955,
  },
  {
    src: "/images/about/dorm-hallway.jpg",
    alt: "Friends posing in a narrow hallway: one braced between the walls near the ceiling, one doing a handstand, the rest smiling behind them",
    title: "Cunningham",
    text: "My freshman year floor at Berkeley.",
    shape: "tall",
  },
  {
    src: "/images/about/concert.jpg",
    alt: "A concert seen from the crowd: a performer alone on stage between tall columns of flame, with blue and green screens behind",
    title: "Music",
    text: "Pop. R&B. Rap. My favorites include Drake and beabadoobee.",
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
    text: "Ran track and field in high school; now building my endurance back up, just for fun.",
    shape: "tall",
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
    src: "/images/about/sweet-treat.jpg",
    alt: "A mound of shaved ice piled with mango, sliced almonds and a scoop of ice cream, topped with mint leaves, on a wooden tray",
    title: "Sweet treat?",
    text: "I’ll never say no.",
    aspect: 0.935,
  },
  {
    // the whole photo; the frame matches its shape
    src: "/images/about/sea-above.jpg",
    alt: "Friends seen from above in dark blue sea: some lying on a blue floating mat, some on paddleboards waving up at the camera, a few swimming in orange life jackets",
    title: "DataStory @ Sea",
    text: "FA’26 trip to Puerto Vallarta.",
    aspect: 1.478,
  },
];
