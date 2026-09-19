import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  activityEvents,
  croxanes,
  discoveryCandidates,
  notifications,
  personaEmbeddings,
  personas,
  personaItems,
  recommendations,
} from "@db/schema";
import {
  AIError,
  assertBudget,
  buildMatchPersonaPack,
  getAI,
  getTodayUsage,
  recordUsage,
} from "@/lib/ai";
import { embedPersonaDetailed } from "@/lib/ai/embeddings";

const TOP_K = 15;
const MAX_RELEVANCE_CALLS = 3;
const MAX_RECOMMENDATIONS = 3;
const RATE_LIMIT_MS = 10 * 60 * 1000;

export type DiscoveryResult =
  | {
      ok: true;
      candidates: number;
      relevanceCalls: number;
      recommendations: number;
      usage: Awaited<ReturnType<typeof getTodayUsage>>;
    }
  | { ok: false; error: string; code?: string };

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
    if (!match) throw new AIError("Could not parse relevance JSON", "parse");
    return JSON.parse(match[0]) as RelevanceJson;
  }
}

const VAGUE_SNIPPETS = [
  "shared interests",
  "both care about",
  "similar personality",
  "you both like",
  "great fit",
  "you both are interested in ai",
  "passionate about building",
];

function isVagueReason(text: string) {
  const t = text.toLowerCase();
  if (t.length < 48) return true;
  return VAGUE_SNIPPETS.some((snippet) => t.includes(snippet) && t.length < 160);
}

