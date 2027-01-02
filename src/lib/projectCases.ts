/*
  The Projects page: eight projects in two groups, in the order of the reel.

  Each project has a cover (a solid card colour with one picture set into it;
  a "matte" picture is a flat panel of artwork in a thin, even border of it),
  a three-part caption for the reel (name, one short line, a topic), and a case
  study that opens from the cover: a few chapters read side by side, then the
  outcomes and anything to open or watch.

  The page reads only what this file exports. The look is in
  src/components/projects/projects.css, the motion in ProjectsReel.tsx and
  ProjectCase.tsx.
*/

// What a cover or a chapter can show. "image" is a real screen, or with
// `matte` a piece of cover artwork; "phones" and "speech" are small pictures
// built in the page (ProjectArt.tsx).
export type Art =
  | { kind: "image"; src: string; width: number; height: number; alt: string; matte?: boolean }
  | { kind: "phones"; alt: string }
  | { kind: "speech"; alt: string };

// What sits beside a chapter's words.
export type ChapterSide =
  | { kind: "figure"; art: Art; note?: string }
  | { kind: "fact"; value: string; label: string }
  | { kind: "stack"; items: string[] };

export type Chapter = {
  label: string; // the chapter's name, in small capitals
  heading: string;
  body: string[];
  flow?: string[]; // a short "this, then this" line under the words
  side?: ChapterSide;
};

export type ProjectGroup = "product" | "technical";

export type ProjectCase = {
  id: string; // also the address: /projects#id
  group: ProjectGroup;
  title: string;
  description: string; // the one line under the name in the reel
  topic: string;
  year?: string;
  status: string; // prototype, in use, and so on: always said plainly
  hackathon?: boolean; // built at a hackathon: marked on the reel, the grid and here
  color: string; // the cover's card colour
  cover: Art;
  summary: string;
  chapters: Chapter[];
  outcomes: { value: string; label: string }[];
  note?: string; // a plain caveat shown with the outcomes
  links: { label: string; href: string }[];
};

export const PROJECT_GROUPS: { id: ProjectGroup; label: string; short: string }[] = [
  { id: "product", label: "Product case studies", short: "Product" },
  { id: "technical", label: "Technical projects", short: "Technical" },
];

// Every card is ivory, and an open project fills the screen with it. Round
// each cover's artwork it is a thin border.
// the word that marks a project built at a hackathon, wherever it is shown
export const HACKATHON = "Hackathon";

const IVORY = "#F0ECE3";

// The seven covers, from the Projects direction note: each is one artifact of
// the project on a light gradient of its own colour. The note's 5K exports
// carry a white border; here that border is trimmed away (the ivory card is
// the border) and the picture is kept at 3840 wide, the largest size the site
// serves. The real screens stay inside the cases.
const cover = (id: string, alt: string): Art => ({
  kind: "image",
  src: `/images/projects/covers/${id}.jpg`,
  width: 3840,
  height: 2109,
  matte: true,
  alt,
});

const ACCESSLENS_COVER = cover(
  "accesslens",
  "A science assignment, Diffusion lab. The step \"Use your mouse to drag each molecule into the box\" is flagged as an accessibility barrier: no keyboard alternative.",
);
const MINDCLEAR_COVER = cover(
  "mindclear",
  "A pilot research dashboard with sample data: a study engagement chart comparing daily challenges, vibe checks and check-ins, and the pilot question \"Which activities did participants stick with?\"",
);
const FINETUNE_COVER = cover(
  "finetune",
  "The FineTune Edit interests screen. One interest, Fall fashion, is enlarged with its Less, Keep and More options, and More is selected.",
);
const MARKETMAP_COVER = cover(
  "marketmap",
  "A product idea becomes a market opportunity brief covering competitors, user sentiment and market gaps.",
);
const NEUROTRACE_COVER = cover(
  "neurotrace",
  "A spiral drawing and a questionnaire: the two inputs to a Parkinson’s research prototype.",
);
const KIOSK_COVER = cover("kiosk", "A front-desk touchscreen welcoming parents to Code Ninjas, with its two main actions: Sign in and Sign out.");
const COTEACH_COVER = cover(
  "coteach",
  "A spoken classroom instruction becomes three numbered steps a student can follow: open your notebook, finish problems 1–4, check answers with a partner.",
);

