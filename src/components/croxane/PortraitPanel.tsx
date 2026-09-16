"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { generatePortraitAction } from "@/lib/actions/portrait";
import { CREDIT_COSTS } from "@/lib/credits-catalog";

type PortraitPanelProps = {
  title?: string;
  summary?: string;
  motifs?: string[];
  mood?: string;
  imageUrl?: string | null;
  showGenerate?: boolean;
};

export function PortraitPanel({
  title,
  summary,
  motifs,
  mood,
  imageUrl,
  showGenerate = true,
}: PortraitPanelProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const displayUrl = localUrl ?? imageUrl ?? null;

  function onGenerate() {
    setError(null);
    startTransition(async () => {
      const result = await generatePortraitAction();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setLocalUrl(result.url);
      router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-croxane-border p-4">
      <p className="text-xs tracking-[0.14em] text-croxane-muted uppercase">
        Portrait
      </p>
      {displayUrl ? (
        <div className="relative mt-3 aspect-square w-full max-w-xs overflow-hidden rounded-lg border border-croxane-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displayUrl}
            alt={title || "Croxane portrait"}
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
      {title ? (
        <p className="mt-3 font-display text-lg text-croxane-white">{title}</p>
      ) : null}
      {summary ? (
        <p className="mt-1 text-sm text-croxane-muted">{summary}</p>
      ) : null}
      {motifs && motifs.length > 0 ? (
        <p className="mt-2 text-xs text-croxane-muted">
          Motifs: {motifs.join(" · ")}
        </p>
      ) : null}
      {mood ? (
        <p className="mt-1 text-xs text-croxane-muted">Mood: {mood}</p>
      ) : null}
      {showGenerate ? (
        <button
          type="button"
          disabled={pending}
          onClick={onGenerate}
          className="mt-4 inline-flex rounded-lg border border-croxane-border px-3 py-2 text-xs font-semibold text-croxane-white hover:border-croxane-coral disabled:opacity-50"
        >
          {pending
            ? "Generating…"
            : displayUrl
              ? "Regenerate portrait"
              : "Generate portrait"}
        </button>
      ) : null}
      {showGenerate ? (
        <p className="mt-2 text-xs text-croxane-muted">
          Costs {CREDIT_COSTS.portrait} Credits
        </p>
      ) : null}
      {error ? (
        <p className="mt-2 text-sm text-croxane-coral" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
