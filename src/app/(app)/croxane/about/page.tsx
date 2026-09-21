import Link from "next/link";
import { requireActor } from "@/lib/session";
import { PersonaEditor } from "@/components/croxane/PersonaEditor";
import { IdentityProjectsEditor } from "@/components/croxane/IdentityProjectsEditor";
import {
  getPersonaByCroxaneId,
  getPersonaItems,
} from "@/lib/persona/queries";
import { EmptyState } from "@/components/ui/EmptyState";
import { db } from "@/lib/db";
import { projects } from "@db/schema";
import { eq, desc } from "drizzle-orm";

export default async function CroxaneAboutPage() {
  const actor = await requireActor();
  const persona = await getPersonaByCroxaneId(actor.croxane.id);
  const items = persona ? await getPersonaItems(persona.id) : [];
  const projectRows = await db
    .select()
    .from(projects)
    .where(eq(projects.profileId, actor.profile.id))
    .orderBy(desc(projects.updatedAt));

  return (
    <div>
      <div className="border-b border-croxane-border px-5 py-5">
        <Link
          href="/croxane"
          className="text-xs text-croxane-muted hover:text-croxane-orange"
        >
          ← My Croxane
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold text-croxane-white">
          About me
        </h1>
        <p className="mt-1 text-sm text-croxane-muted">
          Deeper identity — interests, skills, goals, and how you want to be
          found.
        </p>
      </div>

      <IdentityProjectsEditor
        headline={actor.profile.headline}
        findMeFor={actor.profile.findMeFor}
        location={actor.profile.location}
        identityVerifiedAt={actor.profile.identityVerifiedAt}
        projects={projectRows}
      />

      {persona ? (
        <section className="border-b border-croxane-border px-5 py-6">
          <p className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
            Persona
          </p>
          <p className="mt-1 mb-4 text-sm text-croxane-muted">
            What your Croxane uses under the hood.{" "}
            <Link href="/welcome" className="text-croxane-orange hover:underline">
              Re-import
            </Link>
          </p>
          <PersonaEditor items={items} />
        </section>
      ) : (
        <EmptyState
          title="No Persona yet"
          description="Complete awakening so your Croxane can represent you."
        />
      )}
    </div>
  );
}
