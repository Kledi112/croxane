import Link from "next/link";
import { Lock, MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireActor } from "@/lib/session";
import { getIntroThreadsForProfile } from "@/lib/intro";
import { getDmThreadsForProfile } from "@/lib/dm";

export default async function MessagesPage() {
  const actor = await requireActor();
  const [introThreads, dmThreads] = await Promise.all([
    getIntroThreadsForProfile(actor.profile.id),
    getDmThreadsForProfile(actor.profile.id),
  ]);

  const threads = [
    ...introThreads.map((t) => ({
      id: `intro-${t.id}`,
      href: `/messages/${t.id}`,
      kind: "intro" as const,
      updatedAt: t.updatedAt,
      otherUsername: t.otherUsername,
      otherDisplayName: t.otherDisplayName,
      lastBody: t.lastBody,
    })),
    ...dmThreads.map((t) => ({
      id: `dm-${t.id}`,
      href: `/messages/dm/${t.id}`,
      kind: "dm" as const,
      updatedAt: t.updatedAt,
      otherUsername: t.otherUsername,
      otherDisplayName: t.otherDisplayName,
      lastBody: t.lastBody,
    })),
  ].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  return (
    <>
      <PageHeader
        title="Messages"
        subtitle="Encrypted DMs and intros after mutual Croxane interest"
      />
      {threads.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="Message someone from their profile for an end-to-end encrypted chat, or wait until a Croxane meeting is networking-ready."
        />
      ) : (
        <ul>
          {threads.map((t) => (
            <li key={t.id}>
              <Link
                href={t.href}
                className="flex items-start gap-3 border-b border-croxane-border px-5 py-4 transition-colors hover:bg-croxane-charcoal/40"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-croxane-ink text-croxane-muted">
                  {t.kind === "dm" ? (
                    <Lock className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-croxane-white">
                    {t.otherDisplayName}
                  </p>
                  <p className="text-xs text-croxane-muted">
                    @{t.otherUsername}
                    {t.kind === "dm" ? " · encrypted" : " · intro"}
                  </p>
                  {t.lastBody ? (
                    <p className="mt-1.5 line-clamp-2 text-sm text-croxane-muted">
                      {t.lastBody}
                    </p>
                  ) : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
