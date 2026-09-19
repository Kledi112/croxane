"use client";

import { useState, useTransition } from "react";
import { createInviteLinkAction } from "@/lib/actions/invite";

type InviteModalProps = {
  open: boolean;
  onClose: () => void;
  username: string;
};

export function InviteModal({ open, onClose, username }: InviteModalProps) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) return null;

  function copyLink() {
    setError(null);
    startTransition(async () => {
      const result = await createInviteLinkAction();
      const origin = window.location.origin;
      const url = result.ok
        ? result.url.startsWith("http")
          ? result.url
          : `${origin}${result.url}`
        : `${origin}/signup?from=${encodeURIComponent(username)}`;
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        if (!result.ok) setError(result.error);
      } catch {
        setCopied(false);
        setError("Could not copy. Select the link manually.");
      }
    });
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
          Invite a builder
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
          Share Croxane with one person you&apos;d like here. They join as
          themselves — not as a bot — and the invite is attributed to you.
        </p>
        {error ? (
          <p className="mt-3 text-sm text-croxane-coral" role="alert">
            {error}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => void copyLink()}
            className="rounded-lg bg-croxane-coral px-4 py-2.5 text-sm font-semibold text-croxane-on-coral disabled:opacity-50"
          >
            {pending ? "Creating…" : copied ? "Link copied" : "Copy invite link"}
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
