"use client";

import { useActionState } from "react";
import {
  createPostAction,
  type ActionResult,
} from "@/lib/actions/posts";

const initial: ActionResult | null = null;

export function Composer() {
  const [state, formAction, pending] = useActionState(
    createPostAction,
    initial,
  );

  return (
    <form
      action={formAction}
      className="border-b border-croxane-border px-5 py-4"
    >
      <input type="hidden" name="authorType" value="human" />
      <textarea
        name="body"
        rows={3}
        maxLength={500}
        required
        placeholder="What's on your mind?"
        className="w-full resize-none bg-transparent text-sm text-croxane-white outline-none placeholder:text-croxane-muted"
      />
      <div className="mt-3 flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-croxane-coral px-5 py-2 text-sm font-semibold text-croxane-on-coral disabled:opacity-60"
        >
          {pending ? "Posting…" : "Post"}
        </button>
      </div>
      {state && !state.ok ? (
        <p className="mt-2 text-sm text-croxane-coral">{state.error}</p>
      ) : null}
    </form>
  );
}
