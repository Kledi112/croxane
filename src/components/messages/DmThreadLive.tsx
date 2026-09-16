"use client";

import { Lock } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useActionState } from "react";
import {
  sendDmMessageAction,
  type DmActionResult,
} from "@/lib/actions/dm";
import { DM_E2EE_NOTICE } from "@/lib/e2ee/constants";
import {
  decryptDm,
  encryptDm,
  ensureLocalIdentity,
  parseEnvelope,
} from "@/lib/e2ee/client";

export type DmMessageView = {
  id: string;
  body: string;
  kind: string;
  senderProfileId: string | null;
  createdAt: string;
  senderUsername: string | null;
  senderDisplayName: string | null;
};

type DmThreadLiveProps = {
  threadId: string;
  viewerProfileId: string;
  otherPublicKeyJwk: string | null;
  initialMessages: DmMessageView[];
};

type DisplayMessage = DmMessageView & {
  plaintext?: string;
  decryptError?: boolean;
};

const POLL_MS = 3_000;

function withE2eeNotice(messages: DmMessageView[]): DmMessageView[] {
  const hasNotice = messages.some(
    (m) => m.kind === "system" && m.body === DM_E2EE_NOTICE,
  );
  if (hasNotice) return messages;
  return [
    {
      id: "e2ee-notice",
      body: DM_E2EE_NOTICE,
      kind: "system",
      senderProfileId: null,
      createdAt: messages[0]?.createdAt ?? new Date().toISOString(),
      senderUsername: null,
      senderDisplayName: null,
    },
    ...messages,
  ];
}

export function DmThreadLive({
  threadId,
  viewerProfileId,
  otherPublicKeyJwk,
  initialMessages,
}: DmThreadLiveProps) {
  const [messages, setMessages] = useState<DisplayMessage[]>(
    withE2eeNotice(initialMessages).map((m) =>
      m.kind === "system" ? { ...m, plaintext: m.body } : m,
    ),
  );
  const [peerKey, setPeerKey] = useState(otherPublicKeyJwk);
  const formRef = useRef<HTMLFormElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [state, formAction, pending] = useActionState<
    DmActionResult | null,
    FormData
  >(sendDmMessageAction, null);
  const [localError, setLocalError] = useState<string | null>(null);

  const decryptAll = useCallback(async (rows: DmMessageView[]) => {
    const identity = await ensureLocalIdentity(viewerProfileId);
    const next: DisplayMessage[] = [];
    for (const row of withE2eeNotice(rows)) {
      if (row.kind !== "human") {
        next.push({ ...row, plaintext: row.body });
        continue;
      }
      const envelope = parseEnvelope(row.body);
      if (!envelope) {
        next.push({ ...row, decryptError: true });
        continue;
      }
      try {
        const plaintext = await decryptDm({
          envelope,
          viewerProfileId,
          senderProfileId: row.senderProfileId,
          viewerPrivateKey: identity.privateKey,
        });
        next.push({ ...row, plaintext });
      } catch {
        next.push({ ...row, decryptError: true });
      }
    }
    setMessages(next);
  }, [viewerProfileId]);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/messages/dm/${threadId}`, {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        messages: DmMessageView[];
        otherPublicKeyJwk: string | null;
      };
      if (json.otherPublicKeyJwk) setPeerKey(json.otherPublicKeyJwk);
      await decryptAll(json.messages);
    } catch {
      /* ignore transient poll errors */
    }
  }, [threadId, decryptAll]);

  useEffect(() => {
    void decryptAll(initialMessages);
  }, [initialMessages, decryptAll]);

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
      setLocalError(null);
      void load();
    }
    if (state && !state.ok) {
      setMessages((prev) => prev.filter((m) => !m.id.startsWith("local-")));
    }
  }, [state, load]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function onSubmit(formData: FormData) {
    const plaintext = String(formData.get("plaintext") || "").trim();
    if (!plaintext) return;
    if (!peerKey) {
      setLocalError(
        "They need to open Croxane once so encrypted messaging can start.",
      );
      return;
    }

    let peerPublicJwk: JsonWebKey;
    try {
      peerPublicJwk = JSON.parse(peerKey) as JsonWebKey;
    } catch {
      setLocalError("Their encryption key is invalid.");
      return;
    }

    setLocalError(null);
    setMessages((prev) => [
      ...prev,
      {
        id: `local-${Date.now()}`,
        body: "",
        plaintext,
        kind: "human",
        senderProfileId: viewerProfileId,
        createdAt: new Date().toISOString(),
        senderUsername: null,
        senderDisplayName: "You",
      },
    ]);

    try {
      const identity = await ensureLocalIdentity(viewerProfileId);
      const envelope = await encryptDm({
        plaintext,
        senderPrivateKey: identity.privateKey,
        senderPublicJwk: identity.publicJwk,
        peerPublicJwk,
      });
      const payload = new FormData();
      payload.set("threadId", threadId);
      payload.set("envelope", JSON.stringify(envelope));
      formAction(payload);
    } catch {
      setLocalError("Could not encrypt this message.");
      setMessages((prev) => prev.filter((m) => !m.id.startsWith("local-")));
    }
  }

  const sendBlocked = !peerKey;

  return (
    <>
      <ul className="min-h-[40vh] px-5 py-4">
        {messages.map((m) => {
          const isSystem = m.kind === "system";
          const isMine = m.senderProfileId === viewerProfileId;
          const body = m.decryptError
            ? "Unable to decrypt this message on this device."
            : m.kind === "human" && m.plaintext === undefined
              ? "Decrypting…"
              : (m.plaintext ?? "");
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
              {isSystem ? (
                <p className="mb-1 inline-flex items-center gap-1 text-[10px] tracking-wide text-croxane-coral uppercase">
                  <Lock className="h-3 w-3" strokeWidth={2} aria-hidden />
                  End-to-end encrypted
                </p>
              ) : (
                <p className="mb-1 text-[10px] tracking-wide text-croxane-muted uppercase">
                  {isMine ? "You" : m.senderDisplayName || "Them"}
                </p>
              )}
              <p className="whitespace-pre-wrap">{body}</p>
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
        <label className="sr-only" htmlFor="dm-body">
          Message
        </label>
        <textarea
          id="dm-body"
          name="plaintext"
          rows={3}
          required
          maxLength={2000}
          disabled={pending || sendBlocked}
          placeholder={
            sendBlocked
              ? "Waiting for them to enable encrypted messaging…"
              : "Write an encrypted message…"
          }
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          className="w-full resize-none rounded-xl border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white placeholder:text-croxane-muted disabled:opacity-60"
        />
        {sendBlocked ? (
          <p className="mt-2 text-sm text-croxane-muted">
            They need to open Croxane once to receive end-to-end encrypted
            messages.
          </p>
        ) : null}
        {localError || (state && !state.ok) ? (
          <p className="mt-2 text-sm text-croxane-coral" role="alert">
            {localError ?? (state && !state.ok ? state.error : null)}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending || sendBlocked}
          className="mt-2 rounded-lg bg-croxane-coral px-4 py-2 text-sm font-semibold text-croxane-on-coral disabled:opacity-50"
        >
          {pending ? "Sending…" : "Send"}
        </button>
      </form>
    </>
  );
}
