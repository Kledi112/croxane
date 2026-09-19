import { and, desc, eq, inArray } from "drizzle-orm";
import {
  croxanes,
  personaItems,
  personas,
  profiles,
  projects,
} from "@db/schema";
import { db } from "@/lib/db";

export type PublicMcpProfile = {
  croxaneId: string;
  username: string;
  displayName: string;
  headline: string | null;
  findMeFor: string | null;
  location: string | null;
  identityVerifiedAt: Date | null;
  status: string;
};

export type PublicMcpProfileResult =
  | {
      ok: true;
      profile: PublicMcpProfile;
      items: Array<{
        category: string;
        content: string;
        status: string;
      }>;
      projects: Array<{
        id: string;
        title: string;
        type: string;
        status: string;
        description: string | null;
        lookingFor: string | null;
        verifiedAt: Date | null;
      }>;
    }
  | { ok: false; error: string };

/**
 * Public-safe Croxane snapshot for MCP get_profile.
 */
export async function getPublicMcpProfile(args: {
  username?: string;
  croxaneId?: string;
}): Promise<PublicMcpProfileResult> {
  const username = args.username?.trim().toLowerCase() ?? "";
  const croxaneId = args.croxaneId?.trim() ?? "";

  if (!username && !croxaneId) {
    return { ok: false, error: "username or croxane_id required" };
  }

  const [profile] = await db
    .select()
    .from(profiles)
    .where(
      username
        ? eq(profiles.username, username)
        : eq(profiles.croxaneId, croxaneId),
    )
    .limit(1);

  if (!profile) {
    return { ok: false, error: "Not found" };
  }

  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profile.id))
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
        .where(
          and(
            eq(personaItems.personaId, persona.id),
            eq(personaItems.privacyLevel, "PUBLIC_SAFE"),
          ),
        )
    : [];

  const publicProjects = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.profileId, profile.id),
        inArray(projects.privacyLevel, ["PUBLIC_SAFE"]),
      ),
    )
    .orderBy(desc(projects.updatedAt));

  return {
    ok: true,
    profile: {
      croxaneId: profile.croxaneId,
      username: profile.username,
      displayName: profile.displayName,
      headline: profile.headline,
      findMeFor: profile.findMeFor,
      location: profile.location,
      identityVerifiedAt: profile.identityVerifiedAt,
      status: croxane?.status ?? "inactive",
    },
    items: items.map((i) => ({
      category: i.category,
      content: i.content,
      status: i.status ?? "UNKNOWN",
    })),
    projects: publicProjects.map((p) => ({
      id: p.id,
      title: p.title,
      type: p.type,
      status: p.status,
      description: p.description,
      lookingFor: p.lookingFor,
      verifiedAt: p.verifiedAt,
    })),
  };
}

export type PublicMcpProjectResult =
  | {
      ok: true;
      project: {
        id: string;
        title: string;
        type: string;
        status: string;
        description: string | null;
        lookingFor: string | null;
        verifiedAt: Date | null;
      };
      owner: {
        username: string;
        displayName: string;
        croxaneId: string;
      };
    }
  | { ok: false; error: string };

export async function getPublicMcpProject(
  projectId: string,
): Promise<PublicMcpProjectResult> {
  const id = projectId.trim();
  if (!id) return { ok: false, error: "project_id required" };

  const [row] = await db
    .select({
      project: projects,
      username: profiles.username,
      displayName: profiles.displayName,
      croxaneId: profiles.croxaneId,
    })
    .from(projects)
    .innerJoin(profiles, eq(projects.profileId, profiles.id))
    .where(
      and(eq(projects.id, id), eq(projects.privacyLevel, "PUBLIC_SAFE")),
    )
    .limit(1);

  if (!row) {
    return { ok: false, error: "Not found" };
  }

  const p = row.project;
  return {
    ok: true,
    project: {
      id: p.id,
      title: p.title,
      type: p.type,
      status: p.status,
      description: p.description,
      lookingFor: p.lookingFor,
      verifiedAt: p.verifiedAt,
    },
    owner: {
      username: row.username,
      displayName: row.displayName,
      croxaneId: row.croxaneId,
    },
  };
}

export async function listPublicMcpProjects(args: {
  username?: string;
  croxaneId?: string;
}): Promise<
  | {
      ok: true;
      username: string;
      projects: Array<{
        id: string;
        title: string;
        type: string;
        status: string;
        description: string | null;
        lookingFor: string | null;
        verifiedAt: Date | null;
      }>;
    }
  | { ok: false; error: string }
> {
  const result = await getPublicMcpProfile(args);
  if (!result.ok) return result;
  return {
    ok: true,
    username: result.profile.username,
    projects: result.projects,
  };
}
