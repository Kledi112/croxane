import { getAI, recordUsage } from "@/lib/ai";

export type RelevanceJson = {
  relevant?: boolean;
  score?: number;
  reason?: string;
  headline?: string;
  why?: string;
  whyNow?: string;
};

export function parseRelevanceJson(text: string): RelevanceJson {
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

export type FlashRelevanceResult = {
  relevant: boolean;
  score: number;
  headline: string;
  why: string;
  whyNow: string | null;
};

/**
 * Shared Flash why-match for people search, project search, and explain_match.
 */
export async function flashRelevance(input: {
  queryLabel: string;
  queryBody: string;
  candidateLabel: string;
  candidateBody: string;
  viewerProfileId?: string;
}): Promise<FlashRelevanceResult | null> {
  if (!process.env.GEMINI_API_KEY?.trim()) return null;

  try {
    const ai = getAI();
    const prompt = `You match a search/context against a Croxane candidate.
Return ONLY JSON:
{"relevant":boolean,"score":0-1,"headline":"one short line naming why they match","why":"2-3 sentences with specific overlap","whyNow":"1-2 sentences or empty"}

relevant=true only if the candidate specifically matches the context (named work, skills, seeking/offering, project theme). Vague personality similarity is not enough.

CONTEXT (${input.queryLabel}):
${input.queryBody.slice(0, 2500)}

CANDIDATE (${input.candidateLabel}):
${input.candidateBody.slice(0, 2500)}`;

    const completion = await ai.completeJson(prompt);

    if (input.viewerProfileId) {
      await recordUsage({
        profileId: input.viewerProfileId,
        taskType: "relevance",
        model: completion.model,
        inputTokens: completion.inputTokens,
        outputTokens: completion.outputTokens,
      });
    }

    const parsed = parseRelevanceJson(completion.text);
    const why = (parsed.why || parsed.reason || "").trim().slice(0, 600);
    const relevant =
      Boolean(parsed.relevant) &&
      (parsed.score ?? 0) >= 0.55 &&
      why.length > 24;

    if (!relevant) {
      return {
        relevant: false,
        score: typeof parsed.score === "number" ? parsed.score : 0,
        headline: "",
        why: "",
        whyNow: null,
      };
    }

    return {
      relevant: true,
      score: typeof parsed.score === "number" ? parsed.score : 0.7,
      headline: (parsed.headline || "").trim().slice(0, 160),
      why,
      whyNow: (parsed.whyNow || "").trim().slice(0, 400) || null,
    };
  } catch {
    return null;
  }
}
