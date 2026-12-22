import type { TextPiece } from "@/lib/experiences";

// A description from experiences.js: plain strings, with the `{ strong }`
// pieces set in bold.
export default function RichText({ pieces }: { pieces: TextPiece[] }) {
  return (
    <>
      {pieces.map((piece, i) =>
        typeof piece === "string" ? piece : <strong key={i}>{piece.strong}</strong>,
      )}
    </>
  );
}
