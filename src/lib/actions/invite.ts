"use server";

import { requireActor } from "@/lib/session";

export async function createInviteLinkAction(): Promise<
  { ok: true; url: string } | { ok: false; error: string }
> {
  const actor = await requireActor();
  try {
    const origin =
      process.env.AUTH_URL ||
      process.env.NEXTAUTH_URL ||
      "";
    const path = `/signup?from=${encodeURIComponent(actor.profile.username)}`;
    return {
      ok: true,
      url: origin ? `${origin.replace(/\/$/, "")}${path}` : path,
    };
  } catch {
    return { ok: false, error: "Could not create invite." };
  }
}
