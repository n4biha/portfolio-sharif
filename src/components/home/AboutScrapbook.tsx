import Image from "next/image";
import type { RefObject } from "react";
import portrait from "../../../public/images/nabiha-portrait.jpg";
import artist from "../../../public/images/smiski-footer/smiski-artist.png";
import music from "../../../public/images/smiski-footer/smiski-music.png";
import reading from "../../../public/images/smiski-footer/smiski-reading.png";

const SMISKIS = [
  { src: artist, label: "Making art" },
  { src: music, label: "On repeat" },
  { src: reading, label: "Reading" },
];

/*
  The About Me scrapbook: a two-page spread that opens over the home page.
  Left, the portrait taped to a pale green grid page. Right, a short bio and
  three Smiskis.

  It is a native <dialog> opened with showModal(), so the browser handles the
  rest: Escape closes it, the keyboard stays inside it while it is open, and
  focus goes back to the "About me" button afterwards.
*/
export default function AboutScrapbook({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      className="nb-scrap"
      aria-labelledby="nb-scrap-title"
      // a click on the dark area around the pages lands on the dialog itself
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="nb-spread">
        <button type="button" className="nb-close" aria-label="Close scrapbook" onClick={close}>
          ×
        </button>

        <div className="nb-journal">
          <div className="nb-print">
            <div className="nb-print-photo">
              {/* eager: it is ready before the scrapbook is first opened */}
              <Image
                src={portrait}
                alt="Nabiha sitting on a stone ledge, smiling"
                fill
                loading="eager"
                sizes="(max-width: 570px) 70vw, 300px"
              />
            </div>
          </div>
        </div>

        <div className="nb-page">
          <h2 id="nb-scrap-title">A little about me.</h2>
          <p>
            I study Data Science and Cognitive Science at UC Berkeley. I like learning something new and finding a way
            to teach it to someone else.
          </p>
          <ul className="nb-smiskis">
            {SMISKIS.map((s) => (
              <li key={s.label}>
                <span className="nb-smiski">
                  <Image src={s.src} alt="" fill sizes="110px" />
                </span>
                {s.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  );
}