// BerkeleyGuessr's cover is not from the direction note: it is the game's own
// home page in the morning, captured at the covers' size and shape. Its sky is
// already a light gradient, so it sits in the card like the others.
const BERKELEYGUESSR_COVER = cover(
  "berkeleyguessr-morning",
  "The BerkeleyGuessr home page: a small 3D island of campus with the Campanile and Doe Library under a pale morning sky with the sun low on the left, the line \"You’re somewhere around Cal. Where exactly?\" and a Play Daily button shaped like a ticket.",
);

const BERKELEYGUESSR_HOW_TO_PLAY: Art = {
  kind: "image",
  src: "/images/projects/berkeleyguessr-how-to-play.webp",
  width: 1440,
  height: 900,
  alt: "BerkeleyGuessr's How to play screen, four cards: Look closely, Drop your pin, Get close, Come back tomorrow.",
};

const BERKELEYGUESSR_NIGHT: Art = {
  kind: "image",
  src: "/images/projects/berkeleyguessr-night.webp",
  width: 1440,
  height: 900,
  alt: "The BerkeleyGuessr home page at 9 PM Berkeley time: the same island under a dark sky with a crescent moon, and the library's windows lit.",
};

// Not a screen: the five pictures Blender renders of the island, one for each
// time of day, set side by side on the skies the home page puts behind them.
const BERKELEYGUESSR_BLENDER: Art = {
  kind: "image",
  src: "/images/projects/berkeleyguessr-blender.jpg",
  width: 2400,
  height: 1320,
  alt: "The same 3D island of campus rendered five times: in morning, midday, sunset, dusk and night light, with the library's windows and the lamps lit in the last two.",
};

const ACCESSLENS_SCREEN: Art = {
  kind: "image",
  src: "/images/accesslens-preview.png",
  width: 2880,
  height: 1626,
  alt: "AccessLens Journey Scan: an assignment broken into eleven student steps, each marked with how much friction it carries.",
};

const MINDCLEAR_SCREEN: Art = {
  kind: "image",
  src: "/images/mindclear-preview.jpg",
  width: 900,
  height: 584,
  alt: "MindClear dashboard with sample data: onboarding sessions, active members and an engagement chart.",
};

const MARKETMAP_SCREEN: Art = {
  kind: "image",
  src: "/images/marketmap-preview.jpg",
  width: 900,
  height: 521,
  alt: "MarketMap's first screen: one field asking which app or product idea to research.",
};

const KIOSK_SCREEN: Art = {
  kind: "image",
  src: "/images/kiosk-preview.png",
  width: 1000,
  height: 1197,
  alt: "The kiosk's welcome screen with two large buttons, Sign In and Sign Out.",
};

const FINETUNE_PHONES: Art = {
  kind: "phones",
  alt: "Three FineTune screens in order: open FineTune from Settings, review your taste profile, refine your feed.",
};

// Off the page for now: the case study stays written below, and taking an id
// out of this list puts the project back on the reel and the grid.
const HIDDEN: string[] = ["neurotrace"];

