"use client";

import { motion, useMotionValue, useSpring, useTransform, useVelocity, type MotionValue } from "framer-motion";
import { useState } from "react";
import type { Sticker as StickerData } from "@/lib/stickers";
import StickerArt from "./StickerArt";

type Props = {
  sticker: StickerData;
  index: number;
  position: [number, number]; // px from the centre of the board
  size: number;
  boardX: MotionValue<number>;
  boardY: MotionValue<number>;
  still: boolean; // reduced motion
  nextZ: () => number;
  onGrab: () => void;
};

/*
  One sticker. Three nested layers, each with one job, so the motions never
  fight over the same transform:
    1. parallax  — drifts a little more or less than the board when it's dragged
    2. drag      — picked up, tossed, tilts into the direction it's moving
    3. entrance  — slapped down on load, wiggles on hover
*/
export default function Sticker({ sticker, index, position, size, boardX, boardY, still, nextZ, onGrab }: Props) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const lean = useTransform(useVelocity(x), [-1800, 0, 1800], [-16, 0, 16], { clamp: true });
  const tilt = useSpring(lean, { stiffness: 260, damping: 18 });

  const parallaxX = useTransform(boardX, (v) => v * (sticker.depth - 1));
  const parallaxY = useTransform(boardY, (v) => v * (sticker.depth - 1));

  const [z, setZ] = useState(1);
  const [landed, setLanded] = useState(still);
  const r = sticker.rotate;

  return (
    <motion.div
      className="absolute top-1/2 left-1/2"
      style={{
        x: parallaxX,
        y: parallaxY,
        zIndex: z,
        width: size,
        height: size,
        marginLeft: position[0] - size / 2,
        marginTop: position[1] - size / 2,
      }}
    >
      <motion.div
        className="sticker h-full w-full cursor-grab touch-none outline-none active:cursor-grabbing"
        style={{ x, y, rotate: tilt }}
        drag
        dragMomentum
        dragTransition={{ power: 0.22, timeConstant: 240 }}
        whileDrag={{ scale: 1.14 }}
        onDragStart={() => {
          setZ(nextZ());
          onGrab();
        }}
        tabIndex={0}
        role="img"
        aria-label={sticker.label}
      >
        <motion.div
          className="relative h-full w-full"
          initial={still ? false : { opacity: 0, scale: 1.7, y: -50, rotate: r + 24 }}
          animate={{ opacity: 1, scale: 1, y: 0, rotate: r }}
          transition={{ type: "spring", stiffness: 420, damping: 17, delay: landed ? 0 : 2.4 + index * 0.13 }}
          onAnimationComplete={() => setLanded(true)}
          whileHover={still ? undefined : { rotate: [r, r - 7, r + 5, r - 3, r], transition: { duration: 0.55 } }}
        >
          <div className={`boil h-full w-full${sticker.image ? " boil-soft" : ""}`}>
            {sticker.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={sticker.image} alt="" draggable={false} className="h-full w-full object-contain" />
            ) : (
              <StickerArt id={sticker.id} />
            )}
          </div>
          <span className="sticker-label">{sticker.label}</span>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
