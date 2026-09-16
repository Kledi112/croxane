"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireActor } from "@/lib/session";
import {
  activityEvents,
  dmMessages,
  dmThreads,
  notifications,
  profiles,
} from "@db/schema";
import { orderedProfilePair } from "@/lib/intro";
import { getDmThreadIdForProfilePair } from "@/lib/dm";
import { DM_E2EE_NOTICE } from "@/lib/e2ee/constants";

export type DmActionResult =
  | { ok: true; threadId: string }
  | { ok: false; error: string };

const jwkSchema = z
  .object({
    kty: z.literal("EC"),
    crv: z.literal("P-256"),
    x: z.string().min(1).max(128),
    y: z.string().min(1).max(128),
  })
  .loose()
  .superRefine((value, ctx) => {
    if ("d" in value) {
      ctx.addIssue({
        code: "custom",
        message: "Private key material is not allowed.",
      });
    }
  });

export async function publishE2eePublicKeyAction(
  publicKeyJwk: JsonWebKey,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireActor();
  const parsed = jwkSchema.safeParse(publicKeyJwk);
  if (!parsed.success) {
    return { ok: false, error: "Invalid public key." };
  }

  await db
    .update(profiles)
    .set({
      e2eePublicKeyJwk: JSON.stringify({
        kty: parsed.data.kty,
        crv: parsed.data.crv,
        x: parsed.data.x,
        y: parsed.data.y,
      }),
    })
    .where(eq(profiles.id, actor.profile.id));

  return { ok: true };
}

export async function openDmThreadAction(
  username: string,
): Promise<DmActionResult> {
  const actor = await requireActor();
  const normalized = username.toLowerCase();

  const [target] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, normalized))
    .limit(1);

  if (!target) {
    return { ok: false, error: "User not found." };
  }
  if (target.id === actor.profile.id) {
    return { ok: false, error: "You cannot message yourself." };
  }

  const [profileAId, profileBId] = orderedProfilePair(
    actor.profile.id,
    target.id,
  );

  const existingId = await getDmThreadIdForProfilePair(profileAId, profileBId);
  if (existingId) {
    revalidatePath("/messages");
    revalidatePath(`/messages/dm/${existingId}`);
    return { ok: true, threadId: existingId };
  }

  const [thread] = await db
    .insert(dmThreads)
    .values({ profileAId, profileBId })
    .onConflictDoNothing()
    .returning();

  let threadId = thread?.id;
  if (!threadId) {
    threadId =
      (await getDmThreadIdForProfilePair(profileAId, profileBId)) ?? undefined;
  }
  if (!threadId) {
    return { ok: false, error: "Could not open conversation." };
  }

  if (thread) {
    await db.insert(dmMessages).values({
      threadId,
      senderProfileId: null,
      kind: "system",
      body: DM_E2EE_NOTICE,
    });

    await db.insert(activityEvents).values({
      profileId: actor.profile.id,
      croxaneId: actor.croxane.id,
      type: "dm_thread_opened",
      payload: { threadId, username: normalized },
    });
  }

  revalidatePath("/messages");
  revalidatePath(`/messages/dm/${threadId}`);
  revalidatePath(`/profile/${normalized}`);
  return { ok: true, threadId };
}

const sendSchema = z.object({
  threadId: z.string().uuid(),
  envelope: z.string().trim().min(1).max(20_000),
});

export async function sendDmMessageAction(
  _prev: DmActionResult | null,
  formData: FormData,
): Promise<DmActionResult> {
  const actor = await requireActor();
  const parsed = sendSchema.safeParse({
    threadId: formData.get("threadId"),
    envelope: formData.get("envelope"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid message",
    };
  }

  let envelopeJson: unknown;
  try {
    envelopeJson = JSON.parse(parsed.data.envelope);
  } catch {
    return { ok: false, error: "Invalid encrypted payload." };
  }

  const envelope = z
    .object({
      v: z.literal(1),
      iv: z.string().min(8).max(128),
      ciphertext: z.string().min(1).max(16_000),
      senderPublicKeyJwk: jwkSchema,
      peerPublicKeyJwk: jwkSchema,
    })
    .safeParse(envelopeJson);

  if (!envelope.success) {
    return { ok: false, error: "Invalid encrypted payload." };
  }

  const [thread] = await db
    .select()
    .from(dmThreads)
    .where(eq(dmThreads.id, parsed.data.threadId))
    .limit(1);

  if (
    !thread ||
    (thread.profileAId !== actor.profile.id &&
      thread.profileBId !== actor.profile.id)
  ) {
    return { ok: false, error: "Thread not found." };
  }

  await db.insert(dmMessages).values({
    threadId: thread.id,
    senderProfileId: actor.profile.id,
    kind: "human",
    body: JSON.stringify(envelope.data),
  });

  await db
    .update(dmThreads)
    .set({ updatedAt: new Date() })
    .where(eq(dmThreads.id, thread.id));

  const recipientId =
    thread.profileAId === actor.profile.id
      ? thread.profileBId
      : thread.profileAId;

  await db.insert(notifications).values({
    recipientProfileId: recipientId,
    actorProfileId: actor.profile.id,
    actorType: "human",
    type: "dm_message",
  });

  revalidatePath(`/messages/dm/${thread.id}`);
  revalidatePath("/messages");
  revalidatePath("/activity");
  return { ok: true, threadId: thread.id };
}
