import { and, asc, desc, eq, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import {
  introMessages,
  introThreads,
  profiles,
} from "@db/schema";

export type IntroThreadListItem = {
  id: string;
  meetingId: string;
  updatedAt: Date;
  otherProfileId: string;
  otherUsername: string;
  otherDisplayName: string;
  lastBody: string | null;
};

export async function getIntroThreadsForProfile(
  profileId: string,
): Promise<IntroThreadListItem[]> {
  const otherA = alias(profiles, "thread_other_a");
  const otherB = alias(profiles, "thread_other_b");

  const threads = await db
    .select({
      id: introThreads.id,
      meetingId: introThreads.meetingId,
      updatedAt: introThreads.updatedAt,
      profileAId: introThreads.profileAId,
      profileBId: introThreads.profileBId,
      usernameA: otherA.username,
      displayNameA: otherA.displayName,
      usernameB: otherB.username,
      displayNameB: otherB.displayName,
    })
    .from(introThreads)
    .innerJoin(otherA, eq(introThreads.profileAId, otherA.id))
    .innerJoin(otherB, eq(introThreads.profileBId, otherB.id))
    .where(
      or(
        eq(introThreads.profileAId, profileId),
        eq(introThreads.profileBId, profileId),
      ),
    )
    .orderBy(desc(introThreads.updatedAt));

  const result: IntroThreadListItem[] = [];
  const seenOthers = new Set<string>();
  for (const t of threads) {
    const iAmA = t.profileAId === profileId;
    const otherProfileId = iAmA ? t.profileBId : t.profileAId;
    if (seenOthers.has(otherProfileId)) continue;
    seenOthers.add(otherProfileId);

    const [last] = await db
      .select({ body: introMessages.body })
      .from(introMessages)
      .where(eq(introMessages.threadId, t.id))
      .orderBy(desc(introMessages.createdAt))
      .limit(1);

    result.push({
      id: t.id,
      meetingId: t.meetingId,
      updatedAt: t.updatedAt,
      otherProfileId,
      otherUsername: iAmA ? t.usernameB : t.usernameA,
      otherDisplayName: iAmA ? t.displayNameB : t.displayNameA,
      lastBody: last?.body ?? null,
    });
  }
  return result;
}

export async function getIntroThreadForViewer(
  threadId: string,
  viewerProfileId: string,
) {
  const [thread] = await db
    .select()
    .from(introThreads)
    .where(eq(introThreads.id, threadId))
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
    })
    .from(profiles)
    .where(eq(profiles.id, otherId))
    .limit(1);

  const messages = await db
    .select({
      id: introMessages.id,
      body: introMessages.body,
      kind: introMessages.kind,
      senderProfileId: introMessages.senderProfileId,
      createdAt: introMessages.createdAt,
      senderUsername: profiles.username,
      senderDisplayName: profiles.displayName,
    })
    .from(introMessages)
    .leftJoin(profiles, eq(introMessages.senderProfileId, profiles.id))
    .where(eq(introMessages.threadId, threadId))
    .orderBy(asc(introMessages.createdAt), asc(introMessages.id));

  return { thread, other, messages };
}

export async function getThreadIdForMeeting(meetingId: string) {
  const [row] = await db
    .select({ id: introThreads.id })
    .from(introThreads)
    .where(eq(introThreads.meetingId, meetingId))
    .limit(1);
  return row?.id ?? null;
}

export async function getThreadIdForProfilePair(
  profileAId: string,
  profileBId: string,
) {
  const [a, b] = orderedProfilePair(profileAId, profileBId);
  const [row] = await db
    .select({ id: introThreads.id })
    .from(introThreads)
    .where(and(eq(introThreads.profileAId, a), eq(introThreads.profileBId, b)))
    .limit(1);
  return row?.id ?? null;
}

export function orderedProfilePair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export async function assertThreadMember(
  threadId: string,
  profileId: string,
) {
  const [thread] = await db
    .select()
    .from(introThreads)
    .where(
      and(
        eq(introThreads.id, threadId),
        or(
          eq(introThreads.profileAId, profileId),
          eq(introThreads.profileBId, profileId),
        ),
      ),
    )
    .limit(1);
  return thread ?? null;
}
