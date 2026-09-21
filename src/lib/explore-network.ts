import { getAI, recordUsage } from "@/lib/ai";
import { parseRelevanceJson } from "@/lib/ai/relevance";
import { searchPeople } from "@/lib/people-search";
import { searchProjects } from "@/lib/project-search";

export type ExploreNetworkResult =
  | {
      ok: true;
      intent: string;
      people: Array<{
        username: string;
        displayName: string;
        headline: string | null;
        reason: string;
        whyNow: string | null;
      }>;
      projects: Array<{
        projectId: string;
        title: string;
        ownerUsername: string;
        reason: string;
        whyNow: string | null;
      }>;
      overlaps: string[];
      underrepresented_angles: string[];
      note: string;
    }
  | { ok: false; error: string };

/**
 * Compose people + project search and synthesize a Croxane-scoped network view.
 * Never claims knowledge of the whole market — only this network.
 */
export async function exploreNetwork(
  intent: string,
  options?: { viewerProfileId?: string },
): Promise<ExploreNetworkResult> {
  const cleaned = intent.trim().slice(0, 500);
  if (!cleaned) {
    return { ok: false, error: "intent required" };
  }

  const [peopleResult, projectsResult] = await Promise.all([
    searchPeople(cleaned, {
      viewerProfileId: options?.viewerProfileId,
      persistRecommendations: false,
    }),
    searchProjects(cleaned, { viewerProfileId: options?.viewerProfileId }),
  ]);

  if (
    !peopleResult.ok &&
    peopleResult.code === "insufficient_tokens"
  ) {
    return {
      ok: false,
      error: peopleResult.error,
    };
  }

  const people = (peopleResult.ok ? peopleResult.hits : []).slice(0, 5).map(
    (h) => ({
      username: h.username,
      displayName: h.displayName,
      headline: h.headline,
      reason: h.reason,
      whyNow: h.whyNow,
    }),
  );

  const projects = (projectsResult.ok ? projectsResult.hits : [])
    .slice(0, 5)
    .map((h) => ({
      projectId: h.projectId,
      title: h.title,
      ownerUsername: h.owner.username,
      reason: h.reason,
      whyNow: h.whyNow,
    }));

  let overlaps: string[] = [];
  let underrepresented_angles: string[] = [];

  if (process.env.GEMINI_API_KEY?.trim() && (people.length || projects.length)) {
    try {
      const ai = getAI();
      const prompt = `You are analyzing the Croxane network (a small builder identity network), NOT the whole market.
Intent: """${cleaned}"""

People found:
${JSON.stringify(people, null, 2)}

Projects found:
${JSON.stringify(projects, null, 2)}

Return ONLY JSON:
{"overlaps":["2-4 short bullets of common approaches/themes WITHIN this Croxane result set"],"underrepresented_angles":["1-3 angles that appear less represented IN THIS RESULT SET — phrase as 'Within the Croxane network…' never claim the global market"]}
Keep language humble and network-scoped.`;

      const completion = await ai.completeJson(prompt);
      if (options?.viewerProfileId) {
        await recordUsage({
          profileId: options.viewerProfileId,
          taskType: "relevance",
          model: completion.model,
          inputTokens: completion.inputTokens,
          outputTokens: completion.outputTokens,
        });
      }
      const parsed = parseRelevanceJson(completion.text) as {
        overlaps?: string[];
        underrepresented_angles?: string[];
      };
      // parseRelevanceJson only parses object - re-parse full
      let full: {
        overlaps?: string[];
        underrepresented_angles?: string[];
      } = {};
      try {
        full = JSON.parse(completion.text) as typeof full;
      } catch {
        const m = completion.text.match(/\{[\s\S]*\}/);
        if (m) full = JSON.parse(m[0]) as typeof full;
      }
      overlaps = (full.overlaps ?? parsed.overlaps ?? [])
        .map(String)
        .slice(0, 4);
      underrepresented_angles = (
        full.underrepresented_angles ??
        parsed.underrepresented_angles ??
        []
      )
        .map(String)
        .slice(0, 3);
    } catch {
      // keep empty synthesis
    }
  }

  if (!overlaps.length && people.length + projects.length > 0) {
    overlaps = [
      "Several results share overlapping builder themes around the stated intent.",
    ];
  }

  return {
    ok: true,
    intent: cleaned,
    people,
    projects,
    overlaps,
    underrepresented_angles,
    note: "Scoped to the Croxane network only — not a claim about the whole market.",
  };
}
