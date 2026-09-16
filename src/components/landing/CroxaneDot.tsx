"use client";

import { motion, useReducedMotion } from "motion/react";

type CroxaneDotProps = {
  size?: number;
  state?: "static" | "pulse" | "explore" | "meet";
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
};

export function CroxaneDot({
  size = 10,
  state = "static",
  className = "",
  "aria-hidden": ariaHidden = true,
}: CroxaneDotProps) {
  const reduceMotion = useReducedMotion();
  const effective = reduceMotion ? "static" : state;

  return (
    <motion.span
      className={`cx-dot cx-dot--${effective} ${className}`.trim()}
      aria-hidden={ariaHidden}
      style={{ width: size, height: size }}
      animate={
        effective === "pulse"
          ? { scale: [1, 1.18, 1], opacity: [0.85, 1, 0.85] }
          : effective === "explore"
            ? { x: [0, 4, -3, 2, 0], y: [0, -3, 2, -1, 0] }
            : effective === "meet"
              ? { scale: [1, 1.25, 1], opacity: [0.9, 1, 0.9] }
              : undefined
      }
      transition={
        effective === "static"
          ? undefined
          : {
              duration: effective === "explore" ? 4.5 : 2.4,
              repeat: Infinity,
              ease: "easeInOut",
            }
      }
    />
  );
}
