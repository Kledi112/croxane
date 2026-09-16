"use client";

import { Moon, Sun, Monitor } from "lucide-react";
import {
  useTheme,
  type ThemePreference,
} from "@/components/theme/ThemeProvider";

const OPTIONS: {
  value: ThemePreference;
  label: string;
  Icon: typeof Sun;
}[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

type ThemeToggleProps = {
  /** Compact icon that cycles light ↔ dark (skips system). */
  compact?: boolean;
  className?: string;
};

export function ThemeToggle({ compact = false, className = "" }: ThemeToggleProps) {
  const { preference, resolved, setPreference } = useTheme();

  if (compact) {
    const next: ThemePreference = resolved === "dark" ? "light" : "dark";
    return (
      <button
        type="button"
        onClick={() => setPreference(next)}
        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-croxane-muted transition-colors hover:bg-croxane-charcoal hover:text-croxane-white ${className}`}
        aria-label={`Switch to ${next} mode`}
        title={`Switch to ${next} mode`}
      >
        {resolved === "dark" ? (
          <Sun className="h-4 w-4" strokeWidth={1.75} />
        ) : (
          <Moon className="h-4 w-4" strokeWidth={1.75} />
        )}
      </button>
    );
  }

  return (
    <div
      className={`grid grid-cols-3 gap-2 ${className}`}
      role="radiogroup"
      aria-label="Appearance"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setPreference(value)}
            className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs transition-colors ${
              active
                ? "border-croxane-coral bg-croxane-coral/10 text-croxane-white"
                : "border-croxane-border text-croxane-muted hover:border-croxane-coral/40 hover:text-croxane-white"
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.75} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
