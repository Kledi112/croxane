"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/session";
import { runDiscoveryForProfile } from "@/lib/ai/discovery";
import { runA2AMeeting } from "@/lib/ai/a2a";
import { getTodayUsage } from "@/lib/ai/budgets";
import { db } from "@/lib/db";
import { recommendations } from "@db/schema";
import {
  CREDIT_COSTS,
  InsufficientTokensError,
  refundTokens,
  spendTokens,
} from "@/lib/credits";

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

  try {
    await spendTokens(actor.profile.id, CREDIT_COSTS.discovery, "discovery");
  } catch (error) {
    if (error instanceof InsufficientTokensError) {
      return { ok: false, error: error.message };
    }
    throw error;
  }

  const result = await runDiscoveryForProfile(
    actor.profile.id,
    actor.croxane.id,
    { intent: cleanedIntent || undefined },
  );

  revalidatePath("/croxane");
  revalidatePath("/activity");
  revalidatePath("/network");
  revalidatePath("/explore");
  revalidatePath("/home");
  revalidatePath("/credits");

  if (!result.ok) {
    await refundTokens(actor.profile.id, CREDIT_COSTS.discovery, {
      forReason: "discovery",
    });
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

export type RecStatusResult =
  | {
      ok: true;
      meeting?: {
        status: string;
        mutualInterest: boolean | null;
        humanSummary: string | null;
        error?: string;
      };
    }
  | { ok: false; error: string };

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

  let meeting:
    | {
        status: string;
        mutualInterest: boolean | null;
        humanSummary: string | null;
        error?: string;
      }
    | undefined;

  if (status === "interested") {
    const a2a = await runA2AMeeting({ recommendationId });
    if (a2a.ok) {
      meeting = {
        status: a2a.status,
        mutualInterest: a2a.mutualInterest,
        humanSummary: a2a.humanSummary,
      };
    } else {
      meeting = {
        status: "failed",
        mutualInterest: null,
        humanSummary: null,
        error: a2a.error,
      };
    }
  }

  revalidatePath("/croxane");
  revalidatePath("/activity");
  revalidatePath("/network");
  revalidatePath("/explore");
  revalidatePath("/credits");
  return { ok: true, meeting };
}