const ALL_PROJECTS: ProjectCase[] = [
  {
    id: "accesslens",
    group: "product",
    title: "AccessLens",
    description: "Flags hidden barriers in school assignments.",
    topic: "AI · Accessibility",
    year: "2026",
    status: "Hackathon prototype",
    hackathon: true,
    color: IVORY,
    cover: ACCESSLENS_COVER,
    summary:
      "An AI accessibility auditor that helps educators find the hidden barriers in an assignment before students run into them.",
    chapters: [
      {
        label: "Product choices",
        heading: "Ten student conversations came first.",
        body: [
          "Before building, I met one-on-one with 10 students with special needs to understand their learning challenges. What they shared about assignment clarity and workload became the product requirements.",
          "So AccessLens looks past contrast and alt text to the demands of the task itself: cognitive load, unclear multi-step instructions, executive-function demands, rigid time limits and participation requirements.",
        ],
        side: { kind: "fact", value: "10", label: "one-on-one student conversations before any code" },
      },
      {
        label: "How it works",
        heading: "The task, seen as a student journey.",
        body: [
          "An educator uploads an assignment. AccessLens breaks it into the steps a student actually takes, then flags where friction shows up and whether each demand is essential to the task or incidental to it.",
        ],
        flow: ["PDF text extraction", "Schema-checked AI analysis", "Step-by-step report"],
        side: { kind: "figure", art: ACCESSLENS_SCREEN },
      },
      {
        label: "Tech stack and trade-offs",
        heading: "Every report has the same shape.",
        body: [
          "Claude Opus does the analysis through the Anthropic SDK, with its output held to Zod schemas. PDF text is extracted in the browser, and a readability library scores the reading level.",
          "The trade-off: text extraction makes written instructions easy to audit, but meaning carried by page layout or images still needs a separate check.",
        ],
        side: {
          kind: "stack",
          items: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Anthropic Claude (Opus)", "Zod", "pdfjs-dist"],
        },
      },
    ],
    outcomes: [
      { value: "1st place", label: "Global Builders Hackathon: Code for Impact" },
      { value: "Grand Prize", label: "Winner at the same hackathon" },
    ],
    note: "Built as a prototype for the hackathon.",
    links: [{ label: "Watch the demo", href: "https://youtu.be/SNgsF-U1hW4" }],
  },
  {
    id: "finetune",
    group: "product",
    title: "FineTune",
    description: "Lets people tune their Pinterest recommendations.",
    topic: "Feature Recommendation",
    status: "Concept prototype",
    color: IVORY,
    cover: FINETUNE_COVER,
    summary:
      "A concept for Pinterest: a more transparent, customizable way to shape your recommendations.",
    chapters: [
      {
        label: "Product choices",
        heading: "Make the taste profile visible.",
        body: [
          "FineTune makes your taste profile visible, editable and yours. It opens with an AI-generated summary of your interests and patterns, in plain words.",
          "From there you can review the interests it suggests, choose what to explore, and adjust what you see more or less of.",
        ],
        side: {
          kind: "figure",
          art: {
            kind: "image",
            src: "/images/projects/finetune-pitch.png",
            width: 1672,
            height: 941,
            alt: "The FineTune pitch in four steps: see your taste, explore guesses, make it yours, see it evolve.",
          },
          note: "From the pitch",
        },
      },
      {
        label: "How it works",
        heading: "Settings, then your interests, then your feed.",
        body: [
          "You open FineTune from Settings and review your profile. New guesses show up as suggestions to accept or turn down. Then you edit your interests: more of this, less of that, add a topic or remove one.",
        ],
        flow: ["Open FineTune", "Review your profile", "Refine your feed"],
        side: { kind: "figure", art: FINETUNE_PHONES, note: "Prototype screens" },
      },
      {
        label: "Trade-offs",
        heading: "The summary can be wrong, so it says so.",
        body: [
          "An AI-written summary of someone's taste will sometimes miss. The prototype says that on the screen and keeps every interest editable.",
          "New interests arrive as guesses that ask before they are added.",
        ],
        side: {
          kind: "figure",
          art: {
            kind: "image",
            src: "/images/projects/finetune-2-profile.png",
            width: 512,
            height: 1024,
            alt: "The FineTune profile screen, with a note that the AI-generated summary can be wrong and can be edited anytime.",
          },
        },
      },
    ],
    outcomes: [],
    note: "A concept prototype. The screens come from the pitch.",
    links: [],
  },
  {
    id: "kiosk",
    group: "product",
    title: "Check-in Kiosk",
    description: "Simplifies daily check-in for parents.",
    topic: "Internal Tools",
    year: "2026",
    status: "In daily use",
    color: IVORY,
    cover: KIOSK_COVER,
    summary:
      "A sign-in kiosk I rebuilt from scratch for the Code Ninjas front desk, where 50 to 75 parents sign their kids in and out every day.",
    chapters: [
      {
        label: "Product choices",
        heading: "Tap a name, don’t type one.",
        body: [
          "The old sign-in sheet was slow and it lagged. Parents in a rush got annoyed, and during the busiest stretches staff usually ended up doing it for them.",
          "The roster already carried every student’s details, so I built the flow around it. Parents tap their child’s name, and signing out is a signature on the screen.",
        ],
        side: { kind: "fact", value: "2–3 min", label: "per student on the old sign-in sheet" },
      },
      {
        label: "How it works",
        heading: "Two taps, about 15 seconds.",
        body: [
          "The kiosk reads a CSV with the same student information we always collected, so parents have far less to fill in. Staff get an attendance log, a roster check that shows who hasn’t shown up yet, and CSV exports.",
        ],
        flow: ["Roster CSV", "Tap a name", "Signed in"],
        side: { kind: "figure", art: KIOSK_SCREEN },
      },
      {
        label: "Tech stack and trade-offs",
        heading: "A small stack, kept private.",
        body: [
          "Vanilla JavaScript and Tailwind CSS on the front end, with an Express server and a SQLite database.",
          "The kiosk holds sensitive student information, so there is no public demo or code for this one.",
        ],
        side: { kind: "stack", items: ["JavaScript", "Tailwind CSS", "Express", "SQLite"] },
      },
    ],
    outcomes: [
      { value: "~90%", label: "Faster than the old sign-in" },
      { value: "15 sec", label: "Per sign-in, in about two taps" },
      { value: "50–75", label: "Parents using it daily" },
    ],
    note: "No public demo or code, since the kiosk holds student data.",
    links: [],
  },
  {
    id: "mindclear",
    group: "technical",
    title: "MindClear Dashboard",
    description: "Turns interview transcripts into research insights.",
    topic: "Product Analytics",
    year: "2026",
    status: "Internship project",
    color: IVORY,
    cover: MINDCLEAR_COVER,
    summary:
      "A redesign of the product development coordinator dashboard from my internship, with a new Interview Analytics section that turns AI-parsed interview transcripts into structured insights.",
    chapters: [
      {
        label: "Product choices",
        heading: "Find the pattern, keep the quote.",
        body: [
          "Pilot interviews gave the team detail about what participants struggled with. I redesigned the dashboard so the team could find recurring concerns, see how they related to research hypotheses and go back to the original quotes.",
          "I also reworked the charts so trends and drop-offs read at a glance, and restructured the layout so the most important numbers are easy to scan.",
        ],
        side: { kind: "fact", value: "2 hrs", label: "to analyze one interview before the new section" },
      },
      {
        label: "How it works",
        heading: "Transcripts in, themes out.",
        body: [
          "Gemini parses each interview transcript. The dashboard gathers the results across participants into concerns, sentiment and hypothesis alignment, and charts them next to a searchable quote bank.",
        ],
        flow: ["Interview transcripts", "Gemini extracts themes", "Dashboard aggregates findings"],
        side: { kind: "figure", art: MINDCLEAR_SCREEN, note: "Sample data, not real participants" },
      },
      {
        label: "Tech stack and trade-offs",
        heading: "A summary you can check.",
        body: [
          "I rebuilt the interface as a reusable component system. Next.js API routes aggregate the parsed transcripts.",
          "The trade-off with AI-parsed interviews is trust. A small stats library (Wilson score intervals and chi-square) puts a confidence level on hypothesis alignment, and the quote bank lets a researcher check the source behind a summary.",
        ],
        side: {
          kind: "stack",
          items: ["React", "TypeScript", "Next.js", "Tailwind CSS", "Firestore", "Google Gemini API", "Recharts"],
        },
      },
    ],
    outcomes: [
      { value: "87%", label: "Less time to analyze an interview" },
      { value: "15 min", label: "Per interview, down from about 2 hours" },
    ],
    note: "An internal tool, so there is no public demo. The pictures use sample data.",
    links: [],
  },
  {
    id: "marketmap",
    group: "technical",
    title: "MarketMap",
    description: "Turns a product idea into a market opportunity brief.",
    topic: "AI Agents",
    year: "2026",
    status: "Hackathon build, working demo",
    hackathon: true,
    color: IVORY,
    cover: MARKETMAP_COVER,
    summary:
      "An AI market research tool that turns any app idea into a structured opportunity brief by researching competitors, user sentiment and market gaps across five live data sources.",
    chapters: [
      {
        label: "Product choices",
        heading: "One idea in, one brief out.",
        body: [
          "MarketMap is for someone with an app idea who wants to know what is already out there. The first screen is a single field: type the idea, and the research starts from that sentence.",
          "What comes back is a structured brief on competitors, what users say about them, and the gaps.",
        ],
        side: { kind: "figure", art: MARKETMAP_SCREEN },
      },
      {
        label: "How it works",
        heading: "Four agents hand the work along.",
        body: [
          "A LangGraph pipeline with conditional routing runs Scout, Analyst, Strategist and Formatter in turn, over a retrieval layer of data scraped in real time.",
        ],
        flow: ["Scout", "Analyst", "Strategist", "Formatter"],
        side: {
          kind: "fact",
          value: "5",
          label: "live sources: Tavily, the App Store, Google Play, Hacker News and Product Hunt",
        },
      },
      {
        label: "Tech stack and trade-offs",
        heading: "Competitors grounded in evidence.",
        body: [
          "An LLM-based relevance filter checks the scraped results before any competitor is pulled from them, so the brief stays tied to what was actually found.",
          "Typed Pydantic schemas enforce structured output at every stage, and FastAPI connects the pipeline to the Next.js interface.",
        ],
        side: {
          kind: "stack",
          items: [
            "Python",
            "LangChain / LangGraph",
            "Anthropic Claude (Opus)",
            "ChromaDB",
            "FastAPI",
            "Next.js / TypeScript",
            "Pydantic",
          ],
        },
      },
    ],
    outcomes: [
      { value: "5", label: "Live data sources" },
      { value: "4", label: "Agents in the pipeline" },
    ],
    links: [{ label: "Watch the demo", href: "https://www.youtube.com/watch?v=nNAQZ_gS6GI" }],
  },
  {
    id: "berkeleyguessr",
    group: "technical",
    title: "BerkeleyGuessr",
    description: "Turns the Berkeley campus into a daily guessing game.",
    topic: "Web Game",
    year: "2026",
    status: "Built, not online yet",
    color: IVORY,
    cover: BERKELEYGUESSR_COVER,
    summary:
      "A daily photo guessing game for UC Berkeley. You see a photo taken on or around campus, drop a pin on the map, and score by how close you were.",
    chapters: [
      {
        label: "Design decisions",
        heading: "Made for people who know campus.",
        body: [
          "BerkeleyGuessr is for people who have been at Berkeley for years. Famous places are cropped down to one small detail, a lamp or a roofline, because everybody knows where Sather Gate is.",
          "Scoring is strict for the same reason. A spot earns full points only within 15 meters, and a building only inside its own outline, with no free margin around it. Time breaks ties but never changes the points.",
          "I kept it to one thing a day: the same five photos for everyone, one try, one leaderboard. There is no practice mode and there are no extra buttons.",
        ],
        side: { kind: "fact", value: "15 m", label: "from the spot, for full points on a photo" },
      },
      {
        label: "How it plays",
        heading: "Five photos, 60 seconds each, one try.",
        body: [
          "A round puts the photo on one side and the map on the other, under a 60-second clock. You drop a pin and confirm it. The reveal draws a line from your pin to the answer, then shows the points, the place’s name, a fun fact with its source and the photo credit.",
          "After five rounds the photos are dealt out like prints, each stamped with its points, next to a total out of 25,000 and a result to share that gives nothing away.",
        ],
        flow: ["See a photo", "Drop a pin", "Score by distance"],
        side: { kind: "figure", art: BERKELEYGUESSR_HOW_TO_PLAY, note: "The game’s own How to play screen" },
      },
      {
        label: "The look",
        heading: "A home page on Berkeley’s time.",
        body: [
          "The home page is a small 3D island of campus under Berkeley’s real sky. Morning, midday, sunset and night follow the actual time there, and players can’t change it.",
          "Everything else stays quiet, in white, Berkeley navy and a little gold, with one navy button per screen. The Play button is a ticket with today’s date, and “Cal” and “Go Bears!” drift by as clouds.",
        ],
        side: { kind: "figure", art: BERKELEYGUESSR_NIGHT, note: "The same page at 9 PM" },
      },
      {
        label: "Designing in Blender",
        heading: "An island written as a script.",
        body: [
          "The island is a Blender model, built by a Python script and not by hand. Every wall, tree and window is a shape the script makes, so changing the scene means changing a line and rendering again.",
          "It is a small version of the real place. Doe Library and the Campanile are sized from photos, and the walks, the lawn and the slope around Memorial Glade follow OpenStreetMap. Distances are squeezed to fit, but the order and the crossings of the walks stay.",
          "Blender renders the scenery as five still pictures, one for each time of day. Only the students are live 3D: three.js draws them through Blender’s own camera, and a mask from Blender says which trees and lamps they pass behind.",
        ],
        flow: ["Python script", "Five renders", "People drawn on top"],
        side: { kind: "figure", art: BERKELEYGUESSR_BLENDER, note: "One scene, rendered for five times of day" },
      },
      {
        label: "Coding decisions",
        heading: "The server keeps the answers.",
        body: [
          "The page is plain HTML, CSS and JavaScript, with no framework. Leaflet shows a map drawn from OpenStreetMap’s free data, and three.js draws the students walking around the island.",
          "The server decides which round is open, keeps the clock and does the scoring. A photo’s name and location are sent only after the guess, so nobody can find the answers by looking inside the page.",
          "There is no sign-up: a player is a random ID kept in the browser. The trade-off is that clearing the browser’s data gives someone a second try. The hosting plan is Cloudflare, the cheapest option for 3,000 to 5,000 players a day.",
        ],
        side: {
          kind: "stack",
          items: ["HTML · CSS · JavaScript", "Node.js", "Leaflet", "OpenStreetMap", "three.js", "Blender", "Playwright"],
        },
      },
    ],
    outcomes: [
      { value: "5", label: "Photos a day, the same five for everyone" },
      { value: "60 sec", label: "Per photo, with one try" },
      { value: "25,000", label: "Points possible in a day" },
    ],
    note: "Playable from start to finish on my laptop, but not online yet, so there is no link to open. The photos are free-licensed ones from Wikimedia Commons for now. Not affiliated with UC Berkeley or GeoGuessr.",
    links: [],
  },
  {
    id: "neurotrace",
    group: "technical",
    title: "NeuroTrace",
    description: "Explores Parkinson’s risk with questionnaires and spiral drawings.",
    topic: "ML Research",
    year: "2025",
    status: "Research prototype",
    color: IVORY,
    cover: NEUROTRACE_COVER,
    summary:
      "An explainable machine learning web app that screens for Parkinson’s-related risk patterns using clinical questionnaire data and spiral drawing analysis.",
    chapters: [
      {
        label: "Product choices",
        heading: "Two inputs, one clear reading.",
        body: [
          "NeuroTrace takes a clinical questionnaire and a photo of a hand-drawn spiral, and combines the two model outputs into one risk interpretation.",
          "Explainability was the point. SHAP shows which answers moved the result, so a reader can see why the model leaned the way it did.",
        ],
        side: { kind: "fact", value: "2", label: "inputs: a clinical questionnaire and a spiral drawing" },
      },
      {
        label: "How it works",
        heading: "Draw a spiral, upload it, read the result.",
        body: [
          "You draw a spiral on paper, photograph it and upload it, or try one of the built-in examples. A MobileNetV2 network analyzes the drawing while a Random Forest model reads the questionnaire.",
        ],
        flow: ["Questionnaire", "Spiral drawing", "Combined risk reading"],
        side: {
          kind: "figure",
          art: {
            kind: "image",
            src: "/images/neurotrace-preview.png",
            width: 2922,
            height: 1922,
            alt: "The NeuroTrace drawing screen: an uploaded spiral and its analysis result.",
          },
        },
      },
      {
        label: "Tech stack and trade-offs",
        heading: "Fused late, explained separately.",
        body: [
          "Late fusion keeps the two models apart until the end, so each result can be read and explained on its own before they are combined.",
        ],
        side: {
          kind: "stack",
          items: [
            "Python",
            "Streamlit",
            "Scikit-learn",
            "PyTorch · MobileNetV2",
            "OpenCV",
            "SHAP",
            "Pandas · Plotly",
            "Gemini API",
          ],
        },
      },
    ],
    outcomes: [],
    note: "A research prototype, not a diagnostic tool.",
    links: [{ label: "View the code on GitHub", href: "https://github.com/n4biha/parkinsons_model" }],
  },
  {
    id: "coteach",
    group: "technical",
    title: "CoTeach AI",
    description: "Turns spoken teaching instructions into student steps.",
    topic: "AI · EdTech",
    status: "Four-hour hackathon prototype",
    hackathon: true,
    color: IVORY,
    cover: COTEACH_COVER,
    summary: "Turns a teacher’s spoken instructions into steps for each student. Built with Amber in four hours.",
    chapters: [
      {
        label: "Product choices",
        heading: "From what was said to what to do.",
        body: [
          "CoTeach AI takes teaching instructions as they are spoken and turns them into steps each student can follow.",
        ],
        side: { kind: "fact", value: "4 hrs", label: "to build, with Amber" },
      },
      {
        label: "How it works",
        heading: "Speech in, steps out.",
        body: ["Spoken directions go in. A list of steps comes out for each student."],
        flow: ["Spoken instructions", "Steps for each student"],
        side: {
          kind: "figure",
          art: {
            kind: "speech",
            alt: "An illustration: a spoken instruction becomes three numbered steps.",
          },
          note: "An illustration of the idea",
        },
      },
    ],
    outcomes: [],
    note: "A four-hour prototype. The picture is an illustration until there is a real screen to show.",
    links: [],
  },
];

export const PROJECTS: ProjectCase[] = ALL_PROJECTS.filter((project) => !HIDDEN.includes(project.id));
