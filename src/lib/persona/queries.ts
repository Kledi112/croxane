import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  personas,
  personaItems,
  croxanes,
  type PersonaItem,
  type Persona,
} from "@db/schema";

export async function getPersonaByCroxaneId(croxaneId: string) {
  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, croxaneId))
    .limit(1);
  return persona ?? null;
}

export async function getPersonaItems(
  personaId: string,
  opts?: { publicSafeOnly?: boolean },
): Promise<PersonaItem[]> {
  if (opts?.publicSafeOnly) {
    return db
      .select()
      .from(personaItems)
      .where(
        and(
          eq(personaItems.personaId, personaId),
          eq(personaItems.privacyLevel, "PUBLIC_SAFE"),
        ),
      )
      .orderBy(asc(personaItems.sortOrder));
  }

  return db
    .select()
    .from(personaItems)
    .where(eq(personaItems.personaId, personaId))
    .orderBy(asc(personaItems.sortOrder));
}

export async function getPersonaForViewer(
  targetProfileId: string,
  viewerProfileId: string,
): Promise<{
  persona: Persona;
  items: PersonaItem[];
  croxaneStatus: string;
} | null> {
  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, targetProfileId))
    .limit(1);

  if (!croxane) return null;

  const persona = await getPersonaByCroxaneId(croxane.id);
  if (!persona) return null;

  const isOwner = targetProfileId === viewerProfileId;
  const items = await getPersonaItems(persona.id, {
    publicSafeOnly: !isOwner,
  });

  return {
    persona,
    items,
    croxaneStatus: croxane.status,
  };
}

export async function getPublicSafeSnippet(profileId: string, limit = 5) {
  const [row] = await db
    .select({
      personaId: personas.id,
      croxaneStatus: croxanes.status,
    })
    .from(croxanes)
    .innerJoin(personas, eq(personas.croxaneId, croxanes.id))
    .where(eq(croxanes.profileId, profileId))
    .limit(1);

  if (!row || row.croxaneStatus !== "active") {
    return [] as PersonaItem[];
  }

  const items = await getPersonaItems(row.personaId, { publicSafeOnly: true });
  return items
    .filter((i) =>
      ["current_interests", "projects", "goals", "skills"].includes(i.category),
    )
    .slice(0, limit);
}

export async function profileHasPersona(profileId: string) {
  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profileId))
    .limit(1);
  if (!croxane) return { croxane: null, persona: null };
  const persona = await getPersonaByCroxaneId(croxane.id);
  return { croxane, persona };
}
