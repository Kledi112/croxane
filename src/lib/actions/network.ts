"use server";

import { and, eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { networkConnections, networkSaves } from "@db/schema";
import { requireActor } from "@/lib/session";

async function revalidateNetwork() {
  revalidatePath("/network");
}

export async function requestConnectionAction(targetProfileId: string) {
  const actor = await requireActor();
  if (actor.profile.id === targetProfileId) {
    return { ok: false as const, error: "Cannot connect to yourself." };
  }

  const existing = await db
    .select()
    .from(networkConnections)
    .where(
      or(
        and(
          eq(networkConnections.requesterProfileId, actor.profile.id),
          eq(networkConnections.recipientProfileId, targetProfileId),
        ),
        and(
          eq(networkConnections.requesterProfileId, targetProfileId),
          eq(networkConnections.recipientProfileId, actor.profile.id),
        ),
      ),
    )
    .limit(1);

  if (existing[0]) {
    if (existing[0].status === "accepted") {
      return { ok: true as const, status: "accepted" as const };
    }
    if (
      existing[0].status === "pending" &&
      existing[0].recipientProfileId === actor.profile.id
    ) {
      await db
        .update(networkConnections)
        .set({ status: "accepted", resolvedAt: new Date() })
        .where(eq(networkConnections.id, existing[0].id));
      await revalidateNetwork();
      return { ok: true as const, status: "accepted" as const };
    }
    return { ok: true as const, status: "pending" as const };
  }

  await db.insert(networkConnections).values({
    requesterProfileId: actor.profile.id,
    recipientProfileId: targetProfileId,
    status: "pending",
  });
  await revalidateNetwork();
  return { ok: true as const, status: "pending" as const };
}

export async function acceptConnectionAction(connectionId: string) {
  const actor = await requireActor();
  const [row] = await db
    .update(networkConnections)
    .set({ status: "accepted", resolvedAt: new Date() })
    .where(
      and(
        eq(networkConnections.id, connectionId),
        eq(networkConnections.recipientProfileId, actor.profile.id),
        eq(networkConnections.status, "pending"),
      ),
    )
    .returning();
  if (!row) return { ok: false as const, error: "Request not found." };
  await revalidateNetwork();
  return { ok: true as const };
}

export async function ignoreConnectionAction(connectionId: string) {
  const actor = await requireActor();
  await db
    .delete(networkConnections)
    .where(
      and(
        eq(networkConnections.id, connectionId),
        eq(networkConnections.recipientProfileId, actor.profile.id),
        eq(networkConnections.status, "pending"),
      ),
    );
  await revalidateNetwork();
  return { ok: true as const };
}

export async function savePersonAction(targetProfileId: string) {
  const actor = await requireActor();
  if (actor.profile.id === targetProfileId) {
    return { ok: false as const, error: "Cannot save yourself." };
  }
  await db
    .insert(networkSaves)
    .values({
      profileId: actor.profile.id,
      targetProfileId,
    })
    .onConflictDoNothing();
  await revalidateNetwork();
  return { ok: true as const };
}

export async function unsavePersonAction(targetProfileId: string) {
  const actor = await requireActor();
  await db
    .delete(networkSaves)
    .where(
      and(
        eq(networkSaves.profileId, actor.profile.id),
        eq(networkSaves.targetProfileId, targetProfileId),
      ),
    );
  await revalidateNetwork();
  return { ok: true as const };
}

export async function saveProjectAction(targetProjectId: string) {
  const actor = await requireActor();
  await db
    .insert(networkSaves)
    .values({
      profileId: actor.profile.id,
      targetProjectId,
    })
    .onConflictDoNothing();
  await revalidateNetwork();
  return { ok: true as const };
}

export async function unsaveProjectAction(targetProjectId: string) {
  const actor = await requireActor();
  await db
    .delete(networkSaves)
    .where(
      and(
        eq(networkSaves.profileId, actor.profile.id),
        eq(networkSaves.targetProjectId, targetProjectId),
      ),
    );
  await revalidateNetwork();
  return { ok: true as const };
}
