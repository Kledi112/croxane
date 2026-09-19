"use server";

import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/session";
import { issueInviteCode } from "@/lib/invite";

export async function createInviteLinkAction(): Promise<
  { ok: true; url: string; code: string } | { ok: false; error: string }
> {
  const actor = await requireActor();
  try {
    const row = await issueInviteCode(actor.profile.id, 1);
    const origin =
      process.env.AUTH_URL ||
      process.env.NEXTAUTH_URL ||
      "";
    const path = `/signup?from=${encodeURIComponent(actor.profile.username)}&code=${encodeURIComponent(row.code)}`;
    return {
      ok: true,
      code: row.code,
      url: origin ? `${origin.replace(/\/$/, "")}${path}` : path,
    };
  } catch {
    return { ok: false, error: "Could not create invite." };
  } finally {
    revalidatePath("/home");
  }
}
