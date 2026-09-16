"use client";

import { useTransition } from "react";
import { deleteAccountAction } from "@/lib/actions/auth";

export function DeleteAccountButton() {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        const confirmed = window.confirm(
          "Delete your account permanently? This removes your profile, Croxane, posts, and related data. This cannot be undone.",
        );
        if (!confirmed) return;
        startTransition(() => {
          void deleteAccountAction();
        });
      }}
      className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs text-red-400 transition-colors hover:border-red-400 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-60"
    >
      {pending ? "Deleting…" : "Delete account"}
    </button>
  );
}
