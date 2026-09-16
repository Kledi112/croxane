import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { aiUsage } from "@db/schema";
import { AIError } from "@/lib/ai/types";

/** Conservative free-tier caps per profile per UTC day */
export const DAILY_EMBED_LIMIT = 80;
export const DAILY_RELEVANCE_LIMIT = 40;
export const DAILY_A2A_LIMIT = 45;
export const DAILY_ASK_LIMIT = 40;
export const DAILY_PORTRAIT_LIMIT = 5;

export type BudgetTaskType = "embed" | "relevance" | "a2a" | "ask" | "portrait";

function limitFor(taskType: BudgetTaskType) {
  switch (taskType) {
    case "embed":
      return DAILY_EMBED_LIMIT;
    case "relevance":
      return DAILY_RELEVANCE_LIMIT;
    case "a2a":
      return DAILY_A2A_LIMIT;
    case "ask":
      return DAILY_ASK_LIMIT;
    case "portrait":
      return DAILY_PORTRAIT_LIMIT;
  }
}

export async function assertBudget(
  profileId: string,
  taskType: BudgetTaskType,
) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);

  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(aiUsage)
    .where(
      and(
        eq(aiUsage.profileId, profileId),
        eq(aiUsage.taskType, taskType),
        gte(aiUsage.createdAt, start),
      ),
    );

  const count = Number(row?.count ?? 0);
  const limit = limitFor(taskType);

  if (count >= limit) {
    throw new AIError(
      `Daily ${taskType} budget reached (${limit}). Free-tier protection.`,
      "budget",
    );
  }
}

export async function recordUsage(input: {
  profileId: string;
  croxaneId?: string | null;
  taskType: BudgetTaskType;
  model: string;
  inputTokens?: number | null;
  outputTokens?: number | null;
}) {
  await db.insert(aiUsage).values({
    profileId: input.profileId,
    croxaneId: input.croxaneId ?? null,
    taskType: input.taskType,
    model: input.model,
    inputTokens: input.inputTokens ?? null,
    outputTokens: input.outputTokens ?? null,
  });
}

export async function getTodayUsage(profileId: string) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);

  const rows = await db
    .select({
      taskType: aiUsage.taskType,
      count: sql<number>`count(*)::int`,
    })
    .from(aiUsage)
    .where(
      and(eq(aiUsage.profileId, profileId), gte(aiUsage.createdAt, start)),
    )
    .groupBy(aiUsage.taskType);

  const map = Object.fromEntries(
    rows.map((r) => [r.taskType, Number(r.count)]),
  );

  return {
    embed: map.embed ?? 0,
    relevance: map.relevance ?? 0,
    a2a: map.a2a ?? 0,
    ask: map.ask ?? 0,
    portrait: map.portrait ?? 0,
    embedLimit: DAILY_EMBED_LIMIT,
    relevanceLimit: DAILY_RELEVANCE_LIMIT,
    a2aLimit: DAILY_A2A_LIMIT,
    askLimit: DAILY_ASK_LIMIT,
    portraitLimit: DAILY_PORTRAIT_LIMIT,
  };
}
