import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  personas,
  personaItems,
  personaEmbeddings,
  croxanes,
} from "@db/schema";
import {
  getAI,
  assertBudget,
  recordUsage,
  buildMatchPersonaPack,
  personaPackToEmbedText,
  hashPersonaPackSource,
  AIError,
} from "@/lib/ai";

export type EmbedPersonaResult =
  | { ok: true }
  | { ok: false; error: string; code?: string };

/** Embed persona (PUBLIC_SAFE + DISCOVERABLE only). */
export async function embedPersonaDetailed(
  personaId: string,
): Promise<EmbedPersonaResult> {
  try {
    const [persona] = await db
      .select()
      .from(personas)
      .where(eq(personas.id, personaId))
      .limit(1);
    if (!persona) {
      return { ok: false, error: "Persona not found.", code: "no_persona" };
    }

    const [croxane] = await db
      .select()
      .from(croxanes)
      .where(eq(croxanes.id, persona.croxaneId))
      .limit(1);
    if (!croxane) {
      return { ok: false, error: "Croxane not found.", code: "no_persona" };
    }

    const items = await db
      .select()
      .from(personaItems)
      .where(eq(personaItems.personaId, personaId));

    const pack = buildMatchPersonaPack(items);
    if (pack.length === 0) {
      return {
        ok: false,
        error:
          "No PUBLIC_SAFE or DISCOVERABLE persona items to embed. Set privacy on at least a few interests.",
        code: "no_pack",
      };
    }

    const sourceHash = hashPersonaPackSource(pack);
    const [existing] = await db
      .select()
      .from(personaEmbeddings)
      .where(eq(personaEmbeddings.personaId, personaId))
      .limit(1);

    if (existing?.sourceHash === sourceHash) {
      return { ok: true };
    }

    await assertBudget(croxane.profileId, "embed");
    const ai = getAI();
    const result = await ai.embed(personaPackToEmbedText(pack));
    await recordUsage({
      profileId: croxane.profileId,
      croxaneId: croxane.id,
      taskType: "embed",
      model: result.model,
    });

    await db
      .insert(personaEmbeddings)
      .values({
        personaId,
        embedding: result.values,
        model: result.model,
        sourceHash,
      })
      .onConflictDoUpdate({
        target: personaEmbeddings.personaId,
        set: {
          embedding: result.values,
          model: result.model,
          sourceHash,
          createdAt: new Date(),
        },
      });

    return { ok: true };
  } catch (error) {
    if (error instanceof AIError) {
      console.warn("[embedPersona]", error.code, error.message);
      return { ok: false, error: error.message, code: error.code };
    }
    console.warn("[embedPersona]", error);
    return {
      ok: false,
      error: "Persona embed failed unexpectedly.",
      code: "http",
    };
  }
}

/** Soft-fail wrapper used by hooks. */
export async function embedPersona(personaId: string): Promise<boolean> {
  const result = await embedPersonaDetailed(personaId);
  return result.ok;
}
