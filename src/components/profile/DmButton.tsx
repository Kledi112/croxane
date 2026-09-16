"use client";

import { Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { openDmThreadAction, publishE2eePublicKeyAction } from "@/lib/actions/dm";
import { ensureLocalIdentity } from "@/lib/e2ee/client";

type DmButtonProps = {
  username: string;
  viewerProfileId: string;
};

export function DmButton({ username, viewerProfileId }: DmButtonProps) {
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
            try {
              const identity = await ensureLocalIdentity(viewerProfileId);
              await publishE2eePublicKeyAction(identity.publicJwk);
              const result = await openDmThreadAction(username);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              router.push(`/messages/dm/${result.threadId}`);
            } catch {
              setError("Could not open encrypted chat.");
            }
          })
        }
        className="inline-flex items-center gap-1.5 rounded-full border border-croxane-border px-4 py-1.5 text-sm font-semibold text-croxane-white transition-colors hover:bg-croxane-charcoal disabled:opacity-60"
      >
        <Mail className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        {pending ? "…" : "Message"}
      </button>
      {error ? (
        <p className="max-w-[12rem] text-right text-[11px] text-croxane-coral">
          {error}
        </p>
      ) : null}
    </div>
  );
}
