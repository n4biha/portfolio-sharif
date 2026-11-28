/*
  The crayon look, defined once and used by anything with the `boil` class.

  Each filter does two things: pushes the artwork's edges around a little (so
  outlines look hand-drawn) and knocks tiny specks out of it (the waxy grain of
  crayon on paper). There are three, each with different noise; the board flips
  between them about six times a second, which is the "boil" you get in
  hand-drawn animation where every frame is drawn again slightly differently.
*/
const SEEDS = [3, 17, 42];

export default function CrayonFilters() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <defs>
        {SEEDS.map((seed, i) => (
          <filter key={i} id={`boil-${i}`} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={seed} result="wobble" />
            <feDisplacementMap in="SourceGraphic" in2="wobble" scale="5" xChannelSelector="R" yChannelSelector="G" result="moved" />
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed + 100} result="grain" />
            {/* keep most of the picture, drop it where the grain noise runs high */}
            <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.85" result="wax" />
            <feComposite in="moved" in2="wax" operator="in" />
          </filter>
        ))}
        {/* wobble only, for art that already has its own crayon grain drawn in */}
        {SEEDS.map((seed, i) => (
          <filter key={i} id={`wobble-${i}`} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={seed} result="wobble" />
            <feDisplacementMap in="SourceGraphic" in2="wobble" scale="4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        ))}
      </defs>
    </svg>
  );
}
