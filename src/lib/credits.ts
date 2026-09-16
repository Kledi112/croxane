import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { creditLedger, creditWallets } from "@db/schema";
import {
  CREDIT_COSTS,
  DAILY_DRIP,
  SIGNUP_GRANT,
  InsufficientTokensError,
  type CreditSpendReason,
} from "@/lib/credits-catalog";

export {
  CREDIT_COSTS,
  DAILY_DRIP,
  SIGNUP_GRANT,
  TOKEN_PLANS,
  TOKEN_TOPUPS,
  InsufficientTokensError,
  type CreditSpendReason,
  type CreditLedgerReason,
  type TokenProduct,
} from "@/lib/credits-catalog";

function utcDayString(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export async function ensureWallet(profileId: string) {
  const [existing] = await db
    .select()
    .from(creditWallets)
    .where(eq(creditWallets.profileId, profileId))
    .limit(1);

  if (existing) return existing;

  const today = utcDayString();
  const [created] = await db
    .insert(creditWallets)
    .values({
      profileId,
      balance: SIGNUP_GRANT,
      lastDailyGrantOn: today,
      updatedAt: new Date(),
    })
    .onConflictDoNothing()
    .returning();

  if (created) {
    await db.insert(creditLedger).values({
      profileId,
      delta: SIGNUP_GRANT,
      balanceAfter: SIGNUP_GRANT,
      reason: "signup",
    });
    return created;
  }

  const [again] = await db
    .select()
    .from(creditWallets)
    .where(eq(creditWallets.profileId, profileId))
    .limit(1);
  if (!again) {
    throw new Error("Could not create token wallet");
  }
  return again;
}

export async function ensureDailyDrip(profileId: string) {
  await ensureWallet(profileId);
  const today = utcDayString();

  return db.transaction(async (tx) => {
    const [wallet] = await tx
      .select()
      .from(creditWallets)
      .where(eq(creditWallets.profileId, profileId))
      .limit(1);

    if (!wallet) {
      throw new Error("Wallet missing after ensure");
    }

    if (wallet.lastDailyGrantOn === today) {
      return wallet;
    }

    const nextBalance = wallet.balance + DAILY_DRIP;
    const [updated] = await tx
      .update(creditWallets)
      .set({
        balance: nextBalance,
        lastDailyGrantOn: today,
        updatedAt: new Date(),
      })
      .where(eq(creditWallets.profileId, profileId))
      .returning();

    await tx.insert(creditLedger).values({
      profileId,
      delta: DAILY_DRIP,
      balanceAfter: nextBalance,
      reason: "daily_drip",
    });

    return updated!;
  });
}

export async function getWallet(profileId: string) {
  return ensureDailyDrip(profileId);
}

export async function getLedger(profileId: string, limit = 30) {
  await ensureWallet(profileId);
  return db
    .select()
    .from(creditLedger)
    .where(eq(creditLedger.profileId, profileId))
    .orderBy(desc(creditLedger.createdAt))
    .limit(limit);
}

export async function spendTokens(
  profileId: string,
  amount: number,
  reason: CreditSpendReason,
  ref?: { type?: string; id?: string },
) {
  if (amount <= 0) return getWallet(profileId);

  await ensureDailyDrip(profileId);

  return db.transaction(async (tx) => {
    const [wallet] = await tx
      .select()
      .from(creditWallets)
      .where(eq(creditWallets.profileId, profileId))
      .limit(1);

    if (!wallet) {
      throw new Error("Wallet missing");
    }

    if (wallet.balance < amount) {
      throw new InsufficientTokensError(amount, wallet.balance);
    }

    const nextBalance = wallet.balance - amount;
    const [updated] = await tx
      .update(creditWallets)
      .set({
        balance: nextBalance,
        updatedAt: new Date(),
      })
      .where(
        sql`${creditWallets.profileId} = ${profileId} AND ${creditWallets.balance} >= ${amount}`,
      )
      .returning();

    if (!updated) {
      const [again] = await tx
        .select()
        .from(creditWallets)
        .where(eq(creditWallets.profileId, profileId))
        .limit(1);
      throw new InsufficientTokensError(amount, again?.balance ?? 0);
    }

    await tx.insert(creditLedger).values({
      profileId,
      delta: -amount,
      balanceAfter: nextBalance,
      reason,
      refType: ref?.type ?? null,
      refId: ref?.id ?? null,
    });

    return updated;
  });
}

export async function refundTokens(
  profileId: string,
  amount: number,
  ref?: { type?: string; id?: string; forReason?: CreditSpendReason },
) {
  if (amount <= 0) return getWallet(profileId);

  await ensureWallet(profileId);

  return db.transaction(async (tx) => {
    const [wallet] = await tx
      .select()
      .from(creditWallets)
      .where(eq(creditWallets.profileId, profileId))
      .limit(1);

    if (!wallet) {
      throw new Error("Wallet missing");
    }

    const nextBalance = wallet.balance + amount;
    const [updated] = await tx
      .update(creditWallets)
      .set({
        balance: nextBalance,
        updatedAt: new Date(),
      })
      .where(eq(creditWallets.profileId, profileId))
      .returning();

    await tx.insert(creditLedger).values({
      profileId,
      delta: amount,
      balanceAfter: nextBalance,
      reason: "refund",
      refType: ref?.type ?? ref?.forReason ?? null,
      refId: ref?.id ?? null,
    });

    return updated!;
  });
}
