import { RightRailLive } from "@/components/layout/RightRailLive";
import { getOptionalActor } from "@/lib/session";
import {
  getNotificationsForProfile,
  getUnreadNotificationCount,
} from "@/lib/notifications";
import { getPendingRecommendations } from "@/lib/recommendations";
import { getPersonaByCroxaneId } from "@/lib/persona/queries";
import { fillDiscoveries, type HomeDiscovery } from "@/lib/home-demo";

export async function RightRail() {
  const actor = await getOptionalActor();
  if (!actor) {
    return (
      <div className="rounded-2xl border border-croxane-border bg-croxane-charcoal/60 p-5 text-sm text-croxane-muted">
        Sign in to see what your Croxane found.
      </div>
    );
  }

  const [unread, latest, pendingRecs, persona] = await Promise.all([
    getUnreadNotificationCount(actor.profile.id),
    getNotificationsForProfile(actor.profile.id, 16),
    getPendingRecommendations(actor.profile.id, 1),
    getPersonaByCroxaneId(actor.croxane.id),
  ]);

  const livePerson: HomeDiscovery | null = pendingRecs[0]
    ? {
        id: `rec-${pendingRecs[0].id}`,
        kind: "person",
        kicker: "Person worth knowing",
        title: pendingRecs[0].targetDisplayName,
        body:
          pendingRecs[0].headline?.trim() ||
          "They have experience with something you're exploring right now.",
        cta: "See why",
        detail:
          pendingRecs[0].reason.trim() ||
          "Relevant to something you're exploring right now.",
      }
    : null;

  const initial = {
    unread,
    pendingRecommendations: pendingRecs.length,
    networkingReady: 0,
    croxaneActive: actor.croxane.status === "active",
    hasPersona: Boolean(persona),
    discoveries: fillDiscoveries(livePerson),
    latest: latest.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
      readAt: item.readAt ? item.readAt.toISOString() : null,
    })),
  };

  return <RightRailLive initial={initial} />;
}
