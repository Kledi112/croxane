import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { IntroThreadLive } from "@/components/messages/IntroThreadLive";
import { requireActor } from "@/lib/session";
import { getIntroThreadForViewer } from "@/lib/intro";

type Props = { params: Promise<{ id: string }> };

export default async function MessageThreadPage({ params }: Props) {
  const { id } = await params;
  const actor = await requireActor();
  const data = await getIntroThreadForViewer(id, actor.profile.id);
  if (!data || !data.other) notFound();

  return (
    <>
      <PageHeader
        title={data.other.displayName}
        subtitle={`@${data.other.username} · intro thread`}
      />
      <div className="border-b border-croxane-border px-5 py-2">
        <Link
          href="/messages"
          className="text-xs text-croxane-coral hover:underline"
        >
          All messages
        </Link>
        {" · "}
        <Link
          href={`/profile/${data.other.username}`}
          className="text-xs text-croxane-muted hover:text-croxane-white"
        >
          View profile
        </Link>
      </div>

      <IntroThreadLive
        threadId={id}
        viewerProfileId={actor.profile.id}
        initialMessages={data.messages.map((m) => ({
          id: m.id,
          body: m.body,
          kind: m.kind,
          senderProfileId: m.senderProfileId,
          createdAt: m.createdAt.toISOString(),
          senderUsername: m.senderUsername,
          senderDisplayName: m.senderDisplayName,
        }))}
      />
    </>
  );
}
