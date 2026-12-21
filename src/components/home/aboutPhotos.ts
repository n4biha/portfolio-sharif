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

export const PHOTOS: readonly AboutPhoto[] = [
  {
    src: "/images/nabiha-portrait.jpg",
    alt: "Nabiha in a black suit, smiling, sitting on a stone ledge outside a campus building",
    title: "That’s me",
    shape: "wide",
    focus: "49% 40%",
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
    src: "/images/smiski-footer/smiski-berkeley.png",
    alt: "A Smiski figure in Berkeley colours",
    title: "At Berkeley",
    text: "Data Science and Cognitive Science: how people think, and how the systems we build think.",
    fit: "contain",
    color: "#1f4b6b",
  },
  {
    src: "/images/photo-portrait.jpg",
    alt: "Nabiha in a black blazer, standing outside a campus building",
    title: "On campus",
    shape: "tall",
    focus: "50% 22%",
  },
  {
    src: "/images/smiski-footer/smiski-music.png",
    alt: "A Smiski figure holding a record",
    title: "On repeat",
    text: "Music, and the things I keep coming back to.",
    fit: "contain",
    color: "#e2553f",
  },
  {
    src: "/images/podcast-thumbnail.png",
    alt: "Cover art for the Data Science Education Podcast",
    title: "Data science, out loud",
    text: "The Data Science Education Podcast: making technical ideas easier to talk about.",
  },
  {
    src: "/images/smiski-footer/smiski-artist.png",
    alt: "A Smiski figure holding a paintbrush and palette",
    title: "Making art",
    fit: "contain",
    color: "#e9b949",
    shape: "tall",
  },
  {
    src: "/images/nabiha-illustration.webp",
    alt: "An illustration of Nabiha in a grey hoodie behind a laptop",
    title: "Drawn",
    focus: "50% 20%",
  },
  {
    src: "/images/smiski-footer/smiski-reading.png",
    alt: "A seated Smiski figure reading a book",
    title: "Reading",
    fit: "contain",
    color: "#55704a",
  },
  {
    src: "/images/tinypause-preview.png",
    alt: "A phone screen showing Tiny Pause, with a small green blob character",
    title: "Small experiments",
    text: "Tiny Pause: an experiment in taking a short break from your phone.",
    shape: "tall",
    focus: "50% 55%",
  },
  {
    src: "/images/smiski-footer/smiski-coding.png",
    alt: "A Smiski figure lying down with a laptop",
    title: "Building",
    fit: "contain",
    color: "#6f4a8e",
    shape: "wide",
  },
  {
    src: "/images/stickers/hold.svg",
    alt: "An illustrated climbing hold",
    title: "Off the wall",
    text: "Climbing.",
    fit: "contain",
    color: "#a45434",
  },
  {
    src: "/images/smiski-footer/smiski-lounging.png",
    alt: "A Smiski figure lounging on its side",
    title: "Doing nothing",
    fit: "contain",
    color: "#2f6f73",
    shape: "wide",
  },
  {
    src: "/images/smiski-footer/smiski-data.png",
    alt: "A Smiski figure with a chart",
    title: "Data",
    fit: "contain",
    color: "#3a4564",
  },
];
