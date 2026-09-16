import { and, desc, eq, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { connections, croxaneMeetings, profiles } from "@db/schema";
import type { MeetingCard } from "@/lib/a2a-transcript";

export type { MeetingCard, DialogueLine } from "@/lib/a2a-transcript";
export { formatA2ATranscript } from "@/lib/a2a-transcript";

function collapseMeetingsByOther(cards: MeetingCard[]): MeetingCard[] {
  const seen = new Set<string>();
  const out: MeetingCard[] = [];
  for (const card of cards) {
    if (seen.has(card.otherProfileId)) continue;
    seen.add(card.otherProfileId);
    out.push(card);
  }
  return out;
}

export async function getMeetingsForProfile(
  profileId: string,
  limit = 20,
): Promise<MeetingCard[]> {
  const initiator = alias(profiles, "meeting_initiator");
  const target = alias(profiles, "meeting_target");

  const rows = await db
    .select({
      id: croxaneMeetings.id,
      status: croxaneMeetings.status,
      mutualInterest: croxaneMeetings.mutualInterest,
      humanSummary: croxaneMeetings.humanSummary,
      collaborationAngles: croxaneMeetings.collaborationAngles,
      transcript: croxaneMeetings.transcript,
      createdAt: croxaneMeetings.createdAt,
      completedAt: croxaneMeetings.completedAt,
      recommendationId: croxaneMeetings.recommendationId,
      initiatorProfileId: croxaneMeetings.initiatorProfileId,
      targetProfileId: croxaneMeetings.targetProfileId,
      initiatorUsername: initiator.username,
      initiatorDisplayName: initiator.displayName,
      targetUsername: target.username,
      targetDisplayName: target.displayName,
    })
    .from(croxaneMeetings)
    .innerJoin(initiator, eq(croxaneMeetings.initiatorProfileId, initiator.id))
    .innerJoin(target, eq(croxaneMeetings.targetProfileId, target.id))
    .where(
      or(
        eq(croxaneMeetings.initiatorProfileId, profileId),
        eq(croxaneMeetings.targetProfileId, profileId),
      ),
    )
    .orderBy(desc(croxaneMeetings.createdAt))
    .limit(Math.max(limit * 3, 40));

  const following = await db
    .select({ toProfileId: connections.toProfileId })
    .from(connections)
    .where(eq(connections.fromProfileId, profileId));
  const followingSet = new Set(following.map((f) => f.toProfileId));

  const cards = rows.map((row) => {
    const iAmInitiator = row.initiatorProfileId === profileId;
    const otherProfileId = iAmInitiator
      ? row.targetProfileId
      : row.initiatorProfileId;
    return {
      id: row.id,
      status: row.status,
      mutualInterest: row.mutualInterest,
      humanSummary: row.humanSummary,
      collaborationAngles: row.collaborationAngles ?? null,
      transcript: row.transcript ?? null,
      initiatorUsername: row.initiatorUsername,
      targetUsername: row.targetUsername,
      createdAt: row.createdAt,
      completedAt: row.completedAt,
      recommendationId: row.recommendationId,
      otherProfileId,
      otherUsername: iAmInitiator ? row.targetUsername : row.initiatorUsername,
      otherDisplayName: iAmInitiator
        ? row.targetDisplayName
        : row.initiatorDisplayName,
      isFollowing: followingSet.has(otherProfileId),
      iAmInitiator,
    };
  });

  return collapseMeetingsByOther(cards).slice(0, limit);
}

export async function getNetworkingReadyCount(profileId: string) {
  const rows = await db
    .select({
      initiatorProfileId: croxaneMeetings.initiatorProfileId,
      targetProfileId: croxaneMeetings.targetProfileId,
    })
    .from(croxaneMeetings)
    .where(
      and(
        or(
          eq(croxaneMeetings.initiatorProfileId, profileId),
          eq(croxaneMeetings.targetProfileId, profileId),
        ),
        eq(croxaneMeetings.status, "completed"),
        eq(croxaneMeetings.mutualInterest, true),
      ),
    );

  const others = new Set(
    rows.map((r) =>
      r.initiatorProfileId === profileId
        ? r.targetProfileId
        : r.initiatorProfileId,
    ),
  );
  return others.size;
}

export async function findMeetingForProfilePair(
  profileAId: string,
  profileBId: string,
) {
  const rows = await db
    .select()
    .from(croxaneMeetings)
    .where(
      or(
        and(
          eq(croxaneMeetings.initiatorProfileId, profileAId),
          eq(croxaneMeetings.targetProfileId, profileBId),
        ),
        and(
          eq(croxaneMeetings.initiatorProfileId, profileBId),
          eq(croxaneMeetings.targetProfileId, profileAId),
        ),
      ),
    )
    .orderBy(desc(croxaneMeetings.createdAt));

  const mutual = rows.find(
    (m) => m.status === "completed" && m.mutualInterest === true,
  );
  if (mutual) return mutual;

  const completed = rows.find((m) => m.status === "completed");
  if (completed) return completed;

  const running = rows.find((m) => m.status === "running");
  if (running) return running;

  return rows[0] ?? null;
}

export async function getMeetingByRecommendation(recommendationId: string) {
  const [row] = await db
    .select()
    .from(croxaneMeetings)
    .where(eq(croxaneMeetings.recommendationId, recommendationId))
    .limit(1);
  return row ?? null;
}
