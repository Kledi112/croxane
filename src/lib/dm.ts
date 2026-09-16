import { and, asc, desc, eq, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { dmMessages, dmThreads, profiles } from "@db/schema";
import { orderedProfilePair } from "@/lib/intro";
import { DM_E2EE_NOTICE, DM_ENCRYPTED_PREVIEW } from "@/lib/e2ee/constants";

export type DmThreadListItem = {
  id: string;
  updatedAt: Date;
  otherProfileId: string;
  otherUsername: string;
  otherDisplayName: string;
  lastBody: string | null;
  lastKind: string | null;
};

export type DmMessageView = {
  id: string;
  body: string;
  kind: string;
  senderProfileId: string | null;
  createdAt: Date;
  senderUsername: string | null;
  senderDisplayName: string | null;
};

export async function getDmThreadsForProfile(
  profileId: string,
): Promise<DmThreadListItem[]> {
  const otherA = alias(profiles, "dm_other_a");
  const otherB = alias(profiles, "dm_other_b");

  const threads = await db
    .select({
      id: dmThreads.id,
      updatedAt: dmThreads.updatedAt,
      profileAId: dmThreads.profileAId,
      profileBId: dmThreads.profileBId,
      usernameA: otherA.username,
      displayNameA: otherA.displayName,
      usernameB: otherB.username,
      displayNameB: otherB.displayName,
    })
    .from(dmThreads)
    .innerJoin(otherA, eq(dmThreads.profileAId, otherA.id))
    .innerJoin(otherB, eq(dmThreads.profileBId, otherB.id))
    .where(
      or(eq(dmThreads.profileAId, profileId), eq(dmThreads.profileBId, profileId)),
    )
    .orderBy(desc(dmThreads.updatedAt));

  const result: DmThreadListItem[] = [];
  for (const t of threads) {
    const iAmA = t.profileAId === profileId;
    const [last] = await db
      .select({
        body: dmMessages.body,
        kind: dmMessages.kind,
      })
      .from(dmMessages)
      .where(eq(dmMessages.threadId, t.id))
      .orderBy(desc(dmMessages.createdAt))
      .limit(1);

    result.push({
      id: t.id,
      updatedAt: t.updatedAt,
      otherProfileId: iAmA ? t.profileBId : t.profileAId,
      otherUsername: iAmA ? t.usernameB : t.usernameA,
      otherDisplayName: iAmA ? t.displayNameB : t.displayNameA,
      lastBody:
        last?.kind === "system"
          ? (last.body ?? null)
          : last
            ? DM_ENCRYPTED_PREVIEW
            : null,
      lastKind: last?.kind ?? null,
    });
  }
  return result;
}

export async function getDmThreadForViewer(
  threadId: string,
  viewerProfileId: string,
) {
  const [thread] = await db
    .select()
    .from(dmThreads)
    .where(eq(dmThreads.id, threadId))
    .limit(1);

  if (!thread) return null;
  if (
    thread.profileAId !== viewerProfileId &&
    thread.profileBId !== viewerProfileId
  ) {
    return null;
  }

  const otherId =
    thread.profileAId === viewerProfileId
      ? thread.profileBId
      : thread.profileAId;

  const [other] = await db
    .select({
      id: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
      e2eePublicKeyJwk: profiles.e2eePublicKeyJwk,
    })
    .from(profiles)
    .where(eq(profiles.id, otherId))
    .limit(1);

  const messages = await db
    .select({
      id: dmMessages.id,
      body: dmMessages.body,
      kind: dmMessages.kind,
      senderProfileId: dmMessages.senderProfileId,
      createdAt: dmMessages.createdAt,
      senderUsername: profiles.username,
      senderDisplayName: profiles.displayName,
    })
    .from(dmMessages)
    .leftJoin(profiles, eq(dmMessages.senderProfileId, profiles.id))
    .where(eq(dmMessages.threadId, threadId))
    .orderBy(asc(dmMessages.createdAt), asc(dmMessages.id));

  return { thread, other, messages };
}

export async function getDmThreadIdForProfilePair(
  profileAId: string,
  profileBId: string,
) {
  const [a, b] = orderedProfilePair(profileAId, profileBId);
  const [row] = await db
    .select({ id: dmThreads.id })
    .from(dmThreads)
    .where(and(eq(dmThreads.profileAId, a), eq(dmThreads.profileBId, b)))
    .limit(1);
  return row?.id ?? null;
}

export { DM_E2EE_NOTICE };
