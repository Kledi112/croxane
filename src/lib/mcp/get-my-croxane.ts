import { and, desc, eq } from "drizzle-orm";
import {
  croxanes,
  mcpProposals,
  personaItems,
  personas,
  profiles,
  projects,
} from "@db/schema";
import { db } from "@/lib/db";

const FRESHNESS_DAYS = 30;

function staleBefore(days = FRESHNESS_DAYS): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

export async function getMyCroxane(profileId: string) {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);

  if (!profile) {
    return { ok: false as const, error: "Profile not found" };
  }

  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profileId))
    .limit(1);

  const [persona] = croxane
    ? await db
        .select()
        .from(personas)
        .where(eq(personas.croxaneId, croxane.id))
        .limit(1)
    : [];

  const items = persona
    ? await db
        .select()
        .from(personaItems)
        .where(eq(personaItems.personaId, persona.id))
        .orderBy(desc(personaItems.updatedAt))
    : [];

  const myProjects = await db
    .select()
    .from(projects)
    .where(eq(projects.profileId, profileId))
    .orderBy(desc(projects.updatedAt));

  return {
    ok: true as const,
    profile: {
      croxaneId: profile.croxaneId,
      username: profile.username,
      displayName: profile.displayName,
      headline: profile.headline,
      findMeFor: profile.findMeFor,
      location: profile.location,
      bio: profile.bio,
      identityVerifiedAt: profile.identityVerifiedAt,
    },
    croxane: {
      status: croxane?.status ?? "inactive",
      handle: croxane?.handle ?? null,
    },
    portrait: persona?.portraitSpec ?? null,
    items: items.map((i) => ({
      id: i.id,
      category: i.category,
      content: i.content,
      status: i.status,
      privacyLevel: i.privacyLevel,
      importance: i.importance,
      confidence: i.confidence,
      socialRelevance: i.socialRelevance,
      verifiedAt: i.verifiedAt,
      updatedAt: i.updatedAt,
    })),
    projects: myProjects.map((p) => ({
      id: p.id,
      title: p.title,
      type: p.type,
      status: p.status,
      description: p.description,
      lookingFor: p.lookingFor,
      privacyLevel: p.privacyLevel,
      topics: p.topics,
      verifiedAt: p.verifiedAt,
      updatedAt: p.updatedAt,
    })),
  };
}

export async function listMyProjects(profileId: string) {
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.profileId, profileId))
    .orderBy(desc(projects.updatedAt));

  return {
    ok: true as const,
    projects: rows.map((p) => ({
      id: p.id,
      title: p.title,
      type: p.type,
      status: p.status,
      description: p.description,
      lookingFor: p.lookingFor,
      privacyLevel: p.privacyLevel,
      verifiedAt: p.verifiedAt,
      updatedAt: p.updatedAt,
    })),
  };
}

export async function getFreshness(profileId: string) {
  const cutoff = staleBefore();
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);

  if (!profile) {
    return { ok: false as const, error: "Profile not found" };
  }

  const identityStale =
    !profile.identityVerifiedAt || profile.identityVerifiedAt < cutoff;

  const myProjects = await db
    .select()
    .from(projects)
    .where(eq(projects.profileId, profileId));

  const staleProjects = myProjects
    .filter((p) => {
      const ref = p.verifiedAt ?? p.updatedAt;
      return !ref || ref < cutoff;
    })
    .map((p) => ({
      id: p.id,
      title: p.title,
      verifiedAt: p.verifiedAt,
      updatedAt: p.updatedAt,
      daysSince:
        Math.floor(
          (Date.now() - (p.verifiedAt ?? p.updatedAt).getTime()) /
            (24 * 60 * 60 * 1000),
        ) || 0,
    }));

  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profileId))
    .limit(1);

  const [persona] = croxane
    ? await db
        .select()
        .from(personas)
        .where(eq(personas.croxaneId, croxane.id))
        .limit(1)
    : [];

  const allItems = persona
    ? await db
        .select()
        .from(personaItems)
        .where(eq(personaItems.personaId, persona.id))
    : [];

  const staleItems = allItems
    .filter((i) => {
      const ref = i.verifiedAt ?? i.updatedAt;
      return !ref || ref < cutoff;
    })
    .slice(0, 40)
    .map((i) => ({
      id: i.id,
      category: i.category,
      content: i.content.slice(0, 120),
      updatedAt: i.updatedAt,
      verifiedAt: i.verifiedAt,
    }));

  return {
    ok: true as const,
    thresholdDays: FRESHNESS_DAYS,
    identity: {
      stale: identityStale,
      identityVerifiedAt: profile.identityVerifiedAt,
    },
    staleProjects,
    staleItems,
  };
}

export async function listMyPendingProposalsForMcp(profileId: string) {
  const rows = await db
    .select({
      id: mcpProposals.id,
      kind: mcpProposals.kind,
      status: mcpProposals.status,
      payload: mcpProposals.payload,
      createdAt: mcpProposals.createdAt,
    })
    .from(mcpProposals)
    .where(
      and(
        eq(mcpProposals.profileId, profileId),
        eq(mcpProposals.status, "pending"),
      ),
    )
    .orderBy(desc(mcpProposals.createdAt));

  return { ok: true as const, proposals: rows };
}
