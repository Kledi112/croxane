import { NextResponse } from "next/server";
import { requireActor } from "@/lib/session";
import { getIntroThreadForViewer } from "@/lib/intro";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  try {
    const actor = await requireActor();
    const data = await getIntroThreadForViewer(id, actor.profile.id);
    if (!data || !data.other) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({
      viewerProfileId: actor.profile.id,
      other: data.other,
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
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
