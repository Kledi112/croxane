import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  croxanes,
  personaItems,
  personas,
} from "@db/schema";
import { PASSPORT_VERSION } from "@/lib/persona/prompt";
import {
  normalizeItemsForInsert,
  parsePassportPaste,
} from "@/lib/persona/parse";

export type ApplyPassportResult =
  | { ok: true; personaId: string }
  | { ok: false; error: string };

/**
 * Apply a CROXANE_PASSPORT paste for a profile (no redirect).
 * Used by MCP Accept for passport_import proposals.
 */
export async function applyPassportImport(input: {
  profileId: string;
  passportRaw: string;
  sourceAi?: string;
}): Promise<ApplyPassportResult> {
  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, input.profileId))
    .limit(1);

  if (!croxane) {
    return { ok: false, error: "Croxane not found for profile" };
  }

  const parsed = parsePassportPaste(input.passportRaw);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  const { passport } = parsed;
  const sourceAi =
    input.sourceAi?.trim() || passport.source_ai || "Other";
  const rows = normalizeItemsForInsert(
    passport.items,
    passport.discoveries,
    passport.seeking,
    passport.offering,
  );
  const portraitSpec =
    (passport.portrait_spec as Record<string, unknown> | null | undefined) ??
    null;

  const personaId = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(personas)
      .where(eq(personas.croxaneId, croxane.id))
      .limit(1);

    let id: string;

    if (existing) {
      await tx
        .delete(personaItems)
        .where(eq(personaItems.personaId, existing.id));

      const [updated] = await tx
        .update(personas)
        .set({
          sourceAi,
          rawImport: input.passportRaw,
          passportVersion: passport.version || PASSPORT_VERSION,
          portraitSpec,
          updatedAt: new Date(),
        })
        .where(eq(personas.id, existing.id))
        .returning();

      id = updated!.id;
    } else {
      const [created] = await tx
        .insert(personas)
        .values({
          croxaneId: croxane.id,
          sourceAi,
          rawImport: input.passportRaw,
          passportVersion: passport.version || PASSPORT_VERSION,
          portraitSpec,
        })
        .returning();

      id = created!.id;
    }

    if (rows.length > 0) {
      await tx.insert(personaItems).values(
        rows.map((row) => ({
          personaId: id,
          category: row.category,
          content: row.content,
          status: row.status,
          importance: row.importance,
          confidence: row.confidence,
          privacyLevel: row.privacyLevel,
          socialRelevance: row.socialRelevance,
          sortOrder: row.sortOrder,
        })),
      );
    }

    return id;
  });

  const { embedPersona } = await import("@/lib/ai/embeddings");
  await embedPersona(personaId);

  return { ok: true, personaId };
}
