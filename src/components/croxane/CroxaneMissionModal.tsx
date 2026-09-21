"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { runDiscoveryAction } from "@/lib/actions/discovery";

type CroxaneMissionModalProps = {
  open: boolean;
  onClose: () => void;
  croxaneActive: boolean;
  hasPersona: boolean;
};

export function CroxaneMissionModal({
  open,
  onClose,
  croxaneActive,
  hasPersona,
}: CroxaneMissionModalProps) {
  const router = useRouter();
  const [custom, setCustom] = useState("");
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function close() {
    if (pending) return;
    setDone(null);
    setError(null);
    onClose();
  }

  function onSend() {
    setError(null);
    const note = custom.trim();

    if (!croxaneActive || !hasPersona) {
      setDone(
        "Activate your Croxane and import a Persona first. It cannot look until it has your context.",
      );
      return;
    }

    startTransition(async () => {
      const result = await runDiscoveryAction(
        note || "Find builders worth talking to about current work",
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDone(
        result.recommendations > 0
          ? `Your Croxane is back with ${result.recommendations} ${result.recommendations === 1 ? "person" : "people"} and a why-match for each.`
          : "Your Croxane looked. It did not find a specific enough why-match yet.",
      );
      router.refresh();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-4 py-6 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="croxane-mission-title"
      onClick={close}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-croxane-border bg-croxane-charcoal p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {done ? (
          <>
            <h3
              id="croxane-mission-title"
              className="font-display text-xl font-semibold text-croxane-white"
            >
              {done.includes("did not find")
                ? "Nothing specific enough"
                : "Your Croxane looked"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
              {done}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  close();
                  router.push("/croxane");
                }}
                className="rounded-lg bg-croxane-coral px-4 py-2.5 text-sm font-semibold text-croxane-on-coral"
              >
                Open Home
              </button>
              <button
                type="button"
                onClick={close}
                className="rounded-lg border border-croxane-border px-4 py-2.5 text-sm text-croxane-white hover:border-croxane-coral"
              >
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <h3
              id="croxane-mission-title"
              className="font-display text-xl font-semibold text-croxane-white"
            >
              Put your Croxane to work
            </h3>
            <p className="mt-1 text-sm text-croxane-muted">
              Find people from current work — collaborators, not an audience.
            </p>

            <label className="mt-4 block text-xs text-croxane-muted">
              Who should it look for? (optional)
              <textarea
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="e.g. a technical cofounder who has shipped consumer AI…"
                className="mt-1 w-full resize-none rounded-lg border border-croxane-border bg-croxane-black/50 px-3 py-2 text-sm text-croxane-white placeholder:text-croxane-muted"
              />
            </label>

            {error ? (
              <p className="mt-3 text-sm text-croxane-coral" role="alert">
                {error}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={onSend}
                className="rounded-lg bg-croxane-coral px-4 py-2.5 text-sm font-semibold text-croxane-on-coral disabled:opacity-50"
              >
                {pending ? "Looking…" : "Find people"}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={close}
                className="rounded-lg border border-croxane-border px-4 py-2.5 text-sm text-croxane-white hover:border-croxane-coral"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
