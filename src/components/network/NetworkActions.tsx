"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  acceptConnectionAction,
  ignoreConnectionAction,
  requestConnectionAction,
  savePersonAction,
  unsavePersonAction,
} from "@/lib/actions/network";

type NetworkActionsProps =
  | { mode: "incoming"; connectionId: string }
  | {
      mode: "profile";
      targetProfileId: string;
      connectionState: "none" | "pending_out" | "pending_in" | "connected";
      saved: boolean;
      connectionId?: string;
    };

export function NetworkActions(props: NetworkActionsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (props.mode === "incoming") {
    return (
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={pending}
          className="rounded-lg bg-croxane-coral px-3 py-1.5 text-sm font-semibold text-croxane-on-coral disabled:opacity-50"
          onClick={() =>
            startTransition(async () => {
              await acceptConnectionAction(props.connectionId);
              router.refresh();
            })
          }
        >
          Accept
        </button>
        <button
          type="button"
          disabled={pending}
          className="rounded-lg border border-croxane-border px-3 py-1.5 text-sm text-croxane-white disabled:opacity-50"
          onClick={() =>
            startTransition(async () => {
              await ignoreConnectionAction(props.connectionId);
              router.refresh();
            })
          }
        >
          Ignore
        </button>
      </div>
    );
  }

  const { targetProfileId, connectionState, saved, connectionId } = props;

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {connectionState === "connected" ? (
        <span className="rounded-lg border border-croxane-border px-3 py-1.5 text-sm text-croxane-muted">
          Connected
        </span>
      ) : connectionState === "pending_out" ? (
        <span className="rounded-lg border border-croxane-border px-3 py-1.5 text-sm text-croxane-muted">
          Request sent
        </span>
      ) : connectionState === "pending_in" && connectionId ? (
        <NetworkActions mode="incoming" connectionId={connectionId} />
      ) : (
        <button
          type="button"
          disabled={pending}
          className="rounded-lg bg-croxane-coral px-3 py-1.5 text-sm font-semibold text-croxane-on-coral disabled:opacity-50"
          onClick={() =>
            startTransition(async () => {
              await requestConnectionAction(targetProfileId);
              router.refresh();
            })
          }
        >
          Connect
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        className="rounded-lg border border-croxane-border px-3 py-1.5 text-sm text-croxane-white disabled:opacity-50"
        onClick={() =>
          startTransition(async () => {
            if (saved) await unsavePersonAction(targetProfileId);
            else await savePersonAction(targetProfileId);
            router.refresh();
          })
        }
      >
        {saved ? "Saved" : "Save"}
      </button>
    </div>
  );
}
