"use client";

import { useState } from "react";

type WhyDisclosureProps = {
  why?: string | null;
  whyNow?: string | null;
  defaultOpen?: boolean;
};

export function WhyDisclosure({
  why,
  whyNow,
  defaultOpen = false,
}: WhyDisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);
  if (!why && !whyNow) return null;

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-xs text-croxane-coral hover:underline"
      >
        {open ? "Hide why" : "Why?"}
      </button>
      {open ? (
        <div className="mt-2 space-y-2 border-l border-croxane-border pl-3">
          {why ? (
            <div>
              <p className="text-[10px] tracking-wide text-croxane-muted uppercase">
                Why
              </p>
              <p className="mt-1 text-sm text-croxane-white whitespace-pre-wrap">
                {why}
              </p>
            </div>
          ) : null}
          {whyNow ? (
            <div>
              <p className="text-[10px] tracking-wide text-croxane-muted uppercase">
                Why now
              </p>
              <p className="mt-1 text-sm text-croxane-white whitespace-pre-wrap">
                {whyNow}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

type FoundForYouWhyProps = {
  reason?: string | null;
};

export function FoundForYouWhy({ reason }: FoundForYouWhyProps) {
  const [open, setOpen] = useState(false);
  const line = reason?.trim() || "Relevant to something you're exploring right now.";

  return (
    <div className="mt-2">
      <p className="text-xs text-croxane-muted">
        Found for you ·{" "}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-croxane-muted underline-offset-2 hover:text-croxane-white hover:underline"
        >
          Why?
        </button>
      </p>
      {open ? (
        <p className="mt-1 text-xs leading-relaxed text-croxane-muted">{line}</p>
      ) : null}
    </div>
  );
}
