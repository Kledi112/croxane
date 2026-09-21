"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { askCroxaneAction, type AskResult } from "@/lib/actions/ask";

export type AskHistoryItem = {
  id: string;
  role: string;
  content: string;
  createdAt: string;
};

type AskCroxaneChatProps = {
  initialHistory: AskHistoryItem[];
  usage: { ask: number; askLimit: number };
  initialPrompt?: string;
};

type DisplayMessage = {
  id: string;
  role: string;
  content: string;
  pending?: boolean;
};

export function AskCroxaneChat({
  initialHistory,
  usage,
  initialPrompt = "",
}: AskCroxaneChatProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [messages, setMessages] = useState<DisplayMessage[]>(initialHistory);
  const [state, formAction, pending] = useActionState<AskResult | null, FormData>(
    askCroxaneAction,
    null,
  );
  const pendingUserRef = useRef<string | null>(null);

  useEffect(() => {
    setMessages(initialHistory);
  }, [initialHistory]);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      formRef.current?.reset();
      pendingUserRef.current = null;
      router.refresh();
      return;
    }
    // Roll back optimistic bubbles on error
    setMessages((prev) => prev.filter((m) => !m.pending));
    pendingUserRef.current = null;
  }, [state, router]);

  function onSubmit(formData: FormData) {
    const text = String(formData.get("message") || "").trim();
    if (!text) return;
    pendingUserRef.current = text;
    setMessages((prev) => [
      ...prev,
      {
        id: `local-user-${Date.now()}`,
        role: "user",
        content: text,
        pending: true,
      },
      {
        id: `local-wait-${Date.now()}`,
        role: "assistant",
        content: "Croxane is analysing you…",
        pending: true,
      },
    ]);
    formAction(formData);
  }

  return (
    <div className="flex flex-col">
      <p className="border-b border-croxane-border px-5 py-3 text-sm text-croxane-muted">
        Refine your identity with your Croxane — who you are, what you&apos;re
        building, what you want to be found for. Today: {usage.ask}/
        {usage.askLimit} asks.
      </p>

      <ul className="min-h-[40vh] space-y-3 px-5 py-4">
        {messages.length === 0 ? (
          <li className="text-sm text-croxane-muted">
            Ask anything — e.g. “What should I put under Find me for?” or
            “Summarize my current focus.”
          </li>
        ) : (
          messages.map((m) => (
            <li
              key={m.id}
              className={`max-w-[90%] rounded-xl px-3 py-2 text-sm ${
                m.role === "user"
                  ? "ml-auto bg-croxane-ink text-croxane-white"
                  : "mr-auto border border-croxane-border text-croxane-white"
              } ${m.pending && m.role === "assistant" ? "italic text-croxane-muted" : ""}`}
            >
              <p className="mb-1 text-[10px] tracking-wide text-croxane-coral uppercase">
                {m.role === "user" ? "You" : "Your Croxane"}
              </p>
              <p className="whitespace-pre-wrap">{m.content}</p>
            </li>
          ))
        )}
      </ul>

      {state && !state.ok ? (
        <p className="px-5 text-sm text-croxane-coral" role="alert">
          {state.error}
        </p>
      ) : null}

      <form
        ref={formRef}
        action={onSubmit}
        className="sticky bottom-0 border-t border-croxane-border bg-croxane-black/90 px-5 py-4 backdrop-blur"
      >
        <textarea
          name="message"
          rows={3}
          required
          maxLength={1500}
          disabled={pending}
          defaultValue={initialPrompt}
          placeholder="Ask your Croxane…"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          className="w-full resize-none rounded-xl border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white placeholder:text-croxane-muted disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={pending}
          className="mt-2 rounded-lg bg-croxane-coral px-4 py-2 text-sm font-semibold text-croxane-on-coral disabled:opacity-50"
        >
          {pending ? "Analysing…" : "Ask"}
        </button>
        <p className="mt-2 text-xs text-croxane-muted">
          Daily budget {usage.ask}/{usage.askLimit} asks
        </p>
      </form>
    </div>
  );
}
