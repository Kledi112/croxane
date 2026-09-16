import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { NotificationList } from "@/components/feed/NotificationList";
import { requireActor } from "@/lib/session";
import {
  getUserFacingCroxaneEvents,
  getNotificationsForProfile,
} from "@/lib/notifications";
import { getPendingRecommendationCount } from "@/lib/recommendations";
import { getNetworkingReadyCount } from "@/lib/meetings";
import { croxaneActivitySentence } from "@/lib/social-language";

export default async function ActivityPage() {
  const actor = await requireActor();
  const [network, croxaneEvents, pendingCount, networkingReady] =
    await Promise.all([
      getNotificationsForProfile(actor.profile.id),
      getUserFacingCroxaneEvents(actor.profile.id),
      getPendingRecommendationCount(actor.profile.id),
      getNetworkingReadyCount(actor.profile.id),
    ]);

  return (
    <>
      <PageHeader title="Activity" subtitle="Notifications and Croxane log" />

      {(pendingCount > 0 || networkingReady > 0) ? (
        <div className="border-b border-croxane-border px-5 py-3 text-sm text-croxane-muted">
          Outcomes on{" "}
          <Link href="/network" className="font-medium text-croxane-coral hover:underline">
            Network
          </Link>
          {pendingCount > 0
            ? ` · ${pendingCount} ${pendingCount === 1 ? "person" : "people"} waiting`
            : ""}
          {networkingReady > 0
            ? ` · ${networkingReady} ready to meet`
            : ""}
        </div>
      ) : null}

      <section className="border-b border-croxane-border">
        <h2 className="px-5 py-3 text-sm font-medium text-croxane-white">
          Notifications
        </h2>
        <NotificationList items={network} showMarkAll />
      </section>

      <section>
        <div className="flex items-center gap-2 px-5 py-3">
          <span className="h-1.5 w-1.5 rounded-full bg-croxane-coral" />
          <h2 className="text-sm font-medium text-croxane-white">
            Your Croxane
          </h2>
        </div>
        {croxaneEvents.length === 0 ? (
          <p className="px-5 pb-8 text-sm text-croxane-muted">
            Nothing yet from your Croxane. When it finds people or finishes
            meetings, they show up here.
          </p>
        ) : (
          <ul>
            {croxaneEvents.map((event) => {
              const payload = event.payload as Record<string, unknown> | null;
              return (
                <li
                  key={event.id}
                  className="border-t border-croxane-border px-5 py-3 text-sm text-croxane-white"
                >
                  {croxaneActivitySentence(event.type, payload)}
                  {event.type === "posted_as_croxane" &&
                  typeof payload?.postId === "string" ? (
                    <>
                      {" · "}
                      <Link
                        href={`/posts/${payload.postId}`}
                        className="text-croxane-coral hover:underline"
                      >
                        View post
                      </Link>
                    </>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
