"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setRecommendationStatusAction } from "@/lib/actions/discovery";
import type { RecommendationCard } from "@/lib/recommendations";
import { CREDIT_COSTS } from "@/lib/credits-catalog";
import { FEED_LABELS } from "@/lib/social-language";
import { WhyDisclosure } from "@/components/feed/WhyDisclosure";

type IntroductionCardProps = {
  rec: RecommendationCard;
};

export function IntroductionCard({ rec }: IntroductionCardProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [meetingNote, setMeetingNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function setStatus(status: "interested" | "ignored") {
    setError(null);
    setMeetingNote(null);
    startTransition(async () => {
      const result = await setRecommendationStatusAction(rec.id, status);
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
              "Your Croxanes found fit — Message from meetings.",
          );
        } else {
          setMeetingNote(
            result.meeting.humanSummary ||
              "Your Croxanes met; they did not find a strong networking fit.",
          );
        }
      }
      router.refresh();
    });
  }

  return (
    <article className="border-b border-croxane-border px-5 py-5">
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-croxane-coral" />
        <p className="text-xs tracking-[0.12em] text-croxane-coral uppercase">
          {FEED_LABELS.introduction}
        </p>
      </div>

      <Link
        href={`/profile/${rec.targetUsername}`}
        className="mt-3 block font-display text-lg font-semibold text-croxane-white hover:underline"
      >
        {rec.targetDisplayName}
      </Link>
      <p className="text-xs text-croxane-muted">@{rec.targetUsername}</p>

      {rec.headline ? (
        <p className="mt-3 text-sm font-medium text-croxane-white">
          {rec.headline}
        </p>
      ) : (
        <p className="mt-3 text-sm text-croxane-white line-clamp-3">
          {rec.reason}
        </p>
      )}

      <WhyDisclosure why={rec.reason} whyNow={rec.whyNow} />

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
          href={`/profile/${rec.targetUsername}`}
          className="rounded-lg border border-croxane-border px-3 py-1.5 text-xs font-medium text-croxane-white hover:border-croxane-coral"
        >
          View {rec.targetDisplayName.split(" ")[0] ?? "profile"}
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
          Not for me
        </button>
      </div>
      <p className="mt-2 text-[10px] text-croxane-muted">
        Interested starts a Croxane meeting · {CREDIT_COSTS.a2a} Credits
      </p>
    </article>
  );
}
