import Link from "next/link";
import { requireActor } from "@/lib/session";
import { PageHeader } from "@/components/ui/PageHeader";
import { db } from "@/lib/db";
import { personas, projects } from "@db/schema";
import { eq, desc } from "drizzle-orm";

export default async function HomePage() {
  const actor = await requireActor();

  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, actor.croxane.id))
    .limit(1);

  const projectRows = await db
    .select()
    .from(projects)
    .where(eq(projects.profileId, actor.profile.id))
    .orderBy(desc(projects.updatedAt))
    .limit(5);

  const active = actor.croxane.status === "active";
  const verifiedAt = actor.profile.identityVerifiedAt;

  return (
    <div>
      <PageHeader title="Home" />
      <div className="space-y-6 px-4 py-6">
        <section>
          <p className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
            Your Croxane
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-croxane-white">
            {actor.profile.displayName}
          </h2>
          <p className="mt-1 text-sm text-croxane-muted">
            @{actor.profile.username}
            {actor.profile.headline ? ` · ${actor.profile.headline}` : null}
          </p>
          {actor.profile.findMeFor ? (
            <p className="mt-3 text-sm text-croxane-white">
              Find me for: {actor.profile.findMeFor}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-croxane-muted">
            {active ? "Active" : "Not activated"}
            {verifiedAt
              ? ` · Verified ${verifiedAt.toLocaleDateString()}`
              : " · Not verified yet"}
            {persona ? ` · Passport v${persona.passportVersion}` : ""}
          </p>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/search"
            className="rounded-2xl border border-croxane-border bg-croxane-charcoal/40 px-4 py-4 transition-colors hover:border-croxane-coral/40"
          >
            <p className="text-sm font-semibold text-croxane-white">
              Search people
            </p>
            <p className="mt-1 text-xs text-croxane-muted">
              Natural-language discovery with why-match.
            </p>
          </Link>
          <Link
            href="/croxane"
            className="rounded-2xl border border-croxane-border bg-croxane-charcoal/40 px-4 py-4 transition-colors hover:border-croxane-coral/40"
          >
            <p className="text-sm font-semibold text-croxane-white">
              Edit identity
            </p>
            <p className="mt-1 text-xs text-croxane-muted">
              Passport, projects, privacy, freshness.
            </p>
          </Link>
          <Link
            href={`/${actor.profile.username}`}
            className="rounded-2xl border border-croxane-border bg-croxane-charcoal/40 px-4 py-4 transition-colors hover:border-croxane-coral/40"
          >
            <p className="text-sm font-semibold text-croxane-white">
              Public profile
            </p>
            <p className="mt-1 text-xs text-croxane-muted">
              What AI and people see at /{actor.profile.username}.
            </p>
          </Link>
          <Link
            href="/mcp"
            className="rounded-2xl border border-croxane-border bg-croxane-charcoal/40 px-4 py-4 transition-colors hover:border-croxane-coral/40"
          >
            <p className="text-sm font-semibold text-croxane-white">
              Connect MCP
            </p>
            <p className="mt-1 text-xs text-croxane-muted">
              Use Croxane from ChatGPT, Claude, or Cursor.
            </p>
          </Link>
        </section>

        <section>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-croxane-white">
              Current projects
            </h3>
            <Link
              href="/croxane"
              className="text-xs text-croxane-coral hover:underline"
            >
              Manage
            </Link>
          </div>
          {projectRows.length === 0 ? (
            <p className="mt-3 text-sm text-croxane-muted">
              No projects yet. Add what you&apos;re building so AI can find you
              for it.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {projectRows.map((p) => (
                <li
                  key={p.id}
                  className="rounded-xl border border-croxane-border px-3 py-3"
                >
                  <p className="text-sm font-medium text-croxane-white">
                    {p.title}
                  </p>
                  <p className="mt-0.5 text-xs text-croxane-muted">
                    {p.type} · {p.status}
                    {p.verifiedAt
                      ? ` · Verified ${p.verifiedAt.toLocaleDateString()}`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
