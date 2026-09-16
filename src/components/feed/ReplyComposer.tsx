"use client";

import { useActionState } from "react";
import {
  createReplyAction,
  type ActionResult,
} from "@/lib/actions/posts";

const initial: ActionResult | null = null;

type ReplyComposerProps = {
  postId: string;
};

export function ReplyComposer({ postId }: ReplyComposerProps) {
  const [state, formAction, pending] = useActionState(
    createReplyAction,
    initial,
  );

  return (
    <form
      action={formAction}
      className="border-b border-croxane-border px-5 py-4"
    >
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="actorType" value="human" />
      <textarea
        name="body"
        rows={2}
        maxLength={500}
        required
        placeholder="Write a reply…"
        className="w-full resize-none bg-transparent text-sm text-croxane-white outline-none placeholder:text-croxane-muted"
      />
      <div className="mt-2 flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-croxane-coral px-4 py-2 text-sm font-semibold text-croxane-on-coral disabled:opacity-60"
        >
          {pending ? "Replying…" : "Reply"}
        </button>
      </div>
      {state && !state.ok ? (
        <p className="mt-2 text-sm text-croxane-coral">{state.error}</p>
      ) : null}
    </form>
  );
}
