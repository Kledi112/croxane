"use client";

import { motion, useReducedMotion } from "motion/react";

type WelcomeTheme = "light" | "dark";

type WelcomeThemeToggleProps = {
  theme: WelcomeTheme;
  onToggle: () => void;
};

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      aria-hidden
      className="welcome-theme-icon welcome-theme-icon-sun"
    >
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <g
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      >
        <path d="M12 2.5v2.2" />
        <path d="M12 19.3v2.2" />
        <path d="M2.5 12h2.2" />
        <path d="M19.3 12h2.2" />
        <path d="M5.05 5.05l1.55 1.55" />
        <path d="M17.4 17.4l1.55 1.55" />
        <path d="M17.4 6.6l1.55-1.55" />
        <path d="M5.05 18.95l1.55-1.55" />
      </g>
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      aria-hidden
      className="welcome-theme-icon welcome-theme-icon-moon"
    >
      <path
        fill="currentColor"
        d="M18.4 14.2A7.2 7.2 0 0 1 9.8 5.6 7.4 7.4 0 1 0 18.4 14.2Z"
      />
    </svg>
  );
}

export function WelcomeThemeToggle({
  theme,
  onToggle,
}: WelcomeThemeToggleProps) {
  const reduceMotion = useReducedMotion();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className="welcome-theme-toggle"
      onClick={onToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      title={isDark ? "Light mode" : "Dark mode"}
    >
      <span className="welcome-theme-track" aria-hidden>
        <span className="welcome-theme-side welcome-theme-side-sun">
          <SunIcon />
        </span>
        <span className="welcome-theme-side welcome-theme-side-moon">
          <MoonIcon />
        </span>

        <motion.span
          className="welcome-theme-ball"
          initial={false}
          animate={{
            x: isDark ? 42 : 0,
            rotate: isDark ? 320 : 0,
          }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : {
                  x: { type: "spring", stiffness: 380, damping: 26 },
                  rotate: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
                }
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={
              isDark ? "/brand/logo-icon-dark.png" : "/brand/logo-icon-light.png"
            }
            alt=""
            width={22}
            height={22}
            className="welcome-theme-ball-img"
            draggable={false}
          />
        </motion.span>
      </span>
    </button>
  );
}
