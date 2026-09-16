"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { followAction, unfollowAction } from "@/lib/actions/connections";

type FollowButtonProps = {
  username: string;
  isFollowing: boolean;
  compact?: boolean;
};

export function FollowButton({
  username,
  isFollowing,
  compact = false,
}: FollowButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          if (isFollowing) {
            await unfollowAction(username);
          } else {
            await followAction(username);
          }
          router.refresh();
        })
      }
      className={`rounded-full font-semibold disabled:opacity-60 ${
        compact ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-sm"
      } ${
        isFollowing
          ? "border border-croxane-border text-croxane-white hover:border-croxane-coral hover:text-croxane-coral"
          : "bg-croxane-coral text-croxane-on-coral"
      }`}
    >
      {pending ? "…" : isFollowing ? "Following" : "Follow"}
    </button>
  );
}
