import { and, desc, eq, isNull, notInArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { notifications, profiles, activityEvents } from "@db/schema";
import type { NotificationItem } from "@/components/feed/NotificationList";
import { HIDDEN_ACTIVITY_TYPES } from "@/lib/social-language";

export async function getNotificationsForProfile(
  profileId: string,
  limit = 40,
): Promise<NotificationItem[]> {
  const rows = await db
    .select({
      id: notifications.id,
      type: notifications.type,
      actorType: notifications.actorType,
      createdAt: notifications.createdAt,
      readAt: notifications.readAt,
      postId: notifications.postId,
      actorUsername: profiles.username,
      actorDisplayName: profiles.displayName,
      actorProfileId: notifications.actorProfileId,
    })
    .from(notifications)
    .innerJoin(profiles, eq(notifications.actorProfileId, profiles.id))
    .where(eq(notifications.recipientProfileId, profileId))
    .orderBy(desc(notifications.createdAt))
    .limit(Math.max(limit * 3, 40));

  // Collapse duplicate recommendation/a2a_meeting lines per actor (keep newest).
  const seen = new Set<string>();
  const deduped: NotificationItem[] = [];
  for (const row of rows) {
    const key =
      row.type === "recommendation" || row.type === "a2a_meeting"
        ? `${row.type}:${row.actorProfileId}`
        : row.id;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push({
      id: row.id,
      type: row.type,
      actorType: row.actorType,
      createdAt: row.createdAt,
      readAt: row.readAt,
      postId: row.postId,
      actorUsername: row.actorUsername,
      actorDisplayName: row.actorDisplayName,
    });
    if (deduped.length >= limit) break;
  }

  return deduped;
}

export async function hasRecommendationNotification(
  recipientProfileId: string,
  actorProfileId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(
      and(
        eq(notifications.recipientProfileId, recipientProfileId),
        eq(notifications.actorProfileId, actorProfileId),
        eq(notifications.type, "recommendation"),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function hasA2AMeetingNotification(
  recipientProfileId: string,
  actorProfileId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(
      and(
        eq(notifications.recipientProfileId, recipientProfileId),
        eq(notifications.actorProfileId, actorProfileId),
        eq(notifications.type, "a2a_meeting"),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function getUnreadNotificationCount(profileId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(
      and(
        eq(notifications.recipientProfileId, profileId),
        isNull(notifications.readAt),
      ),
    );

  return Number(row?.count ?? 0);
}

/** All activity events including analytics-only types. Prefer user-facing helper for UI. */
export async function getCroxaneActivityEvents(profileId: string, limit = 20) {
  return db
    .select()
    .from(activityEvents)
    .where(eq(activityEvents.profileId, profileId))
    .orderBy(desc(activityEvents.createdAt))
    .limit(limit);
}

/** User-facing Croxane timeline — excludes discovery_ran / asked_croxane noise. */
export async function getUserFacingCroxaneEvents(
  profileId: string,
  limit = 20,
) {
  return db
    .select()
    .from(activityEvents)
    .where(
      and(
        eq(activityEvents.profileId, profileId),
        notInArray(activityEvents.type, [...HIDDEN_ACTIVITY_TYPES]),
      ),
    )
    .orderBy(desc(activityEvents.createdAt))
    .limit(limit);
}
