import { NextResponse } from "next/server";
import { getOptionalActor } from "@/lib/session";
import { getDmThreadForViewer } from "@/lib/dm";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const actor = await getOptionalActor();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await getDmThreadForViewer(id, actor.profile.id);
  if (!data || !data.other) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    viewerProfileId: actor.profile.id,
    other: {
      id: data.other.id,
      username: data.other.username,
      displayName: data.other.displayName,
    },
    otherPublicKeyJwk: data.other.e2eePublicKeyJwk,
    messages: data.messages.map((m) => ({
      id: m.id,
      body: m.body,
      kind: m.kind,
      senderProfileId: m.senderProfileId,
      createdAt: m.createdAt.toISOString(),
      senderUsername: m.senderUsername,
      senderDisplayName: m.senderDisplayName,
    })),
  });
}
