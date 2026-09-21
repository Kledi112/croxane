import Link from "next/link";
import { requireActor } from "@/lib/session";
import { AddProjectButton } from "@/components/croxane/AddProjectButton";
import { db } from "@/lib/db";
import { projects } from "@db/schema";
import { eq, desc } from "drizzle-orm";
import { relativeFreshness } from "@/lib/croxane-summary";

export default async function CroxaneProjectsPage() {
  const actor = await requireActor();
  const projectRows = await db
    .select()
    .from(projects)
    .where(eq(projects.profileId, actor.profile.id))
    .orderBy(desc(projects.updatedAt));

  const active = projectRows.filter((p) => p.status !== "archived");

  return (
    <div>
      <div className="border-b border-croxane-border px-5 py-5">
        <Link
          href="/croxane"
          className="text-xs text-croxane-muted hover:text-croxane-orange"
        >
          ← My Croxane
        </Link>
        <div className="mt-3 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-croxane-white">
              Your projects
            </h1>
            <p className="mt-1 text-sm text-croxane-muted">
              First-class in the network — still part of your Croxane.
            </p>
          </div>
          <div className="shrink-0 pt-0.5">
            <AddProjectButton />
          </div>
        </div>
      </div>

      <ul className="divide-y divide-croxane-border">
        {active.map((p) => (
          <li key={p.id} className="px-5 py-5">
            <p className="text-base font-semibold text-croxane-white">
              {p.title}
            </p>
            <p className="mt-1 text-sm capitalize text-croxane-muted">
              {p.status}
              {p.lookingFor ? ` · Looking for ${p.lookingFor}` : ""}
            </p>
            {p.description ? (
              <p className="mt-2 line-clamp-2 text-sm text-croxane-muted">
                {p.description}
              </p>
            ) : null}
            <p className="mt-2 text-xs text-croxane-muted">
              {relativeFreshness(p.verifiedAt ?? p.updatedAt)}
            </p>
          </li>
        ))}
      </ul>

      {active.length === 0 ? (
        <p className="px-5 py-6 text-sm text-croxane-muted">
          No projects yet. Use{" "}
          <span className="font-medium text-croxane-white">+ Add project</span>{" "}
          to add one so other AIs can find your work.
        </p>
      ) : null}
    </div>
  );
}
