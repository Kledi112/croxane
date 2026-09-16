"use client";

import { useActionState } from "react";
import {
  updateBioAction,
  type ActionResult,
} from "@/lib/actions/notifications";

const initial: ActionResult | null = null;

type BioEditorProps = {
  initialBio: string;
};

export function BioEditor({ initialBio }: BioEditorProps) {
  const [state, formAction, pending] = useActionState(
    updateBioAction,
    initial,
  );

  return (
    <form action={formAction} className="mt-3 space-y-2">
      <textarea
        name="bio"
        defaultValue={initialBio}
        maxLength={280}
        rows={3}
        placeholder="Add a bio"
        className="w-full rounded-xl border border-croxane-border bg-transparent px-3 py-2 text-sm text-croxane-white outline-none placeholder:text-croxane-muted focus:border-croxane-coral"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full border border-croxane-border px-4 py-1.5 text-xs font-semibold text-croxane-white hover:bg-croxane-charcoal disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save bio"}
      </button>
      {state && !state.ok ? (
        <p className="text-sm text-croxane-coral">{state.error}</p>
      ) : null}
      {state?.ok ? (
        <p className="text-sm text-croxane-muted">Bio saved.</p>
      ) : null}
    </form>
  );
}