/** Cosine similarity for jsonb-stored embeddings (no pgvector required). */
export function cosineSimilarity(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < n; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

async function lastDiscoveryAt(profileId: string): Promise<Date | null> {
  const rows = await db
    .select({
      createdAt: activityEvents.createdAt,
      payload: activityEvents.payload,
    })
    .from(activityEvents)
    .where(
      and(
        eq(activityEvents.profileId, profileId),
        eq(activityEvents.type, "discovery_ran"),
      ),
    )
    .orderBy(desc(activityEvents.createdAt))
    .limit(10);

  // Only count completed runs (payload includes relevanceCalls).
  for (const row of rows) {
    const payload = row.payload as { relevanceCalls?: number } | null;
    if (payload && typeof payload.relevanceCalls === "number") {
      return row.createdAt;
    }
  }
  return null;
}

export async function runDiscoveryForProfile(
  profileId: string,
  croxaneId: string,
  options?: { skipRateLimit?: boolean; intent?: string },
): Promise<DiscoveryResult> {
  const intent = (options?.intent || "").trim().slice(0, 500);
  try {
    if (!options?.skipRateLimit) {
      const last = await lastDiscoveryAt(profileId);
      if (last && Date.now() - last.getTime() < RATE_LIMIT_MS) {
        const mins = Math.ceil(
          (RATE_LIMIT_MS - (Date.now() - last.getTime())) / 60_000,
        );
        return {
          ok: false,
          error: `Discovery rate limit: try again in ~${mins} min.`,
          code: "rate_limit",
        };
      }
    }

    const [persona] = await db
      .select()
      .from(personas)
      .where(eq(personas.croxaneId, croxaneId))
      .limit(1);

    if (!persona) {
      return {
        ok: false,
        error: "Import a Persona before running discovery.",
        code: "no_persona",
      };
    }

    const embedded = await embedPersonaDetailed(persona.id);
    if (!embedded.ok) {
      return {
        ok: false,
        error: embedded.error,
        code: embedded.code ?? "embed_failed",
      };
    }

    const [personaEmb] = await db
      .select()
      .from(personaEmbeddings)
      .where(eq(personaEmbeddings.personaId, persona.id))
      .limit(1);

    if (!personaEmb?.embedding?.length) {
      return {
        ok: false,
        error: "Persona embedding missing.",
        code: "embed_failed",
      };
    }

    const queryVec = personaEmb.embedding;

    const items = await db
      .select()
      .from(personaItems)
      .where(eq(personaItems.personaId, persona.id));
    const pack = buildMatchPersonaPack(items, 16);
    const packSummary = pack
      .map((p) => `- [${p.category}] ${p.content}`)
      .join("\n")
      .slice(0, 2500);

    const personaRows = await db
      .select({
        personaId: personaEmbeddings.personaId,
        profileId: croxanes.profileId,
        embedding: personaEmbeddings.embedding,
      })
      .from(personaEmbeddings)
      .innerJoin(personas, eq(personaEmbeddings.personaId, personas.id))
      .innerJoin(croxanes, eq(personas.croxaneId, croxanes.id))
      .where(and(ne(croxanes.profileId, profileId), eq(croxanes.status, "active")));

    type Candidate = {
      targetType: "profile";
      targetId: string;
      similarity: number;
      authorProfileId: string;
    };

    const { getBlockedIdsForViewer } = await import("@/lib/blocks");
    const blockedIds = await getBlockedIdsForViewer(profileId);

    const candidates: Candidate[] = personaRows
      .map((r) => ({
        targetType: "profile" as const,
        targetId: r.profileId,
        similarity: cosineSimilarity(queryVec, r.embedding ?? []),
        authorProfileId: r.profileId,
      }))
      .filter((c) => !blockedIds.has(c.authorProfileId))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, TOP_K);

    for (const c of candidates) {
      await db.insert(discoveryCandidates).values({
        subjectProfileId: profileId,
        subjectCroxaneId: croxaneId,
        targetType: c.targetType,
        targetId: c.targetId,
        similarity: String(c.similarity.toFixed(4)),
        stage: "retrieved",
      });
    }

    const ai = getAI();
    let relevanceCalls = 0;
    let newRecs = 0;

    const alreadySeen = await db
      .select({ targetProfileId: recommendations.targetProfileId })
      .from(recommendations)
      .where(eq(recommendations.forProfileId, profileId));
    const seenTargets = new Set(alreadySeen.map((r) => r.targetProfileId));

    for (const c of candidates) {
      if (relevanceCalls >= MAX_RELEVANCE_CALLS) break;
      if (newRecs >= MAX_RECOMMENDATIONS) break;
      if (seenTargets.has(c.authorProfileId)) continue;
      if (c.similarity < 0.3) continue;

      const [targetPersona] = await db
        .select({ id: personas.id })
        .from(personas)
        .innerJoin(croxanes, eq(personas.croxaneId, croxanes.id))
        .where(eq(croxanes.profileId, c.authorProfileId))
        .limit(1);
      if (!targetPersona) continue;

      const targetItems = await db
        .select()
        .from(personaItems)
        .where(eq(personaItems.personaId, targetPersona.id));
      const tp = buildMatchPersonaPack(targetItems, 12);
      if (tp.length === 0) continue;

      const targetPack = `OTHER PERSONA (PUBLIC_SAFE/DISCOVERABLE only):\n${tp
        .map((p) => `- [${p.category}] ${p.content}`)
        .join("\n")
        .slice(0, 2000)}`;

      await assertBudget(profileId, "relevance");
      const intentBlock = intent
        ? `\nOWNER REQUEST (what their Croxane should look for):\n"""${intent}"""\n`
        : "";
      const prompt = `You are evaluating whether the viewer's Croxane should recommend someone on a collaboration network for builders.

Recommend only if there is a SPECIFIC current-work reason: a named project, a stuck problem, or complementary seeking↔offering. Personality similarity, shared buzzwords ("AI", "startups", "building"), or "you both care about X" is NOT enough. relevant=false unless you can name the actual work.

VIEWER PERSONA (trusted, PUBLIC_SAFE/DISCOVERABLE — seeking, offering, projects, questions first):
${packSummary}
${intentBlock}
CANDIDATE:
${targetPack}

Respond with JSON only:
{"relevant":boolean,"score":0-1,"headline":"one short line naming the work reason","why":"2-3 sentences: specific overlap or complementarity, with names of projects/needs","whyNow":"1-2 sentences: why now, or empty if unknown"}

Be conservative. Never use dating language. Do not output a match percentage. If you cannot be specific, relevant=false.`;

      const completion = await ai.completeJson(prompt);
      await recordUsage({
        profileId,
        croxaneId,
        taskType: "relevance",
        model: completion.model,
        inputTokens: completion.inputTokens,
        outputTokens: completion.outputTokens,
      });
      relevanceCalls += 1;

      const parsed = parseRelevance(completion.text);
      const why = (parsed.why || parsed.reason || "").trim().slice(0, 600);
      const relevant =
        Boolean(parsed.relevant) &&
        (parsed.score ?? 0) >= 0.62 &&
        why.length > 40 &&
        !isVagueReason(why);
      const whyNow = (parsed.whyNow || "").trim().slice(0, 400) || null;
      const headline =
        (parsed.headline || "").trim().slice(0, 200) ||
        "You should probably meet this person.";

      await db
        .update(discoveryCandidates)
        .set({ stage: relevant ? "relevant" : "rejected" })
        .where(
          and(
            eq(discoveryCandidates.subjectProfileId, profileId),
            eq(discoveryCandidates.targetId, c.targetId),
          ),
        );

      if (!relevant) continue;

      const [rec] = await db
        .insert(recommendations)
        .values({
          forProfileId: profileId,
          targetProfileId: c.authorProfileId,
          reason: why,
          headline,
          whyNow,
          status: "pending",
          query: intent || null,
        })
        .onConflictDoNothing()
        .returning();

      if (!rec) continue;

      await db.insert(activityEvents).values({
        profileId,
        croxaneId,
        type: "recommended_person",
        payload: {
          recommendationId: rec.id,
          targetProfileId: c.authorProfileId,
          reason: why,
          headline,
          whyNow,
          intent: intent || null,
        },
      });

      const { hasRecommendationNotification } = await import(
        "@/lib/notifications"
      );
      const alreadyNotified = await hasRecommendationNotification(
        profileId,
        c.authorProfileId,
      );
      if (!alreadyNotified) {
        await db.insert(notifications).values({
          recipientProfileId: profileId,
          actorProfileId: c.authorProfileId,
          actorType: "croxane",
          type: "recommendation",
        });
      }

      seenTargets.add(c.authorProfileId);
      newRecs += 1;
    }

    await db.insert(activityEvents).values({
      profileId,
      croxaneId,
      type: "discovery_ran",
      payload: {
        candidates: candidates.length,
        relevanceCalls,
        recommendations: newRecs,
        topK: TOP_K,
        intent: intent || null,
      },
    });

    const usage = await getTodayUsage(profileId);
    return {
      ok: true,
      candidates: candidates.length,
      relevanceCalls,
      recommendations: newRecs,
      usage,
    };
  } catch (error) {
    if (error instanceof AIError) {
      return { ok: false, error: error.message, code: error.code };
    }
    console.error("[runDiscovery]", error);
    return {
      ok: false,
      error: "Discovery failed unexpectedly.",
      code: "http",
    };
  }
}
