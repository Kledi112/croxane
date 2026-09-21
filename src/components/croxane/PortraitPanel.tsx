"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  generatePortraitAction,
  refreshVisualIdentityAction,
} from "@/lib/actions/portrait";

type PortraitPanelProps = {
  title?: string;
  summary?: string;
  motifs?: string[];
  mood?: string;
  formLanguage?: string;
  texture?: string;
  motif?: string;
  imageUrl?: string | null;
  showGenerate?: boolean;
};

export function PortraitPanel({
  title,
  summary,
  motifs,
  mood,
  formLanguage,
  texture,
  motif,
  imageUrl,
  showGenerate = true,
}: PortraitPanelProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const displayUrl = localUrl ?? imageUrl ?? null;

  function onGenerate(refreshSpec: boolean) {
    setError(null);
    startTransition(async () => {
      const result = refreshSpec
        ? await refreshVisualIdentityAction()
        : await generatePortraitAction();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setLocalUrl(result.url);
      router.refresh();
    });
  }

  return (
    <div className="croxane-card p-4">
      <p className="text-xs tracking-[0.14em] text-croxane-muted uppercase">
        Visual identity
      </p>
      {displayUrl ? (
        <div className="relative mt-3 aspect-square w-full max-w-xs overflow-hidden rounded-2xl border border-croxane-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displayUrl}
            alt={title || "Croxane visual identity"}
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
      {title ? (
        <p className="mt-3 font-serif text-xl text-croxane-white">{title}</p>
      ) : null}
      {summary ? (
        <p className="mt-1 text-sm text-croxane-muted">{summary}</p>
      ) : null}
      {formLanguage ? (
        <p className="mt-2 text-xs text-croxane-muted">Form: {formLanguage}</p>
      ) : null}
      {texture ? (
        <p className="mt-1 text-xs text-croxane-muted">Texture: {texture}</p>
      ) : null}
      {motif ? (
        <p className="mt-1 text-xs text-croxane-muted">Motif: {motif}</p>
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
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => onGenerate(false)}
            className="inline-flex rounded-lg border border-croxane-border px-3 py-2 text-xs font-semibold text-croxane-white hover:border-croxane-orange disabled:opacity-50"
          >
            {pending
              ? "Generating…"
              : displayUrl
                ? "Regenerate image"
                : "Generate image"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => onGenerate(true)}
            className="inline-flex rounded-lg bg-foreground px-3 py-2 text-xs font-semibold text-background disabled:opacity-50"
          >
            Refresh visual identity
          </button>
        </div>
      ) : null}
      {showGenerate ? (
        <p className="mt-2 text-xs text-croxane-muted">
          Abstract emblem from your Croxane — palette, form, texture, motif,
          mood.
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
