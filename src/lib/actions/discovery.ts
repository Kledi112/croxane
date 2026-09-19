"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/session";
import { runDiscoveryForProfile } from "@/lib/ai/discovery";
import { getTodayUsage } from "@/lib/ai/budgets";
import { db } from "@/lib/db";
import { recommendations } from "@db/schema";

export type DiscoveryActionResult =
  | {
      ok: true;
      candidates: number;
      relevanceCalls: number;
      recommendations: number;
      usage: Awaited<ReturnType<typeof getTodayUsage>>;
    }
  | { ok: false; error: string };

export async function runDiscoveryAction(
  intent?: string,
): Promise<DiscoveryActionResult> {
  const actor = await requireActor();

  if (actor.croxane.status !== "active") {
    return {
      ok: false,
      error: "Activate your Croxane before putting it to work.",
    };
  }

  const cleanedIntent = (intent || "").trim().slice(0, 500);

  const result = await runDiscoveryForProfile(
    actor.profile.id,
    actor.croxane.id,
    { intent: cleanedIntent || undefined },
  );

  revalidatePath("/croxane");
  revalidatePath("/activity");
  revalidatePath("/explore");
  revalidatePath("/home");

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  return {
    ok: true,
    candidates: result.candidates,
    relevanceCalls: result.relevanceCalls,
    recommendations: result.recommendations,
    usage: result.usage,
  };
}

export type RecStatusResult = { ok: true } | { ok: false; error: string };

export async function setRecommendationStatusAction(
  recommendationId: string,
  status: "interested" | "ignored",
): Promise<RecStatusResult> {
  const actor = await requireActor();

  const [rec] = await db
    .select()
    .from(recommendations)
    .where(
      and(
        eq(recommendations.id, recommendationId),
        eq(recommendations.forProfileId, actor.profile.id),
      ),
    )
    .limit(1);

  if (!rec) {
    return { ok: false, error: "Recommendation not found" };
  }

  await db
    .update(recommendations)
    .set({ status })
    .where(eq(recommendations.id, recommendationId));

  revalidatePath("/croxane");
  revalidatePath("/activity");
  revalidatePath("/explore");
  revalidatePath("/home");
  return { ok: true };
}
