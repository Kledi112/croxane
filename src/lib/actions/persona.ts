"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireActor } from "@/lib/session";
import {
  personas,
  personaItems,
  croxanes,
  profiles,
  activityEvents,
} from "@db/schema";
import { PASSPORT_VERSION } from "@/lib/persona/prompt";
import {
  normalizeItemsForInsert,
  parsePassportPaste,
} from "@/lib/persona/parse";
import { privacyLevelSchema, personaCategorySchema } from "@/lib/persona/schema";
import { resolveOnboardingBasePath } from "@/lib/onboarding/base-path";
import { z } from "zod";

export type ActionResult =
  | {
      ok: true;
      discoveries?: string[];
      portraitSpec?: Record<string, unknown> | null;
      personaId?: string;
    }
  | { ok: false; error: string };

export async function importPassportFormAction(formData: FormData): Promise<void> {
  const actor = await requireActor();
  const sourceAi = String(formData.get("sourceAi") || "Other").trim();
  const raw = String(formData.get("passport") || "");
  const basePath = resolveOnboardingBasePath(formData.get("basePath"));
  const sourceQ = encodeURIComponent(sourceAi);

  const parsed = parsePassportPaste(raw);
  if (!parsed.ok) {
    redirect(
      `${basePath}?step=paste&source=${sourceQ}&error=${encodeURIComponent(parsed.error)}`,
    );
  }

  const { passport } = parsed;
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
      .where(eq(personas.croxaneId, actor.croxane.id))
      .limit(1);

    let id: string;

    if (existing) {
      await tx
        .delete(personaItems)
        .where(eq(personaItems.personaId, existing.id));

      const [updated] = await tx
        .update(personas)
        .set({
          sourceAi: passport.source_ai || sourceAi,
          rawImport: raw,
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
          croxaneId: actor.croxane.id,
          sourceAi: passport.source_ai || sourceAi,
          rawImport: raw,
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

  revalidatePath("/welcome");
  revalidatePath("/onboarding");
  revalidatePath("/croxane");
  revalidatePath(`/profile/${actor.profile.username}`);
  redirect(`${basePath}?step=awakening&source=${sourceQ}`);
}

export async function activateCroxaneAction(): Promise<void> {
  const actor = await requireActor();

  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, actor.croxane.id))
    .limit(1);

  if (!persona) {
    throw new Error("Import a Passport before activating");
  }

  const now = new Date();

  await db
    .update(croxanes)
    .set({ status: "active" })
    .where(eq(croxanes.id, actor.croxane.id));

  await db
    .update(profiles)
    .set({ onboardingDeferredAt: null })
    .where(eq(profiles.id, actor.profile.id));

  await db
    .update(personas)
    .set({ awakenedAt: now, updatedAt: now })
    .where(eq(personas.id, persona.id));

  await db.insert(activityEvents).values({
    profileId: actor.profile.id,
    croxaneId: actor.croxane.id,
    type: "awakened",
    payload: { personaId: persona.id },
  });

  const { embedPersona } = await import("@/lib/ai/embeddings");
  await embedPersona(persona.id);

  try {
    const { runDiscoveryForProfile } = await import("@/lib/ai/discovery");
    await runDiscoveryForProfile(actor.profile.id, actor.croxane.id, {
      skipRateLimit: true,
      intent: "Find builders worth talking to about current work",
    });
  } catch (error) {
    console.error("[activate first-run discovery]", error);
  }

  revalidatePath("/croxane");
  revalidatePath("/welcome");
  revalidatePath("/onboarding");
  revalidatePath("/home");
  revalidatePath(`/profile/${actor.profile.username}`);
  revalidatePath("/activity");
  redirect("/home");
}

const updateItemSchema = z.object({
  id: z.string().uuid(),
  content: z.string().trim().min(1).max(2000),
  privacyLevel: privacyLevelSchema,
  category: personaCategorySchema.optional(),
});

export async function updatePersonaItemAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireActor();
  const parsed = updateItemSchema.safeParse({
    id: formData.get("id"),
    content: formData.get("content"),
    privacyLevel: formData.get("privacyLevel"),
    category: formData.get("category") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid item",
    };
  }

  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, actor.croxane.id))
    .limit(1);

  if (!persona) {
    return { ok: false, error: "No persona found" };
  }

  const [item] = await db
    .select()
    .from(personaItems)
    .where(eq(personaItems.id, parsed.data.id))
    .limit(1);

  if (!item || item.personaId !== persona.id) {
    return { ok: false, error: "Item not found" };
  }

  await db
    .update(personaItems)
    .set({
      content: parsed.data.content,
      privacyLevel: parsed.data.privacyLevel,
      category: parsed.data.category ?? item.category,
      updatedAt: new Date(),
    })
    .where(eq(personaItems.id, item.id));

  const { embedPersona } = await import("@/lib/ai/embeddings");
  await embedPersona(persona.id);

  revalidatePath("/croxane");
  revalidatePath(`/profile/${actor.profile.username}`);
  return { ok: true };
}

export async function deletePersonaItemAction(itemId: string): Promise<ActionResult> {
  const actor = await requireActor();

  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, actor.croxane.id))
    .limit(1);

  if (!persona) {
    return { ok: false, error: "No persona found" };
  }

  const [item] = await db
    .select()
    .from(personaItems)
    .where(eq(personaItems.id, itemId))
    .limit(1);

  if (!item || item.personaId !== persona.id) {
    return { ok: false, error: "Item not found" };
  }

  await db.delete(personaItems).where(eq(personaItems.id, itemId));

  const { embedPersona } = await import("@/lib/ai/embeddings");
  await embedPersona(persona.id);

  revalidatePath("/croxane");
  revalidatePath(`/profile/${actor.profile.username}`);
  return { ok: true };
}

export async function createPersonaItemAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireActor();
  const parsed = z
    .object({
      category: personaCategorySchema,
      content: z.string().trim().min(1).max(2000),
      privacyLevel: privacyLevelSchema.default("UNCERTAIN"),
    })
    .safeParse({
      category: formData.get("category"),
      content: formData.get("content"),
      privacyLevel: formData.get("privacyLevel") || "UNCERTAIN",
    });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid item",
    };
  }

  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, actor.croxane.id))
    .limit(1);

  if (!persona) {
    return { ok: false, error: "No persona found" };
  }

  await db.insert(personaItems).values({
    personaId: persona.id,
    category: parsed.data.category,
    content: parsed.data.content,
    privacyLevel: parsed.data.privacyLevel,
    status: "CURRENT",
    sortOrder: 999,
  });

  const { embedPersona } = await import("@/lib/ai/embeddings");
  await embedPersona(persona.id);

  revalidatePath("/croxane");
  revalidatePath(`/profile/${actor.profile.username}`);
  return { ok: true };
}
