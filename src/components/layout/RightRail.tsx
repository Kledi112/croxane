import Link from "next/link";
import { getOptionalActor } from "@/lib/session";
import { getPendingRecommendations } from "@/lib/recommendations";
import { getPersonaByCroxaneId } from "@/lib/persona/queries";

export async function RightRail() {
  const actor = await getOptionalActor();
  if (!actor) {
    return (
      <div className="rounded-2xl border border-croxane-border bg-croxane-charcoal/60 p-5 text-sm text-croxane-muted">
        Sign in to manage your Croxane identity.
      </div>
    );
  }

  const [pendingRecs, persona] = await Promise.all([
    getPendingRecommendations(actor.profile.id, 3),
    getPersonaByCroxaneId(actor.croxane.id),
  ]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-croxane-border bg-croxane-charcoal/60 p-5">
        <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
          Identity
        </h2>
        <p className="mt-2 text-sm text-croxane-white">
          {actor.croxane.status === "active" ? "Active" : "Inactive"}
          {persona ? " · Passport ready" : " · No passport yet"}
        </p>
        <Link
          href="/croxane"
          className="mt-3 inline-block text-xs text-croxane-coral hover:underline"
        >
          Edit My Croxane
        </Link>
      </div>

      <div className="rounded-2xl border border-croxane-border bg-croxane-charcoal/60 p-5">
        <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
          Recent matches
        </h2>
        {pendingRecs.length === 0 ? (
          <p className="mt-2 text-sm text-croxane-muted">
            Search for people to see why-match results here.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {pendingRecs.map((rec) => (
              <li key={rec.id}>
                <Link
                  href={`/${rec.targetUsername}`}
                  className="text-sm font-medium text-croxane-white hover:underline"
                >
                  {rec.targetDisplayName}
                </Link>
                <p className="mt-0.5 text-xs leading-relaxed text-croxane-muted">
                  {rec.headline?.trim() || rec.reason.trim()}
                </p>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/search"
          className="mt-3 inline-block text-xs text-croxane-coral hover:underline"
        >
          Open search
        </Link>
      </div>
    </div>
  );
}
