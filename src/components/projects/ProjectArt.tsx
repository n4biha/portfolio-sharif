import { memo } from "react";
import type { CSSProperties } from "react";
import Image from "next/image";
import type { Art } from "@/lib/projectCases";

/*
  One picture, fitted whole inside whatever box it is given: a cover in the
  reel, the big cover of an open project, or the side of a chapter. It never
  crops; it shrinks to fit and sits in the middle.

  Three kinds:
   - "image": a real screen, with rounded corners and a soft shadow; a
     "matte" one is cover artwork, a flat panel with square corners;
   - "phones": the three FineTune screens side by side, each with its step;
   - "speech": a small drawing for CoTeach AI, a spoken line turning into steps.

  The two built pictures size their type from the box's own width, so they read
  the same small in the reel and large in a case study.
*/

const PHONES = [
  { src: "/images/projects/finetune-1-settings.png", step: "1. Open FineTune", words: "Access your taste profile." },
  { src: "/images/projects/finetune-2-profile.png", step: "2. Review your profile", words: "See inferred interests and new guesses." },
  { src: "/images/projects/finetune-3-edit.png", step: "3. Refine your feed", words: "Adjust what you see more or less of." },
];

const SPOKEN = "“Open your notebook, finish problems one to four, then check your answers with a partner.”";
const STEPS = ["Open your notebook", "Finish problems 1–4", "Check answers with a partner"];
// the heights of the bars in the little sound wave, in turn
const WAVE = [34, 62, 46, 88, 58, 100, 70, 40, 82, 52, 68, 30, 56, 78, 44, 24];

// width over height of a picture
export const ratioOf = (art: Art) => (art.kind === "image" ? art.width / art.height : 1.78);

// How wide a cover is drawn, for choosing which size of its picture to fetch.
// The reel and the open project say the same, so both fetch the very same
// file: the big cover is then already there, drawn, the moment a card opens.
export const COVER_SIZES = "(max-width: 640px) 100vw, 70vw";

// a matted cover: its box in the card is larger, so the border round it is thin
export const isMatte = (art: Art) => art.kind === "image" && art.matte === true;

type Props = {
  art: Art;
  sizes: string;
  // load at once: the covers in the reel are on screen from the start
  eager?: boolean;
  // true when the picture only repeats what the words beside it already say
  decorative?: boolean;
};

// Remembered: a picture is drawn again only when it is given a different one,
// so the reel can swap its caption half-way through a move without redrawing
// seven covers.
export default memo(ProjectArt);

function ProjectArt({ art, sizes, eager = false, decorative = false }: Props) {
  const style = { "--pj-art-ratio": String(ratioOf(art)) } as CSSProperties;
  const loading = eager ? "eager" : "lazy";

  if (art.kind === "image") {
    return (
      <span className="pj-art" style={style}>
        <span className={art.matte ? "pj-art-box pj-art-screen pj-art-matte" : "pj-art-box pj-art-screen"}>
          <Image
            src={art.src}
            width={art.width}
            height={art.height}
            sizes={sizes}
            loading={loading}
            // a cover is drawn in the same frame it appears in, so a card
            // never opens as a blank panel that its picture pops into
            decoding={eager ? "sync" : "async"}
            alt={decorative ? "" : art.alt}
            draggable={false}
          />
        </span>
      </span>
    );
  }

  if (art.kind === "phones") {
    return (
      <span className="pj-art" style={style}>
        <span className="pj-art-box pj-phones" role={decorative ? undefined : "img"} aria-label={decorative ? undefined : art.alt}>
          {PHONES.map((phone, index) => (
            <span className="pj-phone" key={phone.src} aria-hidden="true">
              {index > 0 && <span className="pj-phone-arrow">→</span>}
              <Image src={phone.src} width={512} height={1024} sizes={sizes} loading={loading} alt="" draggable={false} />
              <b>{phone.step}</b>
              <small>{phone.words}</small>
            </span>
          ))}
        </span>
      </span>
    );
  }

  return (
    <span className="pj-art" style={style}>
      <span className="pj-art-box pj-speech" role={decorative ? undefined : "img"} aria-label={decorative ? undefined : art.alt}>
        <span className="pj-speech-said" aria-hidden="true">
          <b>Teacher says</b>
          <span className="pj-speech-wave">
            {WAVE.map((height, index) => (
              <i key={index} style={{ height: `${height}%` }} />
            ))}
          </span>
          <span className="pj-speech-words">{SPOKEN}</span>
        </span>
        <span className="pj-speech-arrow" aria-hidden="true">
          →
        </span>
        <span className="pj-speech-steps" aria-hidden="true">
          <b>Each student sees</b>
          {STEPS.map((step, index) => (
            <span key={step}>
              <i>{index + 1}</i>
              {step}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
