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

// Shown at the bottom until a picture is picked: a big bold title, then one
// paragraph: its first sentence in white (lead) and the rest in grey (text).
// The words are Nabiha's own.
export const ABOUT_INTRO = {
  title: "Hi, I’m Nabiha.",
  lead: "I’m studying Data Science & Cognitive Science at UC Berkeley.",
  text: "I’m learning how to build tools, use data to make better decisions, and understand what shapes the choices people make. I’ve worked across product, data, operations, and research, and I’d love to bring those perspectives together in AI/ML and product work. Explore the photos to get to know me a little better.",
};

// Nabiha's own pictures. The captions are temporary: she will rewrite them.
// The order mixes people, places and things so that similar pictures do not
// sit together on the ball.
export const PHOTOS: readonly AboutPhoto[] = [
  {
    // first, so the wall opens facing her
    src: "/images/about/park-portrait-close.jpg",
    alt: "Nabiha smiling at the camera, sitting on the grass of a park in low evening sun, in a striped long-sleeved top",
    title: "Me",
    aspect: 0.778,
  },
  {
    src: "/images/about/campanile-glade.jpg",
    alt: "The Campanile tower over a sunlit lawn, with people sitting and playing on the grass",
    title: "Memorial Glade",
    shape: "wide",
  },
  {
    // the whole photo; the frame matches its shape
    src: "/images/about/bangladesh-childhood.jpg",
    alt: "Two young children smiling in front of a stone wall, wearing headbands of red and yellow flowers; the older one’s band is in the green and red of the Bangladesh flag",
    title: "Bangladesh",
    aspect: 1.856,
  },
  {
    // the phone’s screen is blurred on purpose: it showed text from the app
    src: "/images/about/eko-testing.jpg",
    alt: "Nabiha’s hand holding an Eko digital stethoscope over a marble table, with a laptop open behind it and a phone beside it",
    title: "Product Testing at Eko",
    aspect: 0.893,
  },
  {
    // the whole photo; the frame matches its shape
    src: "/images/about/beach-picnic.jpg",
    alt: "Three friends eating sandwiches on a bright patterned blanket on a sandy beach, with a tray of sushi in front and a blue sky streaked with cloud",
    title: "Los Angeles",
    aspect: 0.75,
  },
  {
    // the whole photo; the frame matches its shape
    src: "/images/about/lab-fly-brain.jpg",
    alt: "A lab monitor showing a 3D scan of a fruit fly brain, glowing cyan and purple on a black background",
    title: "Neuroscience Research",
    aspect: 1.01,
  },
  {
    // cropped to the framing Nabiha chose; the frame matches it exactly
    src: "/images/about/teaching-kids.jpg",
    alt: "Two children at a table with modelling clay wired to a small circuit board, beside a laptop showing a pair of drums; one of them smiles at the camera",
    title: "Teaching at Code Ninjas",
    aspect: 0.926,
  },
  {
    // cropped at the stools: the empty floor under them is left out
    src: "/images/about/cafe-study.jpg",
    alt: "A stone-walled café with a ring chandelier and a stained-glass window, people studying at the window counter, and the corner of a laptop with a UC Berkeley sticker on a table in front",
    title: "Studying at a Café",
    aspect: 0.915,
  },
  {
    // the whole photo; the frame matches its shape
    src: "/images/about/cousin-selfie.jpg",
    alt: "Nabiha and her young cousin pulling faces at the camera, both dressed up in pink for Eid: she in an embroidered pink and gold outfit, he in a cream and pink patterned waistcoat",
    title: "Eid",
    aspect: 0.75,
  },
  {
    src: "/images/about/meadow-hike.jpg",
    alt: "A line of hikers walking through a meadow toward a tall granite peak, with pine trees on both sides",
    title: "Yosemite",
    shape: "tall",
    // keeps the top of the peak and the nearest hiker in the frame
    focus: "50% 33%",
  },
  {
    src: "/images/about/dorm-hallway.jpg",
    alt: "Friends posing in a narrow hallway: one braced between the walls near the ceiling, one doing a handstand, the rest smiling behind them",
    title: "Freshman Year",
    shape: "tall",
  },
  {
    src: "/images/about/concert.jpg",
    alt: "A concert seen from the crowd: a performer alone on stage between tall columns of flame, with blue and green screens behind",
    title: "Music",
    shape: "tall",
  },
  {
    // cropped to the stage: the tables in front and the ceiling are left out
    src: "/images/about/scholarship-speech.jpg",
    alt: "Nabiha speaking at a clear podium in a banquet hall, beside a screen that reads Congratulations, Nabiha Sharif, UC Berkeley Data Science, 2025",
    title: "Scholarship Speech",
    aspect: 1.26,
  },
  {
    src: "/images/about/sunset-friends.jpg",
    alt: "Four friends smiling close together on a grassy hilltop at sunset, with the coast and a pale blue sky behind them",
    title: "Sunset with Friends",
    shape: "wide",
  },
  {
    // cropped to the bowl: the glasses and bottles above it are left out
    src: "/images/about/ramen-bowl.jpg",
    alt: "A bowl of ramen in a blue and white bowl: noodles in clear broth with sliced beef, green onion, bamboo shoots, seaweed and a soft-boiled egg",
    title: "Ramen",
    aspect: 0.955,
  },
  {
    src: "/images/about/waterfall-rappel.jpg",
    alt: "Nabiha in a white helmet and harness rappelling down a rock face beside a waterfall, both gloved hands on the rope, with a sandy pool far below",
    title: "Rappelling Down a Waterfall",
    // the whole photo; the frame matches its shape
    aspect: 1.5,
  },
  {
    src: "/images/about/track-race.jpg",
    alt: "Two runners mid-stride on a red running track under a grey sky",
    title: "Track",
    shape: "tall",
  },
];
