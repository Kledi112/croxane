import { and, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  croxanes,
  notifications,
  personaEmbeddings,
  personas,
  personaItems,
  profiles,
  recommendations,
} from "@db/schema";
import {
  AIError,
  assertBudget,
  buildMatchPersonaPack,
  getAI,
  recordUsage,
} from "@/lib/ai";
import { cosineSimilarity } from "@/lib/ai/discovery";
import { getBlockedIdsForViewer } from "@/lib/blocks";
import { spendSearchTokens } from "@/lib/search-tokens";

const TOP_K = 12;
const MAX_RELEVANCE_CALLS = 5;
const MIN_SIMILARITY = 0.28;

export type PeopleSearchHit = {
  profileId: string;
  username: string;
  displayName: string;
  headline: string | null;
  findMeFor: string | null;
  location: string | null;
  identityVerifiedAt: Date | null;
  reason: string;
  headlineMatch: string;
  whyNow: string | null;
  similarity: number;
};

export type PeopleSearchResult =
  | {
      ok: true;
      hits: PeopleSearchHit[];
      tokensRemaining?: number;
    }
  | {
      ok: false;
      error: string;
      code?: string;
      hits: PeopleSearchHit[];
      tokensRemaining?: number;
    };

type RelevanceJson = {
  relevant?: boolean;
  score?: number;
  reason?: string;
  headline?: string;
  why?: string;
  whyNow?: string;
};

function parseRelevance(text: string): RelevanceJson {
  try {
    return JSON.parse(text) as RelevanceJson;
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return {};
    try {
      return JSON.parse(match[0]) as RelevanceJson;
    } catch {
      return {};
    }
  }
}

/**
 * Natural-language people search over persona embeddings.
 * Soft-fails (empty hits) when GEMINI is missing or the network is empty.
 * Signed-in / MCP callers with viewerProfileId spend 1 search token per query.
 */
