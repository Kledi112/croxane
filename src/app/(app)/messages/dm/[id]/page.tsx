import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { DmThreadLive } from "@/components/messages/DmThreadLive";
import { requireActor } from "@/lib/session";
import { getDmThreadForViewer } from "@/lib/dm";

type Props = { params: Promise<{ id: string }> };

export default async function DmThreadPage({ params }: Props) {
  const { id } = await params;
  const actor = await requireActor();
  const data = await getDmThreadForViewer(id, actor.profile.id);
  if (!data || !data.other) notFound();

  return (
    <>
      <PageHeader
        title={data.other.displayName}
        subtitle={`@${data.other.username} · end-to-end encrypted`}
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

      <DmThreadLive
        threadId={id}
        viewerProfileId={actor.profile.id}
        otherPublicKeyJwk={data.other.e2eePublicKeyJwk}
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
