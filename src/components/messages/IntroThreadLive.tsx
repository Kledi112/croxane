"use client";

import { useCallback, useEffect, useRef, useState, useActionState } from "react";
import {
  sendIntroMessageAction,
  type IntroActionResult,
} from "@/lib/actions/intro";

export type IntroMessageView = {
  id: string;
  body: string;
  kind: string;
  senderProfileId: string | null;
  createdAt: string;
  senderUsername: string | null;
  senderDisplayName: string | null;
};

type IntroThreadLiveProps = {
  threadId: string;
  viewerProfileId: string;
  initialMessages: IntroMessageView[];
};

const POLL_MS = 3_000;

export function IntroThreadLive({
  threadId,
  viewerProfileId,
  initialMessages,
}: IntroThreadLiveProps) {
  const [messages, setMessages] = useState(initialMessages);
  const formRef = useRef<HTMLFormElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [state, formAction, pending] = useActionState<
    IntroActionResult | null,
    FormData
  >(sendIntroMessageAction, null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/messages/${threadId}`, {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const json = (await res.json()) as { messages: IntroMessageView[] };
      setMessages(json.messages);
    } catch {
      /* ignore transient poll errors */
    }
  }, [threadId]);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      void load();
    }
  }, [state, load]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function onSubmit(formData: FormData) {
    const body = String(formData.get("body") || "").trim();
    if (!body) return;
    // Optimistic own message
    setMessages((prev) => [
      ...prev,
      {
        id: `local-${Date.now()}`,
        body,
        kind: "human",
        senderProfileId: viewerProfileId,
        createdAt: new Date().toISOString(),
        senderUsername: null,
        senderDisplayName: "You",
      },
    ]);
    formAction(formData);
  }

  return (
    <>
      <ul className="min-h-[40vh] px-5 py-4">
        {messages.map((m) => {
          const isSystem = m.kind === "system";
          const isMine = m.senderProfileId === viewerProfileId;
          return (
            <li
              key={m.id}
              className={`mb-3 max-w-[90%] rounded-xl px-3 py-2 text-sm ${
                isSystem
                  ? "mx-auto max-w-full border border-croxane-border text-croxane-muted"
                  : isMine
                    ? "ml-auto bg-croxane-coral/20 text-croxane-white"
                    : "mr-auto bg-croxane-charcoal text-croxane-white"
              }`}
            >
              {!isSystem ? (
                <p className="mb-1 text-[10px] tracking-wide text-croxane-muted uppercase">
                  {isMine ? "You" : m.senderDisplayName || "Them"}
                </p>
              ) : (
                <p className="mb-1 text-[10px] tracking-wide text-croxane-coral uppercase">
                  Croxane intro
                </p>
              )}
              <p className="whitespace-pre-wrap">{m.body}</p>
            </li>
          );
        })}
        <div ref={bottomRef} />
      </ul>

      <form
        ref={formRef}
        action={onSubmit}
        className="sticky bottom-0 border-t border-croxane-border bg-croxane-black/90 px-5 py-4 backdrop-blur"
      >
        <input type="hidden" name="threadId" value={threadId} />
        <label className="sr-only" htmlFor="intro-body">
          Message
        </label>
        <textarea
          id="intro-body"
          name="body"
          rows={3}
          required
          maxLength={2000}
          disabled={pending}
          placeholder="Write a human message…"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          className="w-full resize-none rounded-xl border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white placeholder:text-croxane-muted disabled:opacity-60"
        />
        {state && !state.ok ? (
          <p className="mt-2 text-sm text-croxane-coral" role="alert">
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="mt-2 rounded-lg bg-croxane-coral px-4 py-2 text-sm font-semibold text-croxane-on-coral disabled:opacity-50"
        >
          {pending ? "Sending…" : "Send"}
        </button>
      </form>
    </>
  );
}
