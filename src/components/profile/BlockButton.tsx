"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  blockProfileAction,
  unblockProfileAction,
} from "@/lib/actions/blocks";

type BlockButtonProps = {
  username: string;
  isBlocked: boolean;
};

export function BlockButton({ username, isBlocked }: BlockButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = isBlocked
              ? await unblockProfileAction(username)
              : await blockProfileAction(username);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.refresh();
          })
        }
        className="rounded-full px-3 py-1.5 text-xs text-croxane-muted hover:text-croxane-white disabled:opacity-50"
      >
        {pending ? "…" : isBlocked ? "Unblock" : "Block"}
      </button>
      {error ? (
        <p className="max-w-[10rem] text-right text-[11px] text-croxane-coral">
          {error}
        </p>
      ) : null}
    </div>
  );
}
