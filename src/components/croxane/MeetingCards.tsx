"use client";

import Link from "next/link";
import { useState } from "react";
import { openIntroThreadFormAction } from "@/lib/actions/intro";
import { FollowButton } from "@/components/profile/FollowButton";
import {
  formatA2ATranscript,
  type MeetingCard,
} from "@/lib/a2a-transcript";

type MeetingCardsProps = {
  items: MeetingCard[];
  title?: string;
};

export function MeetingCards({ items, title }: MeetingCardsProps) {
  if (items.length === 0) {
    return (
      <p className="px-5 pb-6 text-sm text-croxane-muted">
        No Croxane meetings yet. Hit Interested on a recommendation to start an
        A2A meeting.
      </p>
    );
  }

  return (
    <div>
      {title ? (
        <h2 className="px-5 py-3 text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
          {title}
        </h2>
      ) : null}
      <ul>
        {items.map((item) => (
          <MeetingCardRow key={item.id} item={item} />
        ))}
      </ul>
    </div>
  );
}

function MeetingCardRow({ item }: { item: MeetingCard }) {
  const [open, setOpen] = useState(false);
  const dialogue = formatA2ATranscript(item.transcript, {
    initiator: `@${item.initiatorUsername}`,
    target: `@${item.targetUsername}`,
  });

  return (
    <li className="border-t border-croxane-border px-5 py-4">
      <p className="text-xs tracking-[0.12em] text-croxane-coral uppercase">
        {item.status === "completed" && item.mutualInterest
          ? "Networking ready"
          : item.status === "completed"
            ? "Croxane meeting"
            : item.status === "running"
              ? "Meeting in progress"
              : `Meeting ${item.status}`}
      </p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/profile/${item.otherUsername}`}
            className="font-medium text-croxane-white hover:underline"
          >
            {item.otherDisplayName}
          </Link>
          <p className="text-xs text-croxane-muted">@{item.otherUsername}</p>
          {item.humanSummary ? (
            <p className="mt-2 text-sm text-croxane-white">{item.humanSummary}</p>
          ) : null}
          {item.collaborationAngles && item.collaborationAngles.length > 0 ? (
            <ul className="mt-2 list-inside list-disc text-xs text-croxane-muted">
              {item.collaborationAngles.map((angle) => (
                <li key={angle}>{angle}</li>
              ))}
            </ul>
          ) : null}

          {dialogue.length > 0 ? (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="text-xs text-croxane-coral hover:underline"
              >
                {open ? "Hide Croxane conversation" : "See Croxane conversation"}
              </button>
              {open ? (
                <ul className="mt-3 space-y-3 border-l border-croxane-border pl-3">
                  {dialogue.map((line, idx) => (
                    <li key={`${item.id}-${idx}`}>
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
        </div>
        {item.status === "completed" && item.mutualInterest ? (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <form action={openIntroThreadFormAction}>
              <input type="hidden" name="meetingId" value={item.id} />
              <button
                type="submit"
                className="rounded-lg bg-croxane-coral px-3 py-1.5 text-xs font-semibold text-croxane-on-coral"
              >
                Message
              </button>
            </form>
            <FollowButton
              username={item.otherUsername}
              isFollowing={item.isFollowing}
            />
          </div>
        ) : null}
      </div>
    </li>
  );
}
