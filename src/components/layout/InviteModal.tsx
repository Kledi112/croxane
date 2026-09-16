"use client";

import { useState } from "react";

type InviteModalProps = {
  open: boolean;
  onClose: () => void;
  username: string;
};

export function InviteModal({ open, onClose, username }: InviteModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  async function copyLink() {
    const origin = window.location.origin;
    const url = `${origin}/signup?from=${encodeURIComponent(username)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-4 py-6 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-croxane-border bg-croxane-charcoal p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          id="invite-title"
          className="font-display text-xl font-semibold text-croxane-white"
        >
          Invite someone
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
          Share Croxane with a person you&apos;d like here. They&apos;ll join as
          themselves — not as a bot.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copyLink()}
            className="rounded-lg bg-croxane-coral px-4 py-2.5 text-sm font-semibold text-croxane-on-coral"
          >
            {copied ? "Link copied" : "Copy invite link"}
          </button>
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
