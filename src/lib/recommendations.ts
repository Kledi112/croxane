import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles, recommendations, activityEvents } from "@db/schema";

export type RecommendationCard = {
  id: string;
  reason: string;
  headline: string | null;
  whyNow: string | null;
  status: string;
  createdAt: Date;
  targetProfileId: string;
  targetUsername: string;
  targetDisplayName: string;
  targetHeadline: string | null;
  targetFindMeFor: string | null;
  targetVerifiedAt: Date | null;
};

export async function getPendingRecommendations(
  profileId: string,
  limit = 20,
): Promise<RecommendationCard[]> {
  const rows = await db
    .select({
      id: recommendations.id,
      reason: recommendations.reason,
      headline: recommendations.headline,
      whyNow: recommendations.whyNow,
      status: recommendations.status,
      createdAt: recommendations.createdAt,
      targetProfileId: recommendations.targetProfileId,
      targetUsername: profiles.username,
      targetDisplayName: profiles.displayName,
      targetHeadline: profiles.headline,
      targetFindMeFor: profiles.findMeFor,
      targetVerifiedAt: profiles.identityVerifiedAt,
    })
    .from(recommendations)
    .innerJoin(profiles, eq(recommendations.targetProfileId, profiles.id))
    .where(
      and(
        eq(recommendations.forProfileId, profileId),
        eq(recommendations.status, "pending"),
      ),
    )
    .orderBy(desc(recommendations.createdAt))
    .limit(Math.max(limit * 3, 40));

  const seen = new Set<string>();
  const out: RecommendationCard[] = [];
  for (const row of rows) {
    if (seen.has(row.targetProfileId)) continue;
    seen.add(row.targetProfileId);
    out.push(row);
    if (out.length >= limit) break;
  }
  return out;
}

export async function getPendingRecommendationCount(profileId: string) {
  const rows = await db
    .select({ targetProfileId: recommendations.targetProfileId })
    .from(recommendations)
    .where(
      and(
        eq(recommendations.forProfileId, profileId),
        eq(recommendations.status, "pending"),
      ),
    );
  return new Set(rows.map((r) => r.targetProfileId)).size;
}

export async function getLastDiscoveryEvent(profileId: string) {
  const [row] = await db
    .select()
    .from(activityEvents)
    .where(
      and(
        eq(activityEvents.profileId, profileId),
        eq(activityEvents.type, "discovery_ran"),
      ),
    )
    .orderBy(desc(activityEvents.createdAt))
    .limit(1);
  return row ?? null;
}
