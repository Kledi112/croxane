"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { runDiscoveryAction } from "@/lib/actions/discovery";

const MISSIONS = [
  { id: "people", label: "Find people" },
  { id: "need", label: "Find something I need" },
  { id: "collective", label: "Ask the Collective" },
  { id: "explore", label: "Explore for me" },
] as const;

type MissionId = (typeof MISSIONS)[number]["id"];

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
  const [mission, setMission] = useState<MissionId>("people");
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

    if (mission === "people") {
      if (!croxaneActive || !hasPersona) {
        setDone(
          "Your Croxane will look for people as soon as it has enough context. You can keep going — it works quietly in the background too.",
        );
        return;
      }
      startTransition(async () => {
        const result = await runDiscoveryAction(note || "Find people worth knowing");
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setDone(
          result.recommendations > 0
            ? `Your Croxane is back with ${result.recommendations} ${result.recommendations === 1 ? "find" : "finds"}.`
            : "Your Croxane looked around. It will keep exploring.",
        );
        router.refresh();
      });
      return;
    }

    if (mission === "explore") {
      setDone("Your Croxane is exploring. Fresh posts and people are on Explore.");
      return;
    }

    if (mission === "collective") {
      setDone(
        "Your Croxane is asking the Collective. Insights will show up under Your Croxane when they’re ready.",
      );
      return;
    }

    setDone(
      "Your Croxane is looking for what you need. It will bring something back here.",
    );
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
              Your Croxane is on it
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
              {done}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {mission === "explore" ? (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    router.push("/explore");
                  }}
                  className="rounded-lg bg-croxane-coral px-4 py-2.5 text-sm font-semibold text-croxane-on-coral"
                >
                  Open Explore
                </button>
              ) : null}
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
              It already looks while you&apos;re away. Give it a mission if you
              want it to look for something now.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {MISSIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMission(item.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs ${
                    mission === item.id
                      ? "border-croxane-coral text-croxane-coral"
                      : "border-croxane-border text-croxane-muted hover:text-croxane-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="mt-4 block text-xs text-croxane-muted">
              What should your Croxane look for?
              <textarea
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Type it in your own words…"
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
                {pending ? "Looking…" : "Give it this mission"}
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
