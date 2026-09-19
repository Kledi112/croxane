import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles, projects } from "@db/schema";
import { flashRelevance } from "@/lib/ai/relevance";
import { getBlockedIdsForViewer } from "@/lib/blocks";

export type ProjectSearchHit = {
  projectId: string;
  title: string;
  type: string;
  status: string;
  description: string | null;
  lookingFor: string | null;
  privacyLevel: string;
  verifiedAt: Date | null;
  owner: {
    profileId: string;
    username: string;
    displayName: string;
  };
  reason: string;
  headlineMatch: string;
  whyNow: string | null;
  textScore: number;
};

export type ProjectSearchResult =
  | { ok: true; hits: ProjectSearchHit[] }
  | { ok: false; error: string; code?: string; hits: ProjectSearchHit[] };

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .slice(0, 12);
}

function scoreProject(
  tokens: string[],
  p: {
    title: string;
    description: string | null;
    lookingFor: string | null;
    topics: string[] | null;
  },
): number {
  if (tokens.length === 0) return 0;
  const blob = [
    p.title,
    p.description ?? "",
    p.lookingFor ?? "",
    ...(p.topics ?? []),
  ]
    .join(" ")
    .toLowerCase();

  let hits = 0;
  for (const t of tokens) {
    if (blob.includes(t)) hits += 1;
    if (p.title.toLowerCase().includes(t)) hits += 0.5;
  }
  return hits / tokens.length;
}

/**
 * Search + Flash why-match over PUBLIC_SAFE + DISCOVERABLE projects.
 */
export async function searchProjects(
  query: string,
  options?: { viewerProfileId?: string },
): Promise<ProjectSearchResult> {
  const cleaned = query.trim().slice(0, 500);
  if (!cleaned) {
    return { ok: true, hits: [] };
  }

  const tokens = tokenize(cleaned);
  const blockedIds = options?.viewerProfileId
    ? await getBlockedIdsForViewer(options.viewerProfileId)
    : new Set<string>();

  const all = await db
    .select({
      project: projects,
      profileId: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
    })
    .from(projects)
    .innerJoin(profiles, eq(projects.profileId, profiles.id))
    .where(inArray(projects.privacyLevel, ["PUBLIC_SAFE", "DISCOVERABLE"]))
    .orderBy(desc(projects.updatedAt))
    .limit(250);

  const ranked = all
    .filter((r) => {
      if (options?.viewerProfileId && r.profileId === options.viewerProfileId) {
        return false;
      }
      if (blockedIds.has(r.profileId)) return false;
      return true;
    })
    .map((r) => ({
      row: r,
      textScore: scoreProject(tokens, {
        title: r.project.title,
        description: r.project.description,
        lookingFor: r.project.lookingFor,
        topics: r.project.topics,
      }),
    }))
    .filter((x) => x.textScore > 0)
    .sort((a, b) => b.textScore - a.textScore)
    .slice(0, 12);

  const candidates =
    ranked.length > 0
      ? ranked
      : all
          .filter((r) => {
            if (
              options?.viewerProfileId &&
              r.profileId === options.viewerProfileId
            ) {
              return false;
            }
            return !blockedIds.has(r.profileId);
          })
          .slice(0, 8)
          .map((row) => ({ row, textScore: 0.1 }));

  const hits: ProjectSearchHit[] = [];

  for (const { row, textScore } of candidates.slice(0, 8)) {
    const p = row.project;
    const blob = [
      `Title: ${p.title}`,
      `Type: ${p.type}`,
      `Status: ${p.status}`,
      p.description ? `Description: ${p.description}` : "",
      p.lookingFor ? `Looking for: ${p.lookingFor}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    let reason = `Text overlap on project fields (score ${textScore.toFixed(2)}).`;
    let headlineMatch = p.title;
    let whyNow: string | null = null;

    const flash = await flashRelevance({
      queryLabel: "search query",
      queryBody: cleaned,
      candidateLabel: "project",
      candidateBody: blob,
      viewerProfileId: options?.viewerProfileId,
    });

    if (flash && !flash.relevant && textScore < 0.35) {
      continue;
    }
    if (flash?.relevant) {
      reason = flash.why;
      headlineMatch = flash.headline || p.title;
      whyNow = flash.whyNow;
    }

    hits.push({
      projectId: p.id,
      title: p.title,
      type: p.type,
      status: p.status,
      description: p.description,
      lookingFor: p.lookingFor,
      privacyLevel: p.privacyLevel,
      verifiedAt: p.verifiedAt,
      owner: {
        profileId: row.profileId,
        username: row.username,
        displayName: row.displayName,
      },
      reason,
      headlineMatch,
      whyNow,
      textScore,
    });

    if (hits.length >= 5) break;
  }

  return { ok: true, hits };
}
