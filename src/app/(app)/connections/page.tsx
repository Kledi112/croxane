import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireActor } from "@/lib/session";
import { RecommendationCards } from "@/components/croxane/RecommendationCards";
import { MeetingCards } from "@/components/croxane/MeetingCards";
import { getPendingRecommendations } from "@/lib/recommendations";
import { getMeetingsForProfile } from "@/lib/meetings";

export default async function ConnectionsPage() {
  const actor = await requireActor();

  const [pendingRecs, meetings] = await Promise.all([
    getPendingRecommendations(actor.profile.id),
    getMeetingsForProfile(actor.profile.id),
  ]);

  const networkingReady = meetings.filter(
    (m) => m.status === "completed" && m.mutualInterest,
  );
  const otherMeetings = meetings.filter(
    (m) => !(m.status === "completed" && m.mutualInterest),
  );

  const empty =
    networkingReady.length === 0 &&
    pendingRecs.length === 0 &&
    otherMeetings.length === 0;

  return (
    <>
      <PageHeader
        title="Connections"
        subtitle="People your Croxane found"
      />

      {networkingReady.length > 0 ? (
        <section className="border-b border-croxane-border">
          <MeetingCards items={networkingReady} title="Ready to meet" />
        </section>
      ) : null}

      {pendingRecs.length > 0 ? (
        <section className="border-b border-croxane-border">
          <h2 className="px-5 py-3 text-sm font-medium text-croxane-white">
            People for you
            <span className="ml-2 text-xs font-normal text-croxane-muted">
              {pendingRecs.length}
            </span>
          </h2>
          <RecommendationCards items={pendingRecs} />
        </section>
      ) : null}

      {otherMeetings.length > 0 ? (
        <section className="border-b border-croxane-border">
          <MeetingCards items={otherMeetings} title="Recent meetings" />
        </section>
      ) : null}

      {empty ? (
        <EmptyState
          title="Your connections are quiet"
          description="Follow people from the feed, or put your Croxane to work."
        />
      ) : null}
    </>
  );
}
