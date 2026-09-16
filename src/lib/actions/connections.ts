"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireActor } from "@/lib/session";
import { connections, notifications, profiles } from "@db/schema";

export type ActionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function followAction(username: string): Promise<ActionResult> {
  const actor = await requireActor();
  const normalized = username.toLowerCase();

  const [target] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, normalized))
    .limit(1);

  if (!target) {
    return { ok: false, error: "User not found" };
  }

  if (target.id === actor.profile.id) {
    return { ok: false, error: "You cannot follow yourself" };
  }

  const [existing] = await db
    .select()
    .from(connections)
    .where(
      and(
        eq(connections.fromProfileId, actor.profile.id),
        eq(connections.toProfileId, target.id),
      ),
    )
    .limit(1);

  if (existing) {
    return { ok: true };
  }

  await db.insert(connections).values({
    fromProfileId: actor.profile.id,
    toProfileId: target.id,
    state: "following",
  });

  await db.insert(notifications).values({
    recipientProfileId: target.id,
    actorProfileId: actor.profile.id,
    actorType: "human",
    type: "follow",
  });

  revalidatePath(`/profile/${normalized}`);
  revalidatePath("/network");
  revalidatePath("/home");
  revalidatePath("/activity");
  return { ok: true };
}

export async function unfollowAction(username: string): Promise<ActionResult> {
  const actor = await requireActor();
  const normalized = username.toLowerCase();

  const [target] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, normalized))
    .limit(1);

  if (!target) {
    return { ok: false, error: "User not found" };
  }

  await db
    .delete(connections)
    .where(
      and(
        eq(connections.fromProfileId, actor.profile.id),
        eq(connections.toProfileId, target.id),
      ),
    );

  revalidatePath(`/profile/${normalized}`);
  revalidatePath("/network");
  revalidatePath("/home");
  return { ok: true };
}
