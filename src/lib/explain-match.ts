import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { personaItems, personas, croxanes, profiles, projects } from "@db/schema";
import { buildMatchPersonaPack } from "@/lib/ai";
import { flashRelevance } from "@/lib/ai/relevance";

export type ExplainMatchResult =
  | {
      ok: true;
      headline: string;
      why: string;
      whyNow: string | null;
      score: number;
      context_used: string;
      target: { type: "person" | "project"; id: string; label: string };
    }
  | { ok: false; error: string };

async function ownerProjectBlob(
  profileId: string,
  projectId: string,
): Promise<string | null> {
  const [p] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);
  if (!p || p.profileId !== profileId) return null;
  return [
    `My project: ${p.title}`,
    `Status: ${p.status}`,
    p.description ? `Description: ${p.description}` : "",
    p.lookingFor ? `Looking for: ${p.lookingFor}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

async function personPackBlob(profileId: string): Promise<{
  label: string;
  body: string;
} | null> {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);
  if (!profile) return null;

  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profileId))
    .limit(1);
  if (!croxane) {
    return {
      label: profile.username,
      body: [
        `Name: ${profile.displayName}`,
        profile.headline ? `Headline: ${profile.headline}` : "",
        profile.findMeFor ? `Find me for: ${profile.findMeFor}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    };
  }

  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, croxane.id))
    .limit(1);

  const items = persona
    ? await db
        .select()
        .from(personaItems)
        .where(eq(personaItems.personaId, persona.id))
    : [];

  const pack = buildMatchPersonaPack(items);
  const body = [
    `Name: ${profile.displayName} (@${profile.username})`,
    profile.headline ? `Headline: ${profile.headline}` : "",
    profile.findMeFor ? `Find me for: ${profile.findMeFor}` : "",
    ...pack.map((i) => `[${i.category}] ${i.content}`),
  ]
    .filter(Boolean)
    .join("\n");

  return { label: `@${profile.username}`, body };
}

async function publicProjectBlob(projectId: string): Promise<{
  label: string;
  body: string;
} | null> {
  const [row] = await db
    .select({
      project: projects,
      username: profiles.username,
    })
    .from(projects)
    .innerJoin(profiles, eq(projects.profileId, profiles.id))
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!row) return null;
  if (
    row.project.privacyLevel !== "PUBLIC_SAFE" &&
    row.project.privacyLevel !== "DISCOVERABLE"
  ) {
    return null;
  }

  const p = row.project;
  return {
    label: `${p.title} (@${row.username})`,
    body: [
      `Project: ${p.title}`,
      `Owner: @${row.username}`,
      `Status: ${p.status}`,
      p.description ? `Description: ${p.description}` : "",
      p.lookingFor ? `Looking for: ${p.lookingFor}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

/**
 * Generic explain_match: context (query and/or my project) ↔ person or project.
 */
export async function explainMatch(input: {
  viewerProfileId: string;
  query?: string;
  myProjectId?: string;
  targetProfileId?: string;
  targetProjectId?: string;
}): Promise<ExplainMatchResult> {
  const contextParts: string[] = [];
  if (input.query?.trim()) {
    contextParts.push(input.query.trim().slice(0, 500));
  }
  if (input.myProjectId) {
    const mine = await ownerProjectBlob(
      input.viewerProfileId,
      input.myProjectId,
    );
    if (!mine) {
      return { ok: false, error: "my_project_id not found for this owner" };
    }
    contextParts.push(mine);
  }

  if (contextParts.length === 0) {
    const me = await personPackBlob(input.viewerProfileId);
    if (me) contextParts.push(me.body);
  }

  if (contextParts.length === 0) {
    return { ok: false, error: "Provide query, my_project_id, or both" };
  }

  let target: { type: "person" | "project"; id: string; label: string; body: string };

  if (input.targetProfileId) {
    const person = await personPackBlob(input.targetProfileId);
    if (!person) return { ok: false, error: "target_profile_id not found" };
    target = {
      type: "person",
      id: input.targetProfileId,
      label: person.label,
      body: person.body,
    };
  } else if (input.targetProjectId) {
    const project = await publicProjectBlob(input.targetProjectId);
    if (!project) return { ok: false, error: "target_project_id not found" };
    target = {
      type: "project",
      id: input.targetProjectId,
      label: project.label,
      body: project.body,
    };
  } else {
    return {
      ok: false,
      error: "target_profile_id or target_project_id required",
    };
  }

  const flash = await flashRelevance({
    queryLabel: "context",
    queryBody: contextParts.join("\n\n"),
    candidateLabel: target.type,
    candidateBody: target.body,
    viewerProfileId: input.viewerProfileId,
  });

  if (!flash) {
    return {
      ok: false,
      error: "Relevance unavailable (missing GEMINI_API_KEY or model error)",
    };
  }

  if (!flash.relevant) {
    return {
      ok: true,
      headline: "Weak or no specific overlap",
      why: flash.why || "No strong specific match within the Croxane network context provided.",
      whyNow: null,
      score: flash.score,
      context_used: contextParts.join("\n\n").slice(0, 500),
      target: { type: target.type, id: target.id, label: target.label },
    };
  }

  return {
    ok: true,
    headline: flash.headline,
    why: flash.why,
    whyNow: flash.whyNow,
    score: flash.score,
    context_used: contextParts.join("\n\n").slice(0, 500),
    target: { type: target.type, id: target.id, label: target.label },
  };
}
