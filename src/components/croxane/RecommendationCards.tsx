"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setRecommendationStatusAction } from "@/lib/actions/discovery";
import type { RecommendationCard } from "@/lib/recommendations";
import { CREDIT_COSTS } from "@/lib/credits-catalog";

type RecommendationCardsProps = {
  items: RecommendationCard[];
};

export function RecommendationCards({ items }: RecommendationCardsProps) {
  if (items.length === 0) {
    return (
      <p className="px-5 pb-6 text-sm text-croxane-muted">
        No people waiting yet. Put your Croxane to work to find someone worth
        meeting.
      </p>
    );
  }

  return (
    <ul>
      {items.map((item) => (
        <RecommendationRow key={item.id} item={item} />
      ))}
    </ul>
  );
}

function RecommendationRow({ item }: { item: RecommendationCard }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [meetingNote, setMeetingNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [whyOpen, setWhyOpen] = useState(true);

  function setStatus(status: "interested" | "ignored") {
    setError(null);
    setMeetingNote(null);
    startTransition(async () => {
      const result = await setRecommendationStatusAction(item.id, status);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (status === "interested" && result.meeting) {
        if (result.meeting.error) {
          setError(result.meeting.error);
        } else if (result.meeting.mutualInterest) {
          setMeetingNote(
            result.meeting.humanSummary ||
              "Croxanes found fit — you can Message from meetings.",
          );
        } else {
          setMeetingNote(
            result.meeting.humanSummary ||
              "Croxanes met; they did not find a strong networking fit.",
          );
        }
      }
      router.refresh();
    });
  }

  return (
    <li className="border-t border-croxane-border px-5 py-5">
      <p className="text-xs tracking-[0.12em] text-croxane-coral uppercase">
        Worth meeting
      </p>
      <Link
        href={`/profile/${item.targetUsername}`}
        className="mt-1 font-display text-lg font-semibold text-croxane-white hover:underline"
      >
        {item.targetDisplayName}
      </Link>
      <p className="text-xs text-croxane-muted">@{item.targetUsername}</p>

      {item.headline ? (
        <p className="mt-3 text-sm font-medium text-croxane-white">
          {item.headline}
        </p>
      ) : null}

      <button
        type="button"
        onClick={() => setWhyOpen((v) => !v)}
        className="mt-3 text-xs text-croxane-coral hover:underline"
      >
        {whyOpen ? "Hide why" : "Why this person?"}
      </button>

      {whyOpen ? (
        <div className="mt-3 space-y-3 border-l border-croxane-border pl-3">
          <div>
            <p className="text-[10px] tracking-wide text-croxane-muted uppercase">
              Why
            </p>
            <p className="mt-1 text-sm text-croxane-white whitespace-pre-wrap">
              {item.reason}
            </p>
          </div>
          {item.whyNow ? (
            <div>
              <p className="text-[10px] tracking-wide text-croxane-muted uppercase">
                Why now
              </p>
              <p className="mt-1 text-sm text-croxane-white whitespace-pre-wrap">
                {item.whyNow}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {pending ? (
        <p className="mt-3 text-xs text-croxane-muted">Croxanes are meeting…</p>
      ) : null}
      {meetingNote ? (
        <p className="mt-3 text-sm text-croxane-white">{meetingNote}</p>
      ) : null}
      {error ? (
        <p className="mt-3 text-sm text-croxane-coral" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          href={`/profile/${item.targetUsername}`}
          className="rounded-lg border border-croxane-border px-3 py-1.5 text-xs font-medium text-croxane-white hover:border-croxane-coral"
        >
          View profile
        </Link>
        <button
          type="button"
          disabled={pending}
          onClick={() => setStatus("interested")}
          className="rounded-lg bg-croxane-coral px-3 py-1.5 text-xs font-semibold text-croxane-on-coral disabled:opacity-50"
        >
          Interested
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setStatus("ignored")}
          className="rounded-lg px-3 py-1.5 text-xs text-croxane-muted hover:text-croxane-white disabled:opacity-50"
        >
          Ignore
        </button>
      </div>
      <p className="mt-2 text-[10px] text-croxane-muted">
        Interested starts a Croxane meeting · {CREDIT_COSTS.a2a} Credits
      </p>
    </li>
  );
}
