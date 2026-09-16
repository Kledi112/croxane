import { NextResponse } from "next/server";
import { getOptionalActor } from "@/lib/session";
import {
  getUserFacingCroxaneEvents,
  getNotificationsForProfile,
  getUnreadNotificationCount,
} from "@/lib/notifications";
import { getPendingRecommendationCount } from "@/lib/recommendations";
import { getNetworkingReadyCount } from "@/lib/meetings";

export async function GET() {
  const actor = await getOptionalActor();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [
    unread,
    latest,
    croxaneEvents,
    pendingRecommendations,
    networkingReady,
  ] = await Promise.all([
    getUnreadNotificationCount(actor.profile.id),
    getNotificationsForProfile(actor.profile.id, 5),
    getUserFacingCroxaneEvents(actor.profile.id, 5),
    getPendingRecommendationCount(actor.profile.id),
    getNetworkingReadyCount(actor.profile.id),
  ]);

  return NextResponse.json({
    unread,
    pendingRecommendations,
    networkingReady,
    latest: latest.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
      readAt: item.readAt ? item.readAt.toISOString() : null,
    })),
    croxaneEvents: croxaneEvents.map((event) => ({
      id: event.id,
      type: event.type,
      createdAt: event.createdAt.toISOString(),
    })),
  });
}
