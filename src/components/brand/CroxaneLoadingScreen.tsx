"use client";

import { motion, useReducedMotion } from "motion/react";

type CroxaneLoaderProps = {
  label?: string;
  showLabel?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
};

const SIZE = {
  sm: 40,
  md: 56,
  lg: 72,
} as const;

/**
 * Animated Croxane mark — same motion language as Bramsy’s loader
 * (soft glow, entrance, heartbeat breathe, staggered dots), using the real logo.
 */
export function CroxaneLoader({
  label = "Loading",
  showLabel = false,
  className = "",
  size = "md",
}: CroxaneLoaderProps) {
  const reduceMotion = useReducedMotion();
  const markSize = SIZE[size];

  return (
    <div
      className={`flex flex-col items-center justify-center ${className}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      <div className="relative flex items-center justify-center">
        {!reduceMotion && (
          <motion.span
            aria-hidden
            className="absolute inset-0 m-auto size-[140%] rounded-full bg-[radial-gradient(circle,rgba(255,92,122,0.22)_0%,transparent_68%)]"
            animate={{ opacity: [0.35, 0.75, 0.35], scale: [0.92, 1.08, 0.92] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          />
        )}

        <motion.div
          className="relative"
          style={{ width: markSize, height: markSize }}
          initial={reduceMotion ? false : { opacity: 0, scale: 0.88 }}
          animate={
            reduceMotion
              ? { opacity: 1, scale: 1 }
              : {
                  opacity: [0.72, 1, 0.72],
                  scale: 1,
                  y: [0, -3, 0],
                }
          }
          transition={
            reduceMotion
              ? { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
              : {
                  opacity: {
                    duration: 1.6,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  y: {
                    duration: 1.6,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  scale: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                }
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo-icon-light.png"
            alt=""
            width={markSize}
            height={markSize}
            className="absolute inset-0 h-full w-full object-contain dark:hidden"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo-icon-dark.png"
            alt=""
            width={markSize}
            height={markSize}
            className="absolute inset-0 hidden h-full w-full object-contain dark:block"
          />
        </motion.div>
      </div>

      {!reduceMotion && (
        <div className="mt-5 flex items-center gap-1.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="size-1.5 rounded-full bg-croxane-coral"
              animate={{ opacity: [0.25, 1, 0.25], scale: [0.85, 1, 0.85] }}
              transition={{
                duration: 1.1,
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.18,
              }}
            />
          ))}
        </div>
      )}

      {showLabel && (
        <p className="mt-5 text-xs font-medium tracking-wide text-croxane-muted">
          {label}
        </p>
      )}
    </div>
  );
}

type CroxaneLoadingOverlayProps = {
  variant?: "fullscreen" | "contained";
  label?: string;
  className?: string;
};

/** Blocking overlay for section transitions — blurred, translucent backdrop. */
export function CroxaneLoadingOverlay({
  variant = "fullscreen",
  label = "Loading",
  className = "",
}: CroxaneLoadingOverlayProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={`z-[100] flex items-center justify-center ${
        variant === "fullscreen"
          ? "fixed inset-0"
          : "absolute inset-0 min-h-full"
      } ${className}`}
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduceMotion ? undefined : { opacity: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      role="alertdialog"
      aria-busy="true"
      aria-label={label}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-background/40 backdrop-blur-md"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,92,122,0.12)_0%,transparent_55%)]"
      />
      <CroxaneLoader size="lg" label={label} className="relative" />
    </motion.div>
  );
}

/** @deprecated Prefer CroxaneLoader / CroxaneLoadingOverlay */
export function CroxaneLoadingScreen({
  size = 88,
  className = "",
  label = "Loading Croxane",
}: {
  size?: number;
  className?: string;
  label?: string;
}) {
  const mapped = size >= 90 ? "lg" : size >= 56 ? "md" : "sm";
  return <CroxaneLoader size={mapped} label={label} className={className} />;
}
