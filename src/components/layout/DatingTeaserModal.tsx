"use client";

import { useState } from "react";

type DatingTeaserModalProps = {
  open: boolean;
  onClose: () => void;
};

export function DatingTeaserModal({ open, onClose }: DatingTeaserModalProps) {
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-4 py-6 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dating-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-croxane-border bg-croxane-charcoal p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[10px] font-semibold tracking-[0.16em] text-croxane-muted uppercase">
          Coming soon
        </p>
        <h3
          id="dating-title"
          className="mt-2 font-display text-xl font-semibold text-croxane-white"
        >
          Croxane Dating
        </h3>
        {saved ? (
          <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
            Noted. We&apos;ll let you know when this is ready.
          </p>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
              Tell your Croxane who you&apos;d like to meet.
            </p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              maxLength={400}
              placeholder="Someone curious, kind, and local…"
              className="mt-3 w-full resize-none rounded-lg border border-croxane-border bg-croxane-black/50 px-3 py-2 text-sm text-croxane-white placeholder:text-croxane-muted"
            />
          </>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          {!saved ? (
            <button
              type="button"
              onClick={() => setSaved(true)}
              className="rounded-lg bg-croxane-coral px-4 py-2.5 text-sm font-semibold text-croxane-on-coral"
            >
              Tell my Croxane
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-croxane-border px-4 py-2.5 text-sm text-croxane-white hover:border-croxane-coral"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
