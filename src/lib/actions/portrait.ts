"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireActor } from "@/lib/session";
import { personas } from "@db/schema";
import { AIError, assertBudget, recordUsage } from "@/lib/ai";
import { generatePortraitImage } from "@/lib/ai/portrait";
import {
  CREDIT_COSTS,
  InsufficientTokensError,
  refundTokens,
  spendTokens,
} from "@/lib/credits";

export type PortraitActionResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

export async function generatePortraitAction(): Promise<PortraitActionResult> {
  const actor = await requireActor();

  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, actor.croxane.id))
    .limit(1);

  if (!persona) {
    return { ok: false, error: "Import a Passport first." };
  }

  const spec = (persona.portraitSpec || {}) as {
    title?: string;
    summary?: string;
    motifs?: string[];
    mood?: string;
  };

  if (!spec.title && !spec.summary) {
    return {
      ok: false,
      error: "No portrait_spec in your Passport to generate from.",
    };
  }

  try {
    await spendTokens(actor.profile.id, CREDIT_COSTS.portrait, "portrait");
  } catch (error) {
    if (error instanceof InsufficientTokensError) {
      return { ok: false, error: error.message };
    }
    throw error;
  }

  try {
    await assertBudget(actor.profile.id, "portrait");
    const result = await generatePortraitImage({
      personaId: persona.id,
      spec,
    });
    await recordUsage({
      profileId: actor.profile.id,
      croxaneId: actor.croxane.id,
      taskType: "portrait",
      model: result.model,
    });

    await db
      .update(personas)
      .set({
        portraitImageUrl: result.url.split("?")[0],
        updatedAt: new Date(),
      })
      .where(eq(personas.id, persona.id));

    revalidatePath("/croxane");
    revalidatePath("/welcome");
    revalidatePath("/onboarding");
    revalidatePath(`/profile/${actor.profile.username}`);
    revalidatePath("/credits");
    return { ok: true, url: result.url };
  } catch (error) {
    await refundTokens(actor.profile.id, CREDIT_COSTS.portrait, {
      forReason: "portrait",
    });
    if (error instanceof AIError) {
      return { ok: false, error: error.message };
    }
    console.error("[generatePortrait]", error);
    return { ok: false, error: "Portrait generation failed unexpectedly." };
  }
}
