import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles, searchTokenLedger } from "@db/schema";

/** Tokens granted each UTC day (full refresh). Override with SEARCH_TOKENS_DAILY. */
export function dailySearchTokenGrant(): number {
  const raw = Number(process.env.SEARCH_TOKENS_DAILY || "20");
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 20;
}

/** Cost of one AI people search (web or MCP). */
export const SEARCH_TOKEN_COST = 1;

export type SearchTokenState = {
  balance: number;
  dailyGrant: number;
  costPerSearch: number;
  refreshedOn: string | null;
};

function utcDayString(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Ensure today's daily grant is applied, then return balance.
 * Idempotent per UTC calendar day.
 */
export async function ensureSearchTokens(
  profileId: string,
): Promise<SearchTokenState> {
  const dailyGrant = dailySearchTokenGrant();
  const today = utcDayString();

  const [row] = await db
    .select({
      searchTokens: profiles.searchTokens,
      searchTokensRefreshedOn: profiles.searchTokensRefreshedOn,
    })
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);

  if (!row) {
    return {
      balance: 0,
      dailyGrant,
      costPerSearch: SEARCH_TOKEN_COST,
      refreshedOn: null,
    };
  }

  const refreshedOn = row.searchTokensRefreshedOn ?? null;
  if (refreshedOn === today) {
    return {
      balance: row.searchTokens,
      dailyGrant,
      costPerSearch: SEARCH_TOKEN_COST,
      refreshedOn,
    };
  }

  // Only one concurrent refresh wins (WHERE refreshed day differs).
  const [updated] = await db
    .update(profiles)
    .set({
      searchTokens: dailyGrant,
      searchTokensRefreshedOn: today,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(profiles.id, profileId),
        sql`${profiles.searchTokensRefreshedOn} is distinct from ${today}`,
      ),
    )
    .returning({
      searchTokens: profiles.searchTokens,
      searchTokensRefreshedOn: profiles.searchTokensRefreshedOn,
    });

  if (updated) {
    await db.insert(searchTokenLedger).values({
      profileId,
      delta: dailyGrant - row.searchTokens,
      reason: "daily_grant",
      balanceAfter: dailyGrant,
    });
    return {
      balance: updated.searchTokens,
      dailyGrant,
      costPerSearch: SEARCH_TOKEN_COST,
      refreshedOn: updated.searchTokensRefreshedOn ?? today,
    };
  }

  // Lost the race — re-read winner's balance.
  const [fresh] = await db
    .select({
      searchTokens: profiles.searchTokens,
      searchTokensRefreshedOn: profiles.searchTokensRefreshedOn,
    })
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);

  return {
    balance: fresh?.searchTokens ?? 0,
    dailyGrant,
    costPerSearch: SEARCH_TOKEN_COST,
    refreshedOn: fresh?.searchTokensRefreshedOn ?? today,
  };
}

export type SpendSearchTokenResult =
  | { ok: true; balance: number }
  | { ok: false; error: string; code: "insufficient_tokens"; balance: number };

/**
 * Spend tokens for one AI search. Ensures daily grant first.
 * Atomic decrement so concurrent searches cannot overspend.
 */
export async function spendSearchTokens(
  profileId: string,
  cost: number = SEARCH_TOKEN_COST,
): Promise<SpendSearchTokenResult> {
  await ensureSearchTokens(profileId);

  const [updated] = await db
    .update(profiles)
    .set({
      searchTokens: sql`${profiles.searchTokens} - ${cost}`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(profiles.id, profileId),
        sql`${profiles.searchTokens} >= ${cost}`,
      ),
    )
    .returning({ searchTokens: profiles.searchTokens });

  if (!updated) {
    const state = await ensureSearchTokens(profileId);
    return {
      ok: false,
      error: `Not enough search tokens (${state.balance} left; need ${cost}). Resets daily.`,
      code: "insufficient_tokens",
      balance: state.balance,
    };
  }

  await db.insert(searchTokenLedger).values({
    profileId,
    delta: -cost,
    reason: "search",
    balanceAfter: updated.searchTokens,
  });

  return { ok: true, balance: updated.searchTokens };
}
