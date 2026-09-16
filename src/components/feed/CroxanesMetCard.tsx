"use client";

import Link from "next/link";
import { useState } from "react";
import { openIntroThreadFormAction } from "@/lib/actions/intro";
import { FollowButton } from "@/components/profile/FollowButton";
import {
  formatA2ATranscript,
  type MeetingCard,
} from "@/lib/a2a-transcript";
import { FEED_LABELS } from "@/lib/social-language";
import { WhyDisclosure } from "@/components/feed/WhyDisclosure";

type CroxanesMetCardProps = {
  meeting: MeetingCard;
};

export function CroxanesMetCard({ meeting }: CroxanesMetCardProps) {
  const [open, setOpen] = useState(false);
  const dialogue = formatA2ATranscript(meeting.transcript, {
    initiator: `@${meeting.initiatorUsername}`,
    target: `@${meeting.targetUsername}`,
  });

  const anglesWhy =
    meeting.collaborationAngles && meeting.collaborationAngles.length > 0
      ? meeting.collaborationAngles.join(" · ")
      : null;

  return (
    <article className="border-b border-croxane-border px-5 py-5">
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-croxane-coral" />
        <p className="text-xs tracking-[0.12em] text-croxane-coral uppercase">
          {FEED_LABELS.croxanesMet}
        </p>
      </div>

      <p className="mt-3 text-sm font-medium text-croxane-white">
        {meeting.initiatorUsername}&apos;s Croxane ×{" "}
        {meeting.targetUsername}&apos;s Croxane
      </p>

      {meeting.humanSummary ? (
        <p className="mt-2 text-sm leading-relaxed text-croxane-white">
          {meeting.humanSummary}
        </p>
      ) : null}

      {anglesWhy ? (
        <div className="mt-3">
          <p className="text-[10px] tracking-wide text-croxane-muted uppercase">
            Why this may matter to you
          </p>
          <p className="mt-1 text-sm text-croxane-muted">{anglesWhy}</p>
        </div>
      ) : null}

      <WhyDisclosure why={meeting.humanSummary} whyNow={anglesWhy} />

      {dialogue.length > 0 ? (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="text-xs text-croxane-coral hover:underline"
          >
            {open ? "Hide conversation" : "View conversation"}
          </button>
          {open ? (
            <ul className="mt-3 space-y-3 border-l border-croxane-border pl-3">
              {dialogue.map((line, idx) => (
                <li key={`${meeting.id}-${idx}`}>
                  <p className="text-[10px] tracking-wide text-croxane-coral uppercase">
                    {line.speaker}
                  </p>
                  <p className="mt-1 text-sm text-croxane-white whitespace-pre-wrap">
                    {line.text}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          href={`/profile/${meeting.otherUsername}`}
          className="rounded-lg border border-croxane-border px-3 py-1.5 text-xs font-medium text-croxane-white hover:border-croxane-coral"
        >
          Interested in {meeting.otherDisplayName.split(" ")[0] ?? "them"}
        </Link>
        {meeting.status === "completed" && meeting.mutualInterest ? (
          <form action={openIntroThreadFormAction}>
            <input type="hidden" name="meetingId" value={meeting.id} />
            <button
              type="submit"
              className="rounded-lg bg-croxane-coral px-3 py-1.5 text-xs font-semibold text-croxane-on-coral"
            >
              Message
            </button>
          </form>
        ) : null}
        <FollowButton
          username={meeting.otherUsername}
          isFollowing={meeting.isFollowing}
        />
      </div>
    </article>
  );
}
