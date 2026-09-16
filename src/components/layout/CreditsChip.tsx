"use client";

import Link from "next/link";
import { Coins } from "lucide-react";

type CreditsChipProps = {
  balance: number;
  onNavigate?: () => void;
  /** denser for mobile top bar */
  size?: "sm" | "md";
  className?: string;
};

export function CreditsChip({
  balance,
  onNavigate,
  size = "md",
  className = "",
}: CreditsChipProps) {
  const low = balance < 20;
  const pad = size === "sm" ? "gap-1.5 px-2 py-1" : "gap-2 px-2.5 py-1.5";
  const text = size === "sm" ? "text-xs" : "text-sm";

  return (
    <Link
      href="/credits"
      prefetch={false}
      onClick={onNavigate}
      className={`inline-flex items-center rounded-full border transition-colors ${pad} ${text} ${
        low
          ? "border-croxane-coral/40 bg-croxane-coral/10 text-croxane-coral"
          : "border-croxane-border bg-croxane-charcoal/50 text-croxane-white hover:border-croxane-coral/50"
      } ${className}`}
      title="Credits"
    >
      <Coins
        className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"}
        strokeWidth={1.75}
        aria-hidden
      />
      <span className="font-medium tabular-nums">
        {balance.toLocaleString()}
      </span>
      <span className="sr-only">credits</span>
    </Link>
  );
}
