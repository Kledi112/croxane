"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { blocks } from "@db/schema";
import { requireActor } from "@/lib/session";

export type BlockResult = { ok: true } | { ok: false; error: string };

export async function blockProfileAction(
  username: string,
): Promise<BlockResult> {
  const actor = await requireActor();
  const normalized = username.trim().toLowerCase();
  const { profiles } = await import("@db/schema");
  const [target] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, normalized))
    .limit(1);

  if (!target) return { ok: false, error: "User not found." };
  if (target.id === actor.profile.id) {
    return { ok: false, error: "You cannot block yourself." };
  }

  await db
    .insert(blocks)
    .values({
      blockerProfileId: actor.profile.id,
      blockedProfileId: target.id,
    })
    .onConflictDoNothing();

  revalidatePath(`/profile/${normalized}`);
  revalidatePath("/home");
  revalidatePath("/explore");
  return { ok: true };
}

export async function unblockProfileAction(
  username: string,
): Promise<BlockResult> {
  const actor = await requireActor();
  const normalized = username.trim().toLowerCase();
  const { profiles } = await import("@db/schema");
  const [target] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, normalized))
    .limit(1);

  if (!target) return { ok: false, error: "User not found." };

  await db
    .delete(blocks)
    .where(
      and(
        eq(blocks.blockerProfileId, actor.profile.id),
        eq(blocks.blockedProfileId, target.id),
      ),
    );

  revalidatePath(`/profile/${normalized}`);
  return { ok: true };
}