export async function searchPeople(
  query: string,
  options?: {
    viewerProfileId?: string;
    persistRecommendations?: boolean;
  },
): Promise<PeopleSearchResult> {
  const cleaned = query.trim().slice(0, 500);
  if (!cleaned) {
    return { ok: true, hits: [] };
  }

  if (!process.env.GEMINI_API_KEY?.trim()) {
    return {
      ok: false,
      error: "Search is unavailable without GEMINI_API_KEY.",
      code: "missing_key",
      hits: [],
    };
  }

  let tokensRemaining: number | undefined;
  if (options?.viewerProfileId) {
    const spent = await spendSearchTokens(options.viewerProfileId);
    if (!spent.ok) {
      return {
        ok: false,
        error: spent.error,
        code: spent.code,
        hits: [],
        tokensRemaining: spent.balance,
      };
    }
    tokensRemaining = spent.balance;
  }

  try {
    const ai = getAI();
    const embedded = await ai.embed(cleaned);
    const queryVec = embedded.values;
    if (!queryVec?.length) {
      return {
        ok: false,
        error: "Could not embed search query.",
        code: "embed_failed",
        hits: [],
        tokensRemaining,
      };
    }

    if (options?.viewerProfileId) {
      await recordUsage({
        profileId: options.viewerProfileId,
        taskType: "embed",
        model: embedded.model,
      });
    }

    const blockedIds = options?.viewerProfileId
      ? await getBlockedIdsForViewer(options.viewerProfileId)
      : new Set<string>();

    const rows = await db
      .select({
        personaId: personaEmbeddings.personaId,
        embedding: personaEmbeddings.embedding,
        profileId: profiles.id,
        username: profiles.username,
        displayName: profiles.displayName,
        headline: profiles.headline,
        findMeFor: profiles.findMeFor,
        location: profiles.location,
        identityVerifiedAt: profiles.identityVerifiedAt,
      })
      .from(personaEmbeddings)
      .innerJoin(personas, eq(personaEmbeddings.personaId, personas.id))
      .innerJoin(croxanes, eq(personas.croxaneId, croxanes.id))
      .innerJoin(profiles, eq(croxanes.profileId, profiles.id))
      .where(
        and(
          eq(croxanes.status, "active"),
          options?.viewerProfileId
            ? ne(croxanes.profileId, options.viewerProfileId)
            : undefined,
        ),
      );

    if (rows.length === 0) {
      return {
        ok: false,
        error: "No discoverable people yet.",
        code: "empty_network",
        hits: [],
        tokensRemaining,
      };
    }

    const ranked = rows
      .map((r) => ({
        ...r,
        similarity: cosineSimilarity(queryVec, r.embedding ?? []),
      }))
      .filter(
        (r) =>
          r.similarity >= MIN_SIMILARITY && !blockedIds.has(r.profileId),
      )
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, TOP_K);

    if (ranked.length === 0) {
      return { ok: true, hits: [], tokensRemaining };
    }

    const alreadySeen = new Set<string>();
    if (options?.viewerProfileId && options.persistRecommendations) {
      const existing = await db
        .select({ targetProfileId: recommendations.targetProfileId })
        .from(recommendations)
        .where(eq(recommendations.forProfileId, options.viewerProfileId));
      for (const row of existing) alreadySeen.add(row.targetProfileId);
    }

    const hits: PeopleSearchHit[] = [];
    let relevanceCalls = 0;

    for (const candidate of ranked) {
      if (relevanceCalls >= MAX_RELEVANCE_CALLS && hits.length > 0) break;

      const targetItems = await db
        .select()
        .from(personaItems)
        .where(eq(personaItems.personaId, candidate.personaId));
      const pack = buildMatchPersonaPack(targetItems, 12);
      if (pack.length === 0) continue;

      const targetPack = pack
        .map((p) => `- [${p.category}] ${p.content}`)
        .join("\n")
        .slice(0, 2000);

      let reason =
        "Overlap with your search based on public persona context.";
      let headlineMatch = candidate.headline?.trim() || "Possible match";
      let whyNow: string | null = null;

      try {
        if (options?.viewerProfileId) {
          await assertBudget(options.viewerProfileId, "relevance");
        }

        const prompt = `You are matching a natural-language people search on a builder collaboration network.

SEARCH QUERY:
"""${cleaned}"""

CANDIDATE PERSONA (PUBLIC_SAFE/DISCOVERABLE only):
${targetPack}

PROFILE HINTS:
headline: ${candidate.headline || "(none)"}
find_me_for: ${candidate.findMeFor || "(none)"}
location: ${candidate.location || "(none)"}

Respond with JSON only:
{"relevant":boolean,"score":0-1,"headline":"one short line naming why they match the query","why":"2-3 sentences with specific overlap","whyNow":"1-2 sentences or empty"}

relevant=true only if the candidate specifically matches the query (named work, skills, seeking/offering). Vague personality similarity is not enough.`;

        const completion = await ai.completeJson(prompt);
        relevanceCalls += 1;

        if (options?.viewerProfileId) {
          await recordUsage({
            profileId: options.viewerProfileId,
            taskType: "relevance",
            model: completion.model,
            inputTokens: completion.inputTokens,
            outputTokens: completion.outputTokens,
          });
        }

        const parsed = parseRelevance(completion.text);
        const why = (parsed.why || parsed.reason || "").trim().slice(0, 600);
        const relevant =
          Boolean(parsed.relevant) &&
          (parsed.score ?? 0) >= 0.55 &&
          why.length > 24;

        if (!relevant) continue;

        reason = why;
        headlineMatch =
          (parsed.headline || "").trim().slice(0, 200) || headlineMatch;
        whyNow = (parsed.whyNow || "").trim().slice(0, 400) || null;
      } catch (error) {
        if (error instanceof AIError && error.code === "missing_key") {
          return {
            ok: false,
            error: error.message,
            code: "missing_key",
            hits: [],
            tokensRemaining,
          };
        }
        // Fall through with cosine-only reason when Flash fails mid-loop.
        reason = `Semantic match for “${cleaned.slice(0, 80)}” from public persona context.`;
      }

      const hit: PeopleSearchHit = {
        profileId: candidate.profileId,
        username: candidate.username,
        displayName: candidate.displayName,
        headline: candidate.headline,
        findMeFor: candidate.findMeFor,
        location: candidate.location,
        identityVerifiedAt: candidate.identityVerifiedAt,
        reason,
        headlineMatch,
        whyNow,
        similarity: candidate.similarity,
      };
      hits.push(hit);

      if (
        options?.viewerProfileId &&
        options.persistRecommendations &&
        !alreadySeen.has(candidate.profileId)
      ) {
        const [rec] = await db
          .insert(recommendations)
          .values({
            forProfileId: options.viewerProfileId,
            targetProfileId: candidate.profileId,
            reason: hit.reason,
            headline: hit.headlineMatch,
            whyNow: hit.whyNow,
            status: "pending",
            query: cleaned,
          })
          .onConflictDoNothing()
          .returning();

        if (rec) {
          alreadySeen.add(candidate.profileId);
          const { hasRecommendationNotification } = await import(
            "@/lib/notifications"
          );
          const alreadyNotified = await hasRecommendationNotification(
            options.viewerProfileId,
            candidate.profileId,
          );
          if (!alreadyNotified) {
            await db.insert(notifications).values({
              recipientProfileId: options.viewerProfileId,
              actorProfileId: candidate.profileId,
              actorType: "croxane",
              type: "recommendation",
            });
          }
        }
      }
    }

    return { ok: true, hits, tokensRemaining };
  } catch (error) {
    if (error instanceof AIError) {
      return {
        ok: false,
        error: error.message,
        code: error.code,
        hits: [],
        tokensRemaining,
      };
    }
    console.error("[searchPeople]", error);
    return {
      ok: false,
      error: "People search failed unexpectedly.",
      code: "http",
      hits: [],
      tokensRemaining,
    };
  }
}
